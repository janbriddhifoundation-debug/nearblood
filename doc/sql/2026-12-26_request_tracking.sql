-- Blood request tracking for the admin area. Additive: nothing existing is removed or overwritten.
-- Apply on the live DB before deploying the code that uses it.
BEGIN;

-- ---- 1. New table and fields ----

ALTER TABLE "MessageLog" ADD COLUMN     "recipientId" TEXT,
ADD COLUMN     "requestId" TEXT;

ALTER TABLE "Notification" ADD COLUMN     "requestId" TEXT;

ALTER TABLE "Request" ADD COLUMN     "assignedToId" TEXT,
ADD COLUMN     "closeReason" TEXT,
ADD COLUMN     "sharedNgoIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

CREATE TABLE "RequestEvent" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "actorType" TEXT NOT NULL DEFAULT 'SYSTEM',
    "actorId" TEXT,
    "organisationId" TEXT,
    "donorId" TEXT,
    "detail" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RequestEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RequestEvent_requestId_createdAt_idx" ON "RequestEvent"("requestId", "createdAt");

CREATE INDEX "RequestEvent_organisationId_type_idx" ON "RequestEvent"("organisationId", "type");

CREATE INDEX "MessageLog_requestId_idx" ON "MessageLog"("requestId");

CREATE INDEX "Notification_requestId_idx" ON "Notification"("requestId");

ALTER TABLE "Request" ADD CONSTRAINT "Request_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "RequestEvent" ADD CONSTRAINT "RequestEvent_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "Request"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RequestEvent" ADD CONSTRAINT "RequestEvent_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---- 2. Fill in the history of older requests from what was already stored ----

INSERT INTO "RequestEvent" ("id", "requestId", "type", "actorType", "actorId", "createdAt")
SELECT gen_random_uuid()::text, a."requestId",
	CASE a.activity WHEN 'REQUEST_SENT' THEN 'SENT' WHEN 'REQUEST_CANCELLED' THEN 'CANCELLED' WHEN 'REQUEST_EXPIRED' THEN 'EXPIRED' ELSE 'FULFILLED' END,
	CASE WHEN a.activity IN ('REQUEST_SENT', 'REQUEST_CANCELLED') THEN 'REQUESTER' ELSE 'SYSTEM' END,
	CASE WHEN a.activity IN ('REQUEST_SENT', 'REQUEST_CANCELLED') THEN r."userId" END,
	a."createdAt"
FROM "RequestActivity" a JOIN "Request" r ON r.id = a."requestId"
WHERE a.activity IN ('REQUEST_SENT', 'REQUEST_CANCELLED', 'REQUEST_EXPIRED', 'REQUEST_CLOSED');

INSERT INTO "RequestEvent" ("id", "requestId", "type", "actorType", "organisationId", "donorId", "createdAt")
SELECT gen_random_uuid()::text, "requestId", 'DONOR_ASKED', 'NGO', "organisationId", "donorId", "askedAt" FROM "DonorAsk"
UNION ALL
SELECT gen_random_uuid()::text, "requestId", CASE WHEN status = 'ACCEPTED' THEN 'DONOR_ACCEPTED' ELSE 'DONOR_DECLINED' END, 'DONOR', "organisationId", "donorId", "respondedAt" FROM "DonorAsk" WHERE status <> 'ASKED' AND "respondedAt" IS NOT NULL
UNION ALL
-- Rows from before 2026-11-26 may have no date: use the request's
SELECT gen_random_uuid()::text, rd."requestId", 'DONOR_CONFIRMED', 'NGO', rd."organisationId", rd."donorId", COALESCE(rd."createdAt", r."createdAt") FROM "RequestDonors" rd JOIN "Request" r ON r.id = rd."requestId"
UNION ALL
SELECT gen_random_uuid()::text, "requestId", 'PROOF_UPLOADED', 'SYSTEM', NULL, NULL, "createdAt" FROM "DonationProof"
UNION ALL
SELECT gen_random_uuid()::text, rd."requestId", 'CERTIFICATE_ISSUED', 'NGO', rd."organisationId", rd."donorId", c."generatedAt" FROM "DonationCertificate" c JOIN "RequestDonors" rd ON rd.id = c."requestDonorId" WHERE rd."requestId" IS NOT NULL;

