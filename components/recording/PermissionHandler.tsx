'use client';

/**
 * PermissionHandler Component
 * Handles permission requests and shows error messages
 */

import { AudioRecorderError, AudioErrorCode, AudioSourceType, BrowserSupport } from '@/types/audio.types';
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { BrowserCheck } from '@/lib/audio/browser-check';

interface PermissionHandlerProps {
  permission: 'granted' | 'denied' | 'prompt';
  error?: AudioRecorderError | null;
  sourceType: AudioSourceType;
  browserSupport?: BrowserSupport;
  onRequestPermission?: () => Promise<void>;
}

export function PermissionHandler({
  permission,
  error = null,
  sourceType,
  browserSupport,
  onRequestPermission,
}: PermissionHandlerProps) {
  const support = browserSupport || BrowserCheck.checkSupport();
  const isSupported = BrowserCheck.isFullySupported();

  // Don't show anything if permission is granted and no errors
  if (permission === 'granted' && !error) {
    return null;
  }

  // Browser not supported
  if (!isSupported) {
    const unsupported = BrowserCheck.getUnsupportedFeatures();
    
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-red-700 dark:text-red-300 mb-1">
              Browser Not Supported
            </h4>
            <p className="text-sm text-red-600 dark:text-red-400 mb-2">
              Your browser doesn&apos;t support the required features for audio recording.
            </p>
            <ul className="text-xs text-red-600 dark:text-red-400 list-disc list-inside space-y-1">
              {unsupported.map((feature) => (
                <li key={feature}>{feature} is not available</li>
              ))}
            </ul>
            <p className="text-xs text-red-600 dark:text-red-400 mt-2">
              Please use a modern browser like Chrome, Firefox, or Edge.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Permission denied
  if (permission === 'denied') {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-red-700 dark:text-red-300 mb-1">
              Permission Denied
            </h4>
            <p className="text-sm text-red-600 dark:text-red-400">
              {sourceType === AudioSourceType.MICROPHONE
                ? 'Microphone access was denied. Please enable microphone permissions in your browser settings.'
                : 'Tab sharing was cancelled. Please try again and make sure to check "Share tab audio" in the dialog.'}
            </p>
            {onRequestPermission && (
              <button
                onClick={onRequestPermission}
                className="mt-3 text-sm text-red-700 dark:text-red-300 underline hover:no-underline"
              >
                Request permission again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Error occurred
  if (error) {
    return (
      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-yellow-700 dark:text-yellow-300 mb-1">
              {getErrorTitle(error.code)}
            </h4>
            <p className="text-sm text-yellow-600 dark:text-yellow-400">
              {error.message}
            </p>
            {error.code === AudioErrorCode.NO_AUDIO_TRACK && (
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                💡 Tip: When sharing a tab, make sure to check the &quot;Share tab audio&quot; checkbox in the dialog.
              </p>
            )}
            {error.code === AudioErrorCode.DEVICE_NOT_FOUND && (
              <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                💡 Tip: Make sure your microphone is connected and not being used by another application.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Permission prompt (initial state)
  if (permission === 'prompt') {
    return (
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-700 dark:text-blue-300 mb-1">
              Permission Required
            </h4>
            <p className="text-sm text-blue-600 dark:text-blue-400 mb-3">
              {sourceType === AudioSourceType.MICROPHONE
                ? 'We need access to your microphone to record audio.'
                : 'We need permission to share a browser tab to record its audio.'}
            </p>
            {onRequestPermission && (
              <button
                onClick={onRequestPermission}
                className="
                  px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white 
                  rounded-lg text-sm font-medium transition-colors
                "
              >
                Grant Permission
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

/**
 * Get user-friendly error title
 */
function getErrorTitle(code: AudioErrorCode): string {
  switch (code) {
    case AudioErrorCode.PERMISSION_DENIED:
      return 'Permission Denied';
    case AudioErrorCode.NO_AUDIO_TRACK:
      return 'No Audio Track Found';
    case AudioErrorCode.DEVICE_NOT_FOUND:
      return 'Device Not Found';
    case AudioErrorCode.UNSUPPORTED_BROWSER:
      return 'Browser Not Supported';
    case AudioErrorCode.STREAM_ENDED:
      return 'Stream Ended Unexpectedly';
    case AudioErrorCode.RECORDING_FAILED:
      return 'Recording Failed';
    case AudioErrorCode.INVALID_STATE:
      return 'Invalid Recording State';
    case AudioErrorCode.CHUNK_ERROR:
      return 'Chunk Processing Error';
    default:
      return 'An Error Occurred';
  }
}

