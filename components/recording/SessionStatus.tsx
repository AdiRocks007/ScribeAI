/**
 * SessionStatus Component
 * Status badge with color coding and icons
 */

'use client';

import { RecordingStatus } from '@/types/recording.types';
import { 
  Radio, 
  Pause, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Square 
} from 'lucide-react';

interface SessionStatusProps {
  status: RecordingStatus;
  className?: string;
}

export function SessionStatus({ status, className = '' }: SessionStatusProps) {
  const statusConfig: Record<RecordingStatus, {
    label: string;
    color: string;
    icon: typeof Radio;
    pulse: boolean;
    spinning?: boolean;
  }> = {
    [RecordingStatus.IDLE]: {
      label: 'Ready',
      color: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
      icon: Radio,
      pulse: false,
    },
    [RecordingStatus.RECORDING]: {
      label: 'Recording',
      color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      icon: Radio,
      pulse: true,
    },
    [RecordingStatus.PAUSED]: {
      label: 'Paused',
      color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      icon: Pause,
      pulse: false,
    },
    [RecordingStatus.STOPPING]: {
      label: 'Stopping',
      color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
      icon: Square,
      pulse: false,
    },
    [RecordingStatus.PROCESSING]: {
      label: 'Processing',
      color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      icon: Loader2,
      pulse: false,
      spinning: true,
    },
    [RecordingStatus.COMPLETED]: {
      label: 'Completed',
      color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      icon: CheckCircle2,
      pulse: false,
    },
    [RecordingStatus.ERROR]: {
      label: 'Error',
      color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
      icon: AlertCircle,
      pulse: false,
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div
      className={`
        inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium
        ${config.color}
        ${config.pulse ? 'animate-pulse' : ''}
        ${className}
      `}
      role="status"
      aria-live="polite"
      aria-label={`Status: ${config.label}`}
    >
      <Icon 
        className={`w-4 h-4 ${config.spinning ? 'animate-spin' : ''}`} 
        aria-hidden="true"
      />
      <span>{config.label}</span>
    </div>
  );
}

