/**
 * Transcript Exporter
 * Export sessions to various formats (JSON, TXT, PDF)
 */

import { RecordingSession } from '@/types/session.types';
import jsPDF from 'jspdf';

export interface ExportOptions {
  includeSummary?: boolean;
  includeTimestamps?: boolean;
  includeMetadata?: boolean;
}

/**
 * Export session to JSON format
 */
export function exportToJSON(session: RecordingSession, options: ExportOptions = {}): string {
  const { includeSummary = true, includeMetadata = true } = options;

  const exportData: any = {
    id: session.id,
    title: session.title,
    description: session.description,
    status: session.status,
    sourceType: session.sourceType,
    duration: session.duration,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };

  if (includeMetadata) {
    exportData.metadata = {
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      audioUrl: session.audioUrl,
    };
  }

  if (session.transcriptionSegments) {
    exportData.transcript = session.transcriptionSegments.map(segment => ({
      sequenceNumber: segment.sequenceNumber,
      startTime: segment.startTime,
      endTime: segment.endTime,
      text: segment.text,
      confidence: segment.confidence,
      speakerLabel: segment.speakerLabel,
    }));
  }

  if (includeSummary && session.summary) {
    exportData.summary = {
      summaryText: session.summary.summaryText,
      keyPoints: session.summary.keyPoints,
      actionItems: session.summary.actionItems,
      sentiment: session.summary.sentiment,
      participantCount: session.summary.participantCount,
      dominantSpeaker: session.summary.dominantSpeaker,
    };
  }

  return JSON.stringify(exportData, null, 2);
}

/**
 * Export session to plain text format
 */
export function exportToText(session: RecordingSession, options: ExportOptions = {}): string {
  const { includeSummary = true, includeTimestamps = true } = options;

  let text = `# ${session.title}\n\n`;
  
  if (session.description) {
    text += `${session.description}\n\n`;
  }

  text += `---\n`;
  text += `Status: ${session.status}\n`;
  text += `Source: ${session.sourceType}\n`;
  if (session.duration) {
    text += `Duration: ${formatDuration(session.duration)}\n`;
  }
  text += `Created: ${new Date(session.createdAt).toLocaleString()}\n`;
  text += `---\n\n`;

  if (session.transcriptionSegments && session.transcriptionSegments.length > 0) {
    text += `## Transcript\n\n`;
    
    session.transcriptionSegments.forEach((segment, index) => {
      if (includeTimestamps) {
        const startTime = formatTime(segment.startTime);
        const speaker = segment.speakerLabel ? `[${segment.speakerLabel}] ` : '';
        text += `[${startTime}] ${speaker}${segment.text}\n\n`;
      } else {
        text += `${segment.text}\n\n`;
      }
    });
  }

  if (includeSummary && session.summary) {
    text += `\n## Summary\n\n`;
    text += `${session.summary.summaryText}\n\n`;

    if (session.summary.keyPoints && session.summary.keyPoints.length > 0) {
      text += `### Key Points\n\n`;
      session.summary.keyPoints.forEach((point, index) => {
        text += `${index + 1}. ${point}\n`;
      });
      text += `\n`;
    }

    if (session.summary.actionItems && session.summary.actionItems.length > 0) {
      text += `### Action Items\n\n`;
      session.summary.actionItems.forEach((item, index) => {
        text += `${index + 1}. ${item}\n`;
      });
      text += `\n`;
    }
  }

  return text;
}

/**
 * Export session to PDF format
 */
export function exportToPDF(session: RecordingSession, options: ExportOptions = {}): Blob {
  const { includeSummary = true, includeTimestamps = true } = options;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const maxWidth = pageWidth - 2 * margin;
  let yPosition = margin;

  // Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(session.title, maxWidth);
  doc.text(titleLines, margin, yPosition);
  yPosition += titleLines.length * 7 + 10;

  // Description
  if (session.description) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    const descLines = doc.splitTextToSize(session.description, maxWidth);
    doc.text(descLines, margin, yPosition);
    yPosition += descLines.length * 6 + 10;
  }

  // Metadata
  doc.setFontSize(10);
  doc.setFont('helvetica', 'italic');
  const metadata = [
    `Status: ${session.status}`,
    `Source: ${session.sourceType}`,
    session.duration ? `Duration: ${formatDuration(session.duration)}` : '',
    `Created: ${new Date(session.createdAt).toLocaleString()}`,
  ].filter(Boolean);
  doc.text(metadata, margin, yPosition);
  yPosition += metadata.length * 5 + 10;

  // Transcript
  if (session.transcriptionSegments && session.transcriptionSegments.length > 0) {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Transcript', margin, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    session.transcriptionSegments.forEach((segment) => {
      // Check if we need a new page
      if (yPosition > pageHeight - 30) {
        doc.addPage();
        yPosition = margin;
      }

      let text = segment.text;
      if (includeTimestamps) {
        const startTime = formatTime(segment.startTime);
        const speaker = segment.speakerLabel ? `[${segment.speakerLabel}] ` : '';
        text = `[${startTime}] ${speaker}${text}`;
      }

      const lines = doc.splitTextToSize(text, maxWidth);
      doc.text(lines, margin, yPosition);
      yPosition += lines.length * 5 + 3;
    });
  }

  // Summary
  if (includeSummary && session.summary) {
    // Check if we need a new page
    if (yPosition > pageHeight - 50) {
      doc.addPage();
      yPosition = margin;
    }

    yPosition += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary', margin, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(session.summary.summaryText, maxWidth);
    doc.text(summaryLines, margin, yPosition);
    yPosition += summaryLines.length * 5 + 10;

    if (session.summary.keyPoints && session.summary.keyPoints.length > 0) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Key Points', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      session.summary.keyPoints.forEach((point) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = margin;
        }
        const lines = doc.splitTextToSize(`• ${point}`, maxWidth);
        doc.text(lines, margin, yPosition);
        yPosition += lines.length * 5 + 2;
      });
      yPosition += 5;
    }

    if (session.summary.actionItems && session.summary.actionItems.length > 0) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Action Items', margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      session.summary.actionItems.forEach((item) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = margin;
        }
        const lines = doc.splitTextToSize(`• ${item}`, maxWidth);
        doc.text(lines, margin, yPosition);
        yPosition += lines.length * 5 + 2;
      });
    }
  }

  return new Blob([doc.output('blob')], { type: 'application/pdf' });
}

/**
 * Format duration in seconds to HH:MM:SS
 */
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format time in seconds to MM:SS
 */
function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