-- Messages: which request, and who for
UPDATE "MessageLog" m SET "requestId" = r.id FROM "Request" r WHERE m."relatedType" = 'Request' AND split_part(m."relatedId", ':', 1) = r.id;
UPDATE "MessageLog" m SET "requestId" = a."requestId", "recipientId" = CASE WHEN m.template = 'donor_accepted' THEN a."organisationId" ELSE a."donorId" END FROM "DonorAsk" a WHERE m."relatedType" = 'DonorAsk' AND m."relatedId" = a.id;
UPDATE "MessageLog" m SET "requestId" = rd."requestId", "recipientId" = rd."donorId" FROM "RequestDonors" rd WHERE m."relatedType" = 'RequestDonors' AND m."relatedId" = rd.id;
UPDATE "MessageLog" SET "recipientId" = split_part("relatedId", ':', 2) WHERE "requestId" IS NOT NULL AND "recipientId" IS NULL AND "relatedType" = 'Request' AND "relatedId" LIKE '%:%';
UPDATE "MessageLog" m SET "recipientId" = o.id FROM "Organisation" o JOIN "User" u ON u.id = o."userId" WHERE m."requestId" IS NOT NULL AND m."recipientId" IS NULL AND m.channel = 'EMAIL' AND m.template IN ('new_request_ngo', 'proof_uploaded_ngo', 'proof_reminder_ngo') AND m."to" = u.email;
UPDATE "MessageLog" m SET "recipientId" = r."userId" FROM "Request" r JOIN "User" u ON u.id = r."userId" WHERE m."requestId" = r.id AND m."recipientId" IS NULL AND m.channel = 'EMAIL' AND m."to" = u.email;

INSERT INTO "RequestEvent" ("id", "requestId", "type", "organisationId", "createdAt")
SELECT gen_random_uuid()::text, "requestId", 'NGO_ALERTED', "recipientId", MIN("createdAt") FROM "MessageLog"
WHERE template = 'new_request_ngo' AND "requestId" IS NOT NULL AND "recipientId" IS NOT NULL GROUP BY "requestId", "recipientId";

-- WhatsApp alerts with no number were NGOs that hadn't switched WhatsApp on. The NGO is only certain when one was alerted.
UPDATE "MessageLog" m SET "recipientId" = e.ngo, "error" = 'NGO hasn''t switched on WhatsApp messages'
FROM (SELECT "requestId", MIN("organisationId") AS ngo FROM "RequestEvent" WHERE type = 'NGO_ALERTED' GROUP BY "requestId" HAVING COUNT(DISTINCT "organisationId") = 1) e
WHERE m."requestId" = e."requestId" AND m.channel = 'WHATSAPP' AND m."to" = '' AND m."recipientId" IS NULL AND m.status = 'SKIPPED';

-- Website alerts: from the link, or for NGO alerts (link is only the list) by the time of the email to the same NGO
UPDATE "Notification" n SET "requestId" = r.id FROM "Request" r WHERE n."userId" = r."userId" AND n.link IN ('/user/request/' || r.id, '/user/upload-proof?request=' || r.id, '/user/request/' || r.id || '/donate');
UPDATE "Notification" n SET "requestId" = a."requestId" FROM "DonorAsk" a WHERE n.link = '/respond/' || a.token;
UPDATE "Notification" n SET "requestId" = e."requestId" FROM "RequestEvent" e JOIN "Organisation" o ON o.id = e."organisationId"
WHERE e.type = 'NGO_ALERTED' AND n.type = 'NEW_REQUEST_NEARBY' AND n."requestId" IS NULL AND n."userId" = o."userId" AND n."createdAt" BETWEEN e."createdAt" - interval '30 seconds' AND e."createdAt" + interval '5 seconds';

INSERT INTO "RequestEvent" ("id", "requestId", "type", "createdAt")
SELECT gen_random_uuid()::text, r.id, 'NO_NGO_NEARBY', MIN(n."createdAt") FROM "Notification" n JOIN "Request" r ON split_part(n.message, ':', 1) = r.id WHERE n.type = 'REQUEST_NO_NGO' GROUP BY r.id;

COMMIT;
