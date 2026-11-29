-- RequestDonors.createdAt/updatedAt were never set by the assign-donors API (fixed 2026-11-26).
-- Fill them from when donors were assigned (DONORS_ASSIGNED activity), else the request's date. Only fills NULLs.
-- Applied to the dev DB on 2026-11-26 with: npx prisma db execute --file <this file> --schema prisma/schema.prisma
UPDATE "RequestDonors" rd
SET "createdAt" = COALESCE(
		(SELECT MIN(ra."createdAt") FROM "RequestActivity" ra WHERE ra."requestId" = rd."requestId" AND ra.activity = 'DONORS_ASSIGNED'),
		r."createdAt"
	),
	"updatedAt" = COALESCE(rd."updatedAt", NOW())
FROM "Request" r
WHERE r.id = rd."requestId" AND rd."createdAt" IS NULL;
