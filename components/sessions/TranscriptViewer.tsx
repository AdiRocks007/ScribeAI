/**
 * TranscriptViewer Component
 * Display full transcript with speaker labels and timestamps
 */

'use client';

import React, { useState, useMemo } from 'react';
import { TranscriptionSegment } from '@/types/session.types';
import { formatTime } from '@/lib/utils/format';
import { Search, Clock } from 'lucide-react';

interface TranscriptViewerProps {
  segments: TranscriptionSegment[];
  searchTerm?: string;
}

export function TranscriptViewer({ segments, searchTerm }: TranscriptViewerProps) {
  const [highlightIndex, setHighlightIndex] = useState<number | null>(null);

  const filteredSegments = useMemo(() => {
    if (!searchTerm) return segments;

    const term = searchTerm.toLowerCase();
    return segments.map((segment, index) => {
      const matches = segment.text.toLowerCase().includes(term);
      return { segment, index, matches };
    }).filter(item => item.matches).map(item => item.segment);
  }, [segments, searchTerm]);

  const highlightText = (text: string, term?: string) => {
    if (!term) return text;

    const parts = text.split(new RegExp(`(${term})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === term.toLowerCase() ? (
        <mark key={index} className="bg-yellow-200 dark:bg-yellow-800">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const getSpeakerColor = (speakerLabel?: string) => {
    if (!speakerLabel) return 'text-gray-700 dark:text-gray-300';

    // Generate consistent color based on speaker label
    const colors = [
      'text-blue-600 dark:text-blue-400',
      'text-green-600 dark:text-green-400',
      'text-purple-600 dark:text-purple-400',
      'text-orange-600 dark:text-orange-400',
      'text-pink-600 dark:text-pink-400',
    ];
    const index = speakerLabel.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (segments.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        No transcript available
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {filteredSegments.map((segment, index) => (
        <div
          key={segment.id}
          className={`p-4 rounded-lg border ${
            highlightIndex === index
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
          } transition-colors`}
        >
          <div className="flex items-start gap-4">
            {/* Timestamp */}
            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 min-w-[80px]">
              <Clock className="w-3 h-3" />
              <span>{formatTime(segment.startTime)}</span>
            </div>

            {/* Content */}
            <div className="flex-1">
              {/* Speaker Label */}
              {segment.speakerLabel && (
                <div className={`text-sm font-medium mb-1 ${getSpeakerColor(segment.speakerLabel)}`}>
                  {segment.speakerLabel}
                </div>
              )}

              {/* Text */}
              <p className="text-gray-900 dark:text-gray-100">
                {highlightText(segment.text, searchTerm)}
              </p>

              {/* Confidence */}
              {segment.confidence < 0.8 && (
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 italic">
                  Low confidence ({Math.round(segment.confidence * 100)}%)
                </p>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

