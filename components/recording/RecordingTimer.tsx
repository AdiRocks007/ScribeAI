/**
 * RecordingTimer Component
 * Displays elapsed recording time in HH:MM:SS format
 */

'use client';

import { useEffect, useState } from 'react';

interface RecordingTimerProps {
  duration: number; // seconds
  isPaused: boolean;
  className?: string;
}

export function RecordingTimer({ duration, isPaused, className = '' }: RecordingTimerProps) {
  const formatTime = (seconds: number): string => {
    // Ensure seconds is a valid number
    const totalSeconds = Math.max(0, Math.floor(seconds || 0));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`font-mono text-4xl font-bold tabular-nums ${className}`}>
      {formatTime(duration)}
    </div>
  );
}

