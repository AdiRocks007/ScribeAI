/**
 * SessionCard Component
 * Individual session card display
 */

'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Mic, Monitor, Upload, Calendar, MoreVertical } from 'lucide-react';
import { RecordingSession, SessionStatus, SourceType } from '@/types/session.types';
import { formatDuration } from '@/lib/utils/format';

interface SessionCardProps {
  session: RecordingSession;
  onDelete?: (id: string) => void;
  onExport?: (id: string, format: string) => void;
}

export function SessionCard({ session, onDelete, onExport }: SessionCardProps) {
  const getStatusColor = (status: SessionStatus) => {
    switch (status) {
      case SessionStatus.RECORDING:
        return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      case SessionStatus.PAUSED:
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
      case SessionStatus.PROCESSING:
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';
      case SessionStatus.COMPLETED:
        return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      case SessionStatus.FAILED:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  const getSourceIcon = (sourceType: SourceType) => {
    switch (sourceType) {
      case SourceType.MICROPHONE:
        return <Mic className="w-4 h-4" />;
      case SourceType.TAB_SHARE:
        return <Monitor className="w-4 h-4" />;
      case SourceType.UPLOAD:
        return <Upload className="w-4 h-4" />;
      default:
        return <Mic className="w-4 h-4" />;
    }
  };

  const previewText = session.transcriptionSegments?.[0]?.text || '';
  const truncatedPreview = previewText.length > 100 
    ? previewText.substring(0, 100) + '...' 
    : previewText;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <Link
            href={`/sessions/${session.id}`}
            className="text-lg font-semibold text-gray-900 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {session.title}
          </Link>
          {session.description && (
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
              {session.description}
            </p>
          )}
        </div>
        <div className="relative group">
          <button className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <MoreVertical className="w-5 h-5" />
          </button>
          {/* Dropdown menu would go here */}
        </div>
      </div>

      {/* Status and Metadata */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(session.status)}`}>
          {session.status}
        </span>
        <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
          {getSourceIcon(session.sourceType)}
          <span className="capitalize">{session.sourceType.toLowerCase().replace('_', ' ')}</span>
        </div>
        {session.duration && (
          <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
            <Clock className="w-4 h-4" />
            <span>{formatDuration(session.duration)}</span>
          </div>
        )}
        <div className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400">
          <Calendar className="w-4 h-4" />
          <span>{new Date(session.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Preview */}
      {truncatedPreview && (
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
          {truncatedPreview}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
        <Link
          href={`/sessions/${session.id}`}
          className="flex-1 px-4 py-2 text-sm font-medium text-center text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
        >
          View Details
        </Link>
        {onExport && (
          <button
            onClick={() => onExport(session.id, 'json')}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Export
          </button>
        )}
        {onDelete && (
          <button
            onClick={() => onDelete(session.id)}
            className="px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

