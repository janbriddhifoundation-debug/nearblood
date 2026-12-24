-- Donor ask/accept, and who actually donated. Additive. Apply on the live DB before deploying the code that uses it.
CREATE TYPE "DonorAskStatus" AS ENUM ('ASKED', 'ACCEPTED', 'DECLINED');

-- One row per donor an NGO asked about a request. The donor answers through the link in the email (token).
CREATE TABLE "DonorAsk" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "donorId" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "status" "DonorAskStatus" NOT NULL DEFAULT 'ASKED',
    "askedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "DonorAsk_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DonorAsk_token_key" ON "DonorAsk"("token");
CREATE INDEX "DonorAsk_organisationId_idx" ON "DonorAsk"("organisationId");
CREATE UNIQUE INDEX "DonorAsk_requestId_donorId_key" ON "DonorAsk"("requestId", "donorId");

ALTER TABLE "DonorAsk" ADD CONSTRAINT "DonorAsk_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "Request"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DonorAsk" ADD CONSTRAINT "DonorAsk_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "Donor"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DonorAsk" ADD CONSTRAINT "DonorAsk_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- NULL = the NGO hasn't said yet. Certificates need true.
ALTER TABLE "RequestDonors" ADD COLUMN "donated" BOOLEAN;
UPDATE "RequestDonors" rd SET "donated" = true WHERE EXISTS (SELECT 1 FROM "DonationCertificate" c WHERE c."requestDonorId" = rd.id);
