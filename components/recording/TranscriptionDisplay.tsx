/**
 * TranscriptionDisplay Component
 * Scrollable transcript area with real-time updates
 */

'use client';

import { useEffect, useRef } from 'react';
import { TranscriptionSegmentDisplay } from '@/types/recording.types';
import { Mic } from 'lucide-react';

interface TranscriptionDisplayProps {
  segments: TranscriptionSegmentDisplay[];
  className?: string;
}

export function TranscriptionDisplay({ segments, className = '' }: TranscriptionDisplayProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastSegmentRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest segment
  useEffect(() => {
    if (lastSegmentRef.current && scrollRef.current) {
      lastSegmentRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [segments]);

  const formatTimestamp = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  const getSpeakerColor = (speakerLabel?: string): string => {
    if (!speakerLabel) return 'text-gray-700 dark:text-gray-300';
    
    const colors = [
      'text-blue-600 dark:text-blue-400',
      'text-green-600 dark:text-green-400',
      'text-purple-600 dark:text-purple-400',
      'text-orange-600 dark:text-orange-400',
      'text-pink-600 dark:text-pink-400',
    ];
    
    const index = parseInt(speakerLabel.replace(/\D/g, '')) || 0;
    return colors[index % colors.length];
  };

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Live Transcription
        </h3>
        <span className="text-xs text-gray-500 dark:text-gray-400">
          {segments.length} {segments.length === 1 ? 'segment' : 'segments'}
        </span>
      </div>

      {/* Transcript Content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
        role="log"
        aria-live="polite"
        aria-label="Transcription segments"
      >
        {segments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
            <Mic className="w-12 h-12 mb-3 opacity-50" />
            <p className="text-sm">No transcription yet</p>
            <p className="text-xs mt-1">Start recording to see live transcription</p>
          </div>
        ) : (
          segments.map((segment, index) => {
            const isLast = index === segments.length - 1;
            const isLowConfidence = segment.confidence < 0.7;
            const speakerColor = getSpeakerColor(segment.speakerLabel);

            return (
              <div
                key={segment.id}
                ref={isLast ? lastSegmentRef : null}
                className={`
                  p-3 rounded-lg border transition-all
                  ${isLast && !segment.isFinal 
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800' 
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                  }
                `}
              >
                {/* Header with timestamp and speaker */}
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    {segment.speakerLabel && (
                      <span className={`text-xs font-medium ${speakerColor}`}>
                        {segment.speakerLabel}
                      </span>
                    )}
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatTimestamp(segment.startTime)}
                    </span>
                  </div>
                  {isLowConfidence && (
                    <span className="text-xs text-yellow-600 dark:text-yellow-400 italic">
                      Low confidence
                    </span>
                  )}
                </div>

                {/* Transcript text */}
                <p
                  className={`
                    text-sm leading-relaxed
                    ${isLowConfidence ? 'italic text-gray-600 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}
                    ${!segment.isFinal ? 'opacity-75' : ''}
                  `}
                >
                  {segment.displayText || segment.text}
                </p>

                {/* Final indicator */}
                {!segment.isFinal && (
                  <div className="mt-2 flex items-center gap-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                    <span className="text-xs text-blue-600 dark:text-blue-400">Processing...</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

