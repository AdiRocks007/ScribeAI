/**
 * RecordingInterface Unit Tests
 * Tests for the main recording interface component
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { RecordingInterface } from '@/components/recording/RecordingInterface';
import { useRecordingSession } from '@/hooks/useRecordingSession';
import { useAuth } from '@/lib/auth/client';
import { RecordingStatus } from '@/types/recording.types';
import { AudioSourceType } from '@/types/audio.types';

// Mock dependencies
vi.mock('@/hooks/useRecordingSession');
vi.mock('@/lib/auth/client');

const mockUseRecordingSession = vi.mocked(useRecordingSession);
const mockUseAuth = vi.mocked(useAuth);

describe('RecordingInterface', () => {
  const defaultMockSession = {
    recordingState: {
      status: RecordingStatus.IDLE,
      sourceType: AudioSourceType.MICROPHONE,
      duration: 0,
      transcript: [],
      isProcessing: false,
    },
    sessionMetadata: null,
    audioLevel: 0,
    permission: 'prompt' as const,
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
  };

  beforeEach(() => {
    mockUseAuth.mockReturnValue({
      user: { id: '1', email: 'test@example.com', name: 'Test User' },
      isLoading: false,
      login: vi.fn(),
      signup: vi.fn(),
      logout: vi.fn(),
      getSession: vi.fn(),
    });

    mockUseRecordingSession.mockReturnValue(defaultMockSession);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should render recording interface', () => {
    render(<RecordingInterface />);
    
    expect(screen.getByText(/ScribeAI/i)).toBeInTheDocument();
    expect(screen.getByText(/Status/i)).toBeInTheDocument();
    expect(screen.getByText(/Audio Source/i)).toBeInTheDocument();
  });

  it('should display idle state correctly', () => {
    render(<RecordingInterface />);
    
    expect(screen.getByText(/Ready/i)).toBeInTheDocument();
    expect(screen.getByText(/Start Recording/i)).toBeInTheDocument();
  });

  it('should handle start recording', async () => {
    const startRecording = vi.fn();
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      startRecording,
    });

    render(<RecordingInterface />);
    
    const startButton = screen.getByText(/Start Recording/i);
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startRecording).toHaveBeenCalledWith(
        AudioSourceType.MICROPHONE,
        undefined
      );
    });
  });

  it('should display recording state', () => {
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.RECORDING,
        duration: 30,
      },
    });

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Recording/i)).toBeInTheDocument();
    expect(screen.getByText(/Pause/i)).toBeInTheDocument();
    expect(screen.getByText(/Stop/i)).toBeInTheDocument();
  });

  it('should handle pause recording', async () => {
    const pauseRecording = vi.fn();
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.RECORDING,
        duration: 30,
      },
      pauseRecording,
    });

    render(<RecordingInterface />);
    
    const pauseButton = screen.getByText(/Pause/i);
    fireEvent.click(pauseButton);

    await waitFor(() => {
      expect(pauseRecording).toHaveBeenCalled();
    });
  });

  it('should handle resume recording', async () => {
    const resumeRecording = vi.fn();
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.PAUSED,
        duration: 30,
      },
      resumeRecording,
    });

    render(<RecordingInterface />);
    
    const resumeButton = screen.getByText(/Resume/i);
    fireEvent.click(resumeButton);

    await waitFor(() => {
      expect(resumeRecording).toHaveBeenCalled();
    });
  });

  it('should handle stop recording', async () => {
    const stopRecording = vi.fn();
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.RECORDING,
        duration: 30,
      },
      stopRecording,
    });

    render(<RecordingInterface />);
    
    const stopButton = screen.getByText(/Stop/i);
    fireEvent.click(stopButton);

    await waitFor(() => {
      expect(stopRecording).toHaveBeenCalled();
    });
  });

  it('should display transcription segments', () => {
    const transcript = [
      {
        id: '1',
        sequenceNumber: 0,
        text: 'Hello world',
        startTime: Date.now(),
        endTime: Date.now() + 1000,
        confidence: 0.9,
        displayText: 'Hello world',
        isFinal: true,
      },
      {
        id: '2',
        sequenceNumber: 1,
        text: 'This is a test',
        startTime: Date.now() + 1000,
        endTime: Date.now() + 2000,
        confidence: 0.85,
        displayText: 'This is a test',
        isFinal: true,
      },
    ];

    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.RECORDING,
        transcript,
      },
    });

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Hello world/i)).toBeInTheDocument();
    expect(screen.getByText(/This is a test/i)).toBeInTheDocument();
    expect(screen.getByText(/2 segments/i)).toBeInTheDocument();
  });

  it('should display processing overlay when processing', () => {
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.PROCESSING,
        isProcessing: true,
        processingProgress: 50,
      },
    });

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Generating summary/i)).toBeInTheDocument();
    expect(screen.getByText(/50% complete/i)).toBeInTheDocument();
  });

  it('should display summary modal when completed', async () => {
    const summary = {
      summaryText: 'This is a test summary',
      keyPoints: ['Point 1', 'Point 2'],
      actionItems: ['Action 1'],
      sentiment: 'POSITIVE' as const,
    };

    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.COMPLETED,
        summary,
      },
      sessionMetadata: {
        sessionId: 'test-session',
        sourceType: AudioSourceType.MICROPHONE,
        startTime: Date.now(),
        duration: 60,
        status: RecordingStatus.COMPLETED,
      },
    });

    render(<RecordingInterface />);
    
    await waitFor(() => {
      expect(screen.getByText(/Session Summary/i)).toBeInTheDocument();
      expect(screen.getByText(/This is a test summary/i)).toBeInTheDocument();
      expect(screen.getByText(/Point 1/i)).toBeInTheDocument();
      expect(screen.getByText(/Action 1/i)).toBeInTheDocument();
    });
  });

  it('should display error message when error occurs', () => {
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.ERROR,
        error: 'Test error message',
      },
    });

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Test error message/i)).toBeInTheDocument();
  });

  it('should display connection status when disconnected', () => {
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      socketConnected: false,
    });

    render(<RecordingInterface />);
    
    expect(screen.getByText(/Connecting to server/i)).toBeInTheDocument();
  });

  it('should disable controls when processing', () => {
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      recordingState: {
        ...defaultMockSession.recordingState,
        status: RecordingStatus.PROCESSING,
        isProcessing: true,
      },
    });

    render(<RecordingInterface />);
    
    const startButton = screen.queryByText(/Start Recording/i);
    expect(startButton).toBeDisabled();
  });

  it('should handle source type change', async () => {
    const setSourceType = vi.fn();
    mockUseRecordingSession.mockReturnValue({
      ...defaultMockSession,
      setSourceType,
    });

    render(<RecordingInterface />);
    
    const tabShareButton = screen.getByText(/Tab Share/i);
    fireEvent.click(tabShareButton);

    await waitFor(() => {
      expect(setSourceType).toHaveBeenCalledWith(AudioSourceType.TAB_SHARE);
    });
  });
});

