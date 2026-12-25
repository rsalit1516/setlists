-- Performance notes on a band's entry for a song (#171). Additive only: existing songs stay blank.

-- AlterTable
ALTER TABLE "BandSong" ADD COLUMN     "performanceNotes" TEXT;
