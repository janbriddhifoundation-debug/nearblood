-- Requests sent through an NGO's own link (/request/<ngo id>) belong to that NGO.
-- Additive: existing requests keep NULL (= every NGO near the hospital). Apply on the live DB before deploying the code that uses it.
ALTER TABLE "Request" ADD COLUMN "organisationId" TEXT;

CREATE INDEX "Request_organisationId_idx" ON "Request"("organisationId");

ALTER TABLE "Request" ADD CONSTRAINT "Request_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
