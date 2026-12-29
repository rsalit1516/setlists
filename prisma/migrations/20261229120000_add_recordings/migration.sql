-- Links to rehearsal, show and studio recordings (#196). Additive only: no existing table changes.

-- CreateEnum
CREATE TYPE "RecordingSource" AS ENUM ('GOOGLE_DRIVE', 'YOUTUBE', 'OTHER');

-- CreateEnum
CREATE TYPE "RecordingKind" AS ENUM ('REHEARSAL', 'SHOW', 'STUDIO');

-- CreateEnum
CREATE TYPE "RecordingCoverage" AS ENUM ('FULL', 'SET', 'SONGS');

-- CreateTable
CREATE TABLE "Recording" (
    "id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "source" "RecordingSource" NOT NULL,
    "externalId" TEXT,
    "kind" "RecordingKind" NOT NULL,
    "coverage" "RecordingCoverage" NOT NULL,
    "setNumber" INTEGER,
    "recordedOn" DATE,
    "notes" TEXT,
    "showOnPublicSite" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "bandId" UUID NOT NULL,
    "gigId" TEXT,

    CONSTRAINT "Recording_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecordingSegment" (
    "id" UUID NOT NULL,
    "order" INTEGER NOT NULL,
    "startSeconds" INTEGER,
    "recordingId" UUID NOT NULL,
    "bandSongId" UUID NOT NULL,

    CONSTRAINT "RecordingSegment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Recording_bandId_recordedOn_idx" ON "Recording"("bandId", "recordedOn");

-- CreateIndex
CREATE INDEX "Recording_gigId_idx" ON "Recording"("gigId");

-- CreateIndex
CREATE UNIQUE INDEX "Recording_bandId_source_externalId_key" ON "Recording"("bandId", "source", "externalId");

-- CreateIndex
CREATE INDEX "RecordingSegment_recordingId_idx" ON "RecordingSegment"("recordingId");

-- CreateIndex
CREATE INDEX "RecordingSegment_bandSongId_idx" ON "RecordingSegment"("bandSongId");

-- AddForeignKey
ALTER TABLE "Recording" ADD CONSTRAINT "Recording_bandId_fkey" FOREIGN KEY ("bandId") REFERENCES "Band"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recording" ADD CONSTRAINT "Recording_gigId_fkey" FOREIGN KEY ("gigId") REFERENCES "Gig"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecordingSegment" ADD CONSTRAINT "RecordingSegment_recordingId_fkey" FOREIGN KEY ("recordingId") REFERENCES "Recording"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecordingSegment" ADD CONSTRAINT "RecordingSegment_bandSongId_fkey" FOREIGN KEY ("bandSongId") REFERENCES "BandSong"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

