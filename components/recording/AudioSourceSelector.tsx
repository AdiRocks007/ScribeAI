'use client';

/**
 * AudioSourceSelector Component
 * Radio buttons for selecting audio source (Microphone vs Tab Share)
 */

import { AudioSourceType } from '@/types/audio.types';
import { Mic, Monitor } from 'lucide-react';

interface AudioSourceSelectorProps {
  selectedSource: AudioSourceType;
  onSourceChange: (source: AudioSourceType) => void;
  disabled?: boolean;
}

export function AudioSourceSelector({
  selectedSource,
  onSourceChange,
  disabled = false,
}: AudioSourceSelectorProps) {
  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Audio Source
      </label>
      
      <div className="grid grid-cols-2 gap-3">
        {/* Microphone Option */}
        <button
          type="button"
          onClick={() => onSourceChange(AudioSourceType.MICROPHONE)}
          disabled={disabled}
          className={`
            flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all
            ${selectedSource === AudioSourceType.MICROPHONE
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          <Mic className="w-5 h-5" />
          <span className="font-medium">Microphone</span>
        </button>

        {/* Tab Share Option */}
        <button
          type="button"
          onClick={() => onSourceChange(AudioSourceType.TAB_SHARE)}
          disabled={disabled}
          className={`
            flex items-center justify-center gap-3 p-4 rounded-lg border-2 transition-all
            ${selectedSource === AudioSourceType.TAB_SHARE
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          <Monitor className="w-5 h-5" />
          <span className="font-medium">Tab Share</span>
        </button>
      </div>

      {/* Description */}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {selectedSource === AudioSourceType.MICROPHONE
          ? 'Record audio from your microphone'
          : 'Share a browser tab to record its audio (e.g., Google Meet, Zoom)'}
      </p>
    </div>
  );
}

