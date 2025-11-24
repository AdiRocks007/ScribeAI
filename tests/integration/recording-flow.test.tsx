/**
 * Recording Flow Integration Tests
 * Integration tests for recording functionality using Vitest
 * Note: For full E2E tests with browser automation, install Playwright:
 * npm install -D @playwright/test
 * npx playwright install
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import { RecordingInterface } from '@/components/recording/RecordingInterface';
import { useRecordingSession } from '@/hooks/useRecordingSession';
import { useAuth } from '@/lib/auth/client';
import { RecordingStatus } from '@/types/recording.types';
import { AudioSourceType, RecordingState } from '@/types/audio.types';

// Mock dependencies
vi.mock('@/hooks/useRecordingSession');
vi.mock('@/lib/auth/client');

const mockUseRecordingSession = vi.mocked(useRecordingSession);
const mockUseAuth = vi.mocked(useAuth);

describe('Recording Flow Integration', () => {
  const createMockSession = (overrides = {}) => ({
    recordingState: {
      status: RecordingStatus.IDLE,
      sourceType: AudioSourceType.MICROPHONE,
      duration: 0,
      transcript: [],
      isProcessing: false,
      ...overrides.recordingState,
    },
    sessionMetadata: null,
    audioLevel: 0,
    permission: 'granted' as const,
    browserSupport: {
      mediaRecorder: true,
      getUserMedia: true,
      getDisplayMedia: true,
      webm: true,
      opus: true,
      audioContext: true,
    },
    startRecording: vi.fn(),
    pauseRecording: vi.fn(),
    resumeRecording: vi.fn(),
    stopRecording: vi.fn(),
    resetRecording: vi.fn(),
    setSourceType: vi.fn(),
    socketConnected: true,
    ...overrides,
  });

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { id: '1', email: 'test@example.com', name: 'Test User' },
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
      getSession: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('should complete full recording flow: start -> pause -> resume -> stop', async () => {
    const startRecording = vi.fn().mockResolvedValue(undefined);
    const pauseRecording = vi.fn();
    const resumeRecording = vi.fn();
    const stopRecording = vi.fn().mockResolvedValue(undefined);

    // Initial state: IDLE
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        startRecording,
        pauseRecording,
        resumeRecording,
        stopRecording,
      })
    );

    const { rerender } = render(<RecordingInterface />);
    
    // Step 1: Start recording
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    expect(startButton).toBeInTheDocument();
    fireEvent.click(startButton);
    
    await waitFor(() => {
      expect(startRecording).toHaveBeenCalled();
      // Check it was called with the correct source type
      const calls = startRecording.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      expect(calls[0][0]).toBe(AudioSourceType.MICROPHONE);
    });

    // Step 2: Recording state
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.RECORDING,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 30,
          transcript: [],
          isProcessing: false,
        },
        pauseRecording,
        resumeRecording,
        stopRecording,
      })
    );

    // Re-render to update state
    rerender(<RecordingInterface />);
    
    // Use more specific selectors to avoid ambiguity
    expect(screen.getByRole('status', { name: /Status: Recording/i })).toBeInTheDocument();
    const pauseButton = screen.getByRole('button', { name: /Pause/i });
    expect(pauseButton).toBeInTheDocument();
    const stopButtons = screen.getAllByRole('button', { name: /Stop/i });
    expect(stopButtons.length).toBeGreaterThan(0);

    // Step 3: Pause recording
    fireEvent.click(pauseButton);
    
    await waitFor(() => {
      expect(pauseRecording).toHaveBeenCalled();
    });

    // Step 4: Paused state
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.PAUSED,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 30,
          transcript: [],
          isProcessing: false,
        },
        resumeRecording,
        stopRecording,
      })
    );

    rerender(<RecordingInterface />);
    
    expect(screen.getByRole('status', { name: /Status: Paused/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resume/i })).toBeInTheDocument();

    // Step 5: Resume recording
    fireEvent.click(screen.getByRole('button', { name: /Resume/i }));
    
    await waitFor(() => {
      expect(resumeRecording).toHaveBeenCalled();
    });

    // Step 6: Stop recording
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.RECORDING,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 60,
          transcript: [],
          isProcessing: false,
        },
        stopRecording,
      })
    );

    rerender(<RecordingInterface />);
    
    // Use getAllByRole and select the first Stop button
    const stopButtonsFinal = screen.getAllByRole('button', { name: /Stop/i });
    fireEvent.click(stopButtonsFinal[0]);
    
    await waitFor(() => {
      expect(stopRecording).toHaveBeenCalled();
    });
  });

  it('should display transcription updates in real-time', async () => {
    const transcript = [
      {
        id: '1',
        sequenceNumber: 0,
        text: 'First segment',
        startTime: Date.now(),
        endTime: Date.now() + 1000,
        confidence: 0.9,
        displayText: 'First segment',
        isFinal: true,
      },
      {
        id: '2',
        sequenceNumber: 1,
        text: 'Second segment',
        startTime: Date.now() + 1000,
        endTime: Date.now() + 2000,
        confidence: 0.85,
        displayText: 'Second segment',
        isFinal: true,
      },
    ];

    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.RECORDING,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 30,
          transcript,
          isProcessing: false,
        },
      })
    );

    render(<RecordingInterface />);
    
    expect(screen.getByText(/First segment/i)).toBeInTheDocument();
    expect(screen.getByText(/Second segment/i)).toBeInTheDocument();
    expect(screen.getByText(/2 segments/i)).toBeInTheDocument();
  });

  it('should show processing overlay and summary modal after stop', async () => {
    const summary = {
      summaryText: 'Test summary text',
      keyPoints: ['Key point 1', 'Key point 2'],
      actionItems: ['Action item 1'],
      sentiment: 'POSITIVE' as const,
    };

    // Processing state
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.PROCESSING,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 60,
          transcript: [],
          isProcessing: true,
          processingProgress: 50,
        },
        sessionMetadata: {
          sessionId: 'test-session',
          sourceType: AudioSourceType.MICROPHONE,
          startTime: Date.now(),
          duration: 60,
          status: RecordingStatus.PROCESSING,
        },
      })
    );

    const { rerender } = render(<RecordingInterface />);
    
    expect(screen.getByText(/Generating summary/i)).toBeInTheDocument();
    expect(screen.getByText(/50% complete/i)).toBeInTheDocument();

    // Completed state with summary
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.COMPLETED,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 60,
          transcript: [],
          isProcessing: false,
          summary,
        },
        sessionMetadata: {
          sessionId: 'test-session',
          sourceType: AudioSourceType.MICROPHONE,
          startTime: Date.now(),
          duration: 60,
          status: RecordingStatus.COMPLETED,
        },
      })
    );

    rerender(<RecordingInterface />);
    
    await waitFor(() => {
      expect(screen.getByText(/Session Summary/i)).toBeInTheDocument();
      expect(screen.getByText(/Test summary text/i)).toBeInTheDocument();
      expect(screen.getByText(/Key point 1/i)).toBeInTheDocument();
      expect(screen.getByText(/Action item 1/i)).toBeInTheDocument();
    });
  });

  it('should handle source type switching', async () => {
    const setSourceType = vi.fn();
    
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        setSourceType,
      })
    );

    render(<RecordingInterface />);
    
    // Switch to Tab Share
    const tabShareButton = screen.getByText(/Tab Share/i);
    fireEvent.click(tabShareButton);
    
    await waitFor(() => {
      expect(setSourceType).toHaveBeenCalledWith(AudioSourceType.TAB_SHARE);
    });
  });

  it('should handle error states', () => {
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        recordingState: {
          status: RecordingStatus.ERROR,
          sourceType: AudioSourceType.MICROPHONE,
          duration: 0,
          transcript: [],
          isProcessing: false,
          error: 'Test error message',
        },
      })
    );

    render(<RecordingInterface />);
    
    // Error should be displayed in the error banner
    expect(screen.getByText(/Test error message/i)).toBeInTheDocument();
    // Status should show Error (use getByRole with status role)
    const errorStatus = screen.getByRole('status', { name: /Status: Error/i });
    expect(errorStatus).toBeInTheDocument();
  });

  it('should disable controls when socket is disconnected', () => {
    mockUseRecordingSession.mockReturnValue(
      createMockSession({
        socketConnected: false,
      })
    );

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Connecting to server/i)).toBeInTheDocument();
    // Find the button by role instead of text to avoid ambiguity
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    expect(startButton).toBeDisabled();
  });
});

