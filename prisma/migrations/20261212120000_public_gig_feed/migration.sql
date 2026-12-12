-- Public gig feed (#161). Additive only. No band gets a publicSlug here: until one is set, nothing is
-- published, so private gigs can be hidden first. See docs/public-gig-feed.md.

-- AlterTable
ALTER TABLE "Band" ADD COLUMN     "publicSlug" TEXT,
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'America/New_York';

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "city" TEXT,
ADD COLUMN     "postalCode" TEXT,
ADD COLUMN     "state" TEXT;

-- AlterTable
ALTER TABLE "Gig" ADD COLUMN     "showOnPublicSite" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE UNIQUE INDEX "Band_publicSlug_key" ON "Band"("publicSlug");
