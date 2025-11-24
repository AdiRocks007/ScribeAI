/**
 * ProcessingOverlay Component
 * Full-screen overlay during AI summary generation
 */

'use client';

import { Loader2, Sparkles } from 'lucide-react';

interface ProcessingOverlayProps {
  progress?: number; // 0-100
  message?: string;
}

export function ProcessingOverlay({ 
  progress, 
  message = 'Generating summary...' 
}: ProcessingOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="processing-title"
      aria-busy="true"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        {/* Icon */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-blue-600 dark:text-blue-400 animate-spin" />
            <Sparkles className="w-6 h-6 text-blue-400 absolute -top-1 -right-1 animate-pulse" />
          </div>
        </div>

        {/* Title */}
        <h3
          id="processing-title"
          className="text-xl font-semibold text-center text-gray-900 dark:text-gray-100 mb-2"
        >
          {message}
        </h3>

        {/* Description */}
        <p className="text-sm text-center text-gray-600 dark:text-gray-400 mb-6">
          Our AI is analyzing your recording and generating a comprehensive summary...
        </p>

        {/* Progress Bar */}
        {progress !== undefined ? (
          <div className="space-y-2">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
              <div
                className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <p className="text-xs text-center text-gray-500 dark:text-gray-400">
              {progress}% complete
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="flex gap-1">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {/* Tips */}
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            This may take a few moments depending on the length of your recording
          </p>
        </div>
      </div>
    </div>
  );
}

