-- Home page + certificate branding: NGO logo, Wall of Heroes opt-out, supporters, testimonials. Additive only.
-- Applied to the dev DB on 2026-11-29 with: npx prisma db execute --file <this file> --schema prisma/schema.prisma
-- AlterTable
ALTER TABLE "Donor" ADD COLUMN     "showOnWall" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Organisation" ADD COLUMN     "logoFilekey" TEXT;

-- CreateTable
CREATE TABLE "SiteSupporter" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoFilekey" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "showOnCertificate" BOOLEAN NOT NULL DEFAULT true,
    "showOnHomepage" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSupporter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Testimonial" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "quote" TEXT NOT NULL,
    "photoFilekey" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SiteSupporter_isActive_sortOrder_idx" ON "SiteSupporter"("isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "Testimonial_isPublished_sortOrder_idx" ON "Testimonial"("isPublished", "sortOrder");

