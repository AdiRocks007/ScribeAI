-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('RECORDING', 'PAUSED', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "SourceType" AS ENUM ('MICROPHONE', 'TAB_SHARE', 'UPLOAD');

-- CreateEnum
CREATE TYPE "Sentiment" AS ENUM ('POSITIVE', 'NEUTRAL', 'NEGATIVE');

-- AlterTable
ALTER TABLE "audit_logs" ADD COLUMN     "sessionId" TEXT;

-- CreateTable
CREATE TABLE "recording_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "SessionStatus" NOT NULL DEFAULT 'RECORDING',
    "sourceType" "SourceType" NOT NULL DEFAULT 'MICROPHONE',
    "duration" INTEGER,
    "startedAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),
    "audioMetadata" JSONB,
    "audioUrl" TEXT,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recording_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transcription_segments" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "sequenceNumber" INTEGER NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "text" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "speakerLabel" TEXT,
    "rawResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transcription_segments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session_summaries" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "summaryText" TEXT NOT NULL,
    "keyPoints" TEXT[],
    "actionItems" TEXT[],
    "participantCount" INTEGER,
    "dominantSpeaker" TEXT,
    "sentiment" "Sentiment" NOT NULL DEFAULT 'NEUTRAL',
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "session_summaries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "recording_sessions_userId_createdAt_idx" ON "recording_sessions"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "recording_sessions_status_userId_idx" ON "recording_sessions"("status", "userId");

-- CreateIndex
CREATE INDEX "recording_sessions_isDeleted_userId_idx" ON "recording_sessions"("isDeleted", "userId");

-- CreateIndex
CREATE INDEX "recording_sessions_startedAt_idx" ON "recording_sessions"("startedAt");

-- CreateIndex
CREATE INDEX "transcription_segments_sessionId_sequenceNumber_idx" ON "transcription_segments"("sessionId", "sequenceNumber");

-- CreateIndex
CREATE INDEX "transcription_segments_sessionId_startTime_idx" ON "transcription_segments"("sessionId", "startTime");

-- CreateIndex
CREATE UNIQUE INDEX "session_summaries_sessionId_key" ON "session_summaries"("sessionId");

-- CreateIndex
CREATE INDEX "session_summaries_sessionId_idx" ON "session_summaries"("sessionId");

-- CreateIndex
CREATE INDEX "session_summaries_generatedAt_idx" ON "session_summaries"("generatedAt");

-- CreateIndex
CREATE INDEX "audit_logs_sessionId_action_idx" ON "audit_logs"("sessionId", "action");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "recording_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recording_sessions" ADD CONSTRAINT "recording_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transcription_segments" ADD CONSTRAINT "transcription_segments_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "recording_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "session_summaries" ADD CONSTRAINT "session_summaries_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "recording_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
