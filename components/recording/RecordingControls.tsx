'use client';

/**
 * RecordingControls Component
 * Start/Pause/Resume/Stop buttons with visual indicators
 */

import { RecordingState as AudioRecordingState } from '@/types/audio.types';
import { RecordingStatus } from '@/types/recording.types';
import { Play, Pause, Square, Loader2 } from 'lucide-react';
import { formatDuration } from '@/lib/utils/format';

interface RecordingControlsProps {
  state: RecordingStatus | AudioRecordingState;
  duration: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  disabled?: boolean;
}

export function RecordingControls({
  state,
  duration,
  onStart,
  onPause,
  onResume,
  onStop,
  disabled = false,
}: RecordingControlsProps) {
  // Handle both RecordingStatus and AudioRecordingState enums
  const isRecording = state === RecordingStatus.RECORDING || state === AudioRecordingState.RECORDING;
  const isPaused = state === RecordingStatus.PAUSED || state === AudioRecordingState.PAUSED;
  const isIdle = state === RecordingStatus.IDLE || state === AudioRecordingState.IDLE;
  const isStopped = state === RecordingStatus.COMPLETED || state === AudioRecordingState.STOPPED;

  return (
    <div className="space-y-4">
      {/* Timer Display */}
      <div className="flex items-center justify-center gap-3">
        {isRecording && (
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
            <span className="text-sm font-medium text-red-500">Recording</span>
          </div>
        )}
        
        <div className="text-3xl font-mono font-bold tabular-nums">
          {formatDuration(duration)}
        </div>
        
        {isPaused && (
          <span className="text-sm font-medium text-yellow-500">Paused</span>
        )}
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-center gap-3">
        {/* Start Button */}
        {(isIdle || isStopped) && (
          <button
            onClick={onStart}
            disabled={disabled}
            className="
              flex items-center justify-center gap-2 px-8 py-4
              bg-blue-500 hover:bg-blue-600 text-white rounded-full
              font-medium transition-all shadow-lg hover:shadow-xl
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            <Play className="w-5 h-5" fill="currentColor" />
            <span>Start Recording</span>
          </button>
        )}

        {/* Pause Button */}
        {isRecording && (
          <>
            <button
              onClick={onPause}
              disabled={disabled}
              className="
                flex items-center justify-center gap-2 px-6 py-3
                bg-yellow-500 hover:bg-yellow-600 text-white rounded-full
                font-medium transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <Pause className="w-5 h-5" />
              <span>Pause</span>
            </button>

            <button
              onClick={onStop}
              disabled={disabled}
              className="
                flex items-center justify-center gap-2 px-6 py-3
                bg-red-500 hover:bg-red-600 text-white rounded-full
                font-medium transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <Square className="w-5 h-5" fill="currentColor" />
              <span>Stop</span>
            </button>
          </>
        )}

        {/* Resume Button */}
        {isPaused && (
          <>
            <button
              onClick={onResume}
              disabled={disabled}
              className="
                flex items-center justify-center gap-2 px-6 py-3
                bg-green-500 hover:bg-green-600 text-white rounded-full
                font-medium transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <Play className="w-5 h-5" fill="currentColor" />
              <span>Resume</span>
            </button>

            <button
              onClick={onStop}
              disabled={disabled}
              className="
                flex items-center justify-center gap-2 px-6 py-3
                bg-red-500 hover:bg-red-600 text-white rounded-full
                font-medium transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <Square className="w-5 h-5" fill="currentColor" />
              <span>Stop</span>
            </button>
          </>
        )}
      </div>

      {/* State Indicator */}
      <div className="text-center">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {(state === RecordingStatus.IDLE || state === AudioRecordingState.IDLE) && 'Ready to record'}
          {(state === RecordingStatus.RECORDING || state === AudioRecordingState.RECORDING) && 'Recording in progress...'}
          {(state === RecordingStatus.PAUSED || state === AudioRecordingState.PAUSED) && 'Recording paused'}
          {(state === RecordingStatus.COMPLETED || state === AudioRecordingState.STOPPED) && 'Recording stopped'}
          {(state === RecordingStatus.ERROR || state === AudioRecordingState.ERROR) && 'An error occurred'}
        </p>
      </div>
    </div>
  );
}

