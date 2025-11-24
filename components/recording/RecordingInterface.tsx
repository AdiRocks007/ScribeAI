/**
 * RecordingInterface Component
 * Main container orchestrating all recording components
 */

'use client';

import { useState, useEffect } from 'react';
import { useRecordingSession } from '@/hooks/useRecordingSession';
import { AudioSourceSelector } from './AudioSourceSelector';
import { RecordingControls } from './RecordingControls';
import { RecordingTimer } from './RecordingTimer';
import { TranscriptionDisplay } from './TranscriptionDisplay';
import { SessionStatus } from './SessionStatus';
import { ProcessingOverlay } from './ProcessingOverlay';
import { SessionSummaryModal } from './SessionSummaryModal';
import { AudioLevelIndicator } from './AudioLevelIndicator';
import { PermissionHandler } from './PermissionHandler';
import { RecordingStatus } from '@/types/recording.types';
import { AlertCircle, Wifi, WifiOff } from 'lucide-react';

export function RecordingInterface() {
  const {
    recordingState,
    sessionMetadata,
    audioLevel,
    permission,
    browserSupport,
    startRecording,
    pauseRecording,
    resumeRecording,
    stopRecording,
    resetRecording,
    setSourceType,
    socketConnected,
    socketError,
  } = useRecordingSession();

  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync error from recordingState
  useEffect(() => {
    if (recordingState.error) {
      setErrorMessage(recordingState.error);
    }
  }, [recordingState.error]);

  // Handle start recording
  const handleStart = async () => {
    try {
      setErrorMessage(null);
      await startRecording(recordingState.sourceType);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to start recording');
    }
  };

  // Handle stop recording
  const handleStop = async () => {
    try {
      setErrorMessage(null);
      await stopRecording();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to stop recording');
    }
  };

  // Show summary modal when completed
  const handleCompleted = () => {
    if (recordingState.status === RecordingStatus.COMPLETED && recordingState.summary) {
      setShowSummaryModal(true);
    }
  };

  // Reset and close summary
  const handleCloseSummary = () => {
    setShowSummaryModal(false);
    resetRecording();
  };

  // Download transcript
  const handleDownload = () => {
    if (!recordingState.transcript.length) return;

    const transcriptText = recordingState.transcript
      .map(segment => `[${new Date(segment.startTime).toLocaleTimeString()}] ${segment.text}`)
      .join('\n\n');

    const blob = new Blob([transcriptText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${sessionMetadata?.sessionId || Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Save session (placeholder - implement API call)
  const handleSave = async () => {
    // TODO: Implement API call to save session
    console.log('Saving session...', sessionMetadata);
  };

  // Share session (placeholder)
  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Recording Session',
          text: recordingState.summary?.summaryText || 'Check out this recording session',
        });
      } catch (error) {
        console.error('Share failed:', error);
      }
    } else {
      // Fallback: copy to clipboard
      const url = `${window.location.origin}/sessions/${sessionMetadata?.sessionId}`;
      navigator.clipboard.writeText(url);
      alert('Session link copied to clipboard!');
    }
  };

  // Show summary when completed
  if (recordingState.status === RecordingStatus.COMPLETED && recordingState.summary) {
    if (!showSummaryModal) {
      handleCompleted();
    }
  }

  const isRecording = recordingState.status === RecordingStatus.RECORDING;
  const isPaused = recordingState.status === RecordingStatus.PAUSED;
  const isProcessing = recordingState.status === RecordingStatus.PROCESSING;
  const isIdle = recordingState.status === RecordingStatus.IDLE;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Error Banner */}
      {errorMessage && (
        <div className="bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center gap-2 text-red-800 dark:text-red-300">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm font-medium">{errorMessage}</span>
              <button
                onClick={() => setErrorMessage(null)}
                className="ml-auto text-red-600 hover:text-red-800"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Connection Status */}
      {!socketConnected && (
        <div className={`border-b ${
          socketError?.includes('not available') || socketError?.includes('SERVER_NOT_RUNNING')
            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
        }`}>
          <div className="max-w-7xl mx-auto px-4 py-2">
            <div className={`flex items-center gap-2 ${
              socketError?.includes('not available') || socketError?.includes('SERVER_NOT_RUNNING')
                ? 'text-red-800 dark:text-red-300'
                : 'text-yellow-800 dark:text-yellow-300'
            }`}>
              <WifiOff className="w-4 h-4" />
              <div className="flex-1">
                <span className="text-xs font-medium">
                  {socketError || 'Connecting to server...'}
                </span>
                {socketError?.includes('not available') && (
                  <div className="text-xs mt-1 opacity-90">
                    💡 Start the Socket.io server in a separate terminal: <code className="bg-red-100 dark:bg-red-900/30 px-1 rounded">npm run server</code>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Controls */}
          <div className="lg:col-span-1 space-y-6">
            {/* Status Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Status
                </h2>
                <SessionStatus status={recordingState.status} />
              </div>

              {/* Connection Indicator */}
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
                {socketConnected ? (
                  <>
                    <Wifi className="w-4 h-4 text-green-500" />
                    <span>Connected</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-yellow-500" />
                    <span>Connecting...</span>
                  </>
                )}
              </div>

              {/* Timer */}
              <div className="mb-6">
                <RecordingTimer
                  duration={recordingState.duration}
                  isPaused={isPaused}
                  className="text-center"
                />
              </div>

              {/* Audio Level */}
              {isRecording && (
                <div className="mb-6">
                  <AudioLevelIndicator level={audioLevel} isRecording={isRecording} />
                </div>
              )}
            </div>

            {/* Source Selector */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <AudioSourceSelector
                selectedSource={recordingState.sourceType}
                onSourceChange={setSourceType}
                disabled={!isIdle}
              />
            </div>

            {/* Permission Handler */}
            {permission !== 'granted' && (
              <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                <PermissionHandler
                  sourceType={recordingState.sourceType}
                  permission={permission}
                  browserSupport={browserSupport}
                  onRequestPermission={async () => {
                    // Permission will be requested when starting recording
                  }}
                />
              </div>
            )}

            {/* Recording Controls */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <RecordingControls
                state={recordingState.status as any}
                duration={recordingState.duration * 1000} // Convert to milliseconds
                onStart={handleStart}
                onPause={pauseRecording}
                onResume={resumeRecording}
                onStop={handleStop}
                disabled={!socketConnected || isProcessing}
              />
            </div>
          </div>

          {/* Right Column - Transcription */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 h-[calc(100vh-12rem)] flex flex-col">
              <TranscriptionDisplay segments={recordingState.transcript} />
            </div>
          </div>
        </div>
      </div>

      {/* Processing Overlay */}
      {isProcessing && (
        <ProcessingOverlay
          progress={recordingState.processingProgress}
          message="Generating summary..."
        />
      )}

      {/* Summary Modal */}
      {showSummaryModal && recordingState.summary && sessionMetadata && (
        <SessionSummaryModal
          summary={recordingState.summary}
          sessionId={sessionMetadata.sessionId}
          onClose={handleCloseSummary}
          onDownload={handleDownload}
          onSave={handleSave}
          onShare={handleShare}
        />
      )}
    </div>
  );
}

