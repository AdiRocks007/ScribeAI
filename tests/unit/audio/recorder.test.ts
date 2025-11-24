/**
 * AudioRecorder Unit Tests
 * Tests for recorder class with mocked MediaRecorder API
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AudioRecorder } from '@/lib/audio/recorder';
import { AudioSourceType, RecordingState, AudioChunk } from '@/types/audio.types';

// Mock MediaRecorder
class MockMediaRecorder {
  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  ondataavailable: ((event: BlobEvent) => void) | null = null;
  onstart: (() => void) | null = null;
  onpause: (() => void) | null = null;
  onresume: (() => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: Event) => void) | null = null;

  constructor(stream: MediaStream, options?: any) {}

  start() {
    this.state = 'recording';
    if (this.onstart) this.onstart();
  }

  pause() {
    this.state = 'paused';
    if (this.onpause) this.onpause();
  }

  resume() {
    this.state = 'recording';
    if (this.onresume) this.onresume();
  }

  stop() {
    this.state = 'inactive';
    if (this.onstop) this.onstop();
  }

  requestData() {
    if (this.ondataavailable) {
      const blob = new Blob(['mock audio data'], { type: 'audio/webm' });
      this.ondataavailable(new BlobEvent('dataavailable', { data: blob }));
    }
  }

  static isTypeSupported(type: string) {
    return type === 'audio/webm' || type === 'audio/webm;codecs=opus';
  }
}

// Mock MediaStream
class MockMediaStream {
  private tracks: MediaStreamTrack[] = [];

  constructor() {
    const track = {
      kind: 'audio',
      id: 'mock-track',
      enabled: true,
      muted: false,
      readyState: 'live',
      stop: vi.fn(),
      onended: null,
    } as any;
    
    this.tracks.push(track);
  }

  getTracks() {
    return this.tracks;
  }

  getAudioTracks() {
    return this.tracks.filter(t => t.kind === 'audio');
  }

  getVideoTracks() {
    return [];
  }
}

describe('AudioRecorder', () => {
  let mockStream: MediaStream;
  let onChunk: ReturnType<typeof vi.fn>;
  let onStateChange: ReturnType<typeof vi.fn>;
  let onError: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Setup mocks
    global.MediaRecorder = MockMediaRecorder as any;
    mockStream = new MockMediaStream() as any;
    
    onChunk = vi.fn();
    onStateChange = vi.fn();
    onError = vi.fn();

    // Mock timers
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('should initialize recorder', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onChunk,
      onStateChange,
      onError,
    });

    expect(recorder).toBeDefined();
    expect(recorder.getState()).toBe(RecordingState.IDLE);
  });

  it('should start recording', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onChunk,
      onStateChange,
    });

    recorder.start();

    expect(onStateChange).toHaveBeenCalledWith(RecordingState.RECORDING);
    expect(recorder.getState()).toBe(RecordingState.RECORDING);
  });

  it('should generate chunks every 30 seconds', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onChunk,
    });

    recorder.start();

    // Fast-forward 30 seconds
    vi.advanceTimersByTime(30000);

    expect(onChunk).toHaveBeenCalled();
    const chunk: AudioChunk = onChunk.mock.calls[0][0];
    expect(chunk.sequenceNumber).toBe(0);
    expect(chunk.data).toBeInstanceOf(Blob);
  });

  it('should pause recording', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onStateChange,
    });

    recorder.start();
    recorder.pause();

    expect(onStateChange).toHaveBeenCalledWith(RecordingState.PAUSED);
    expect(recorder.getState()).toBe(RecordingState.PAUSED);
  });

  it('should resume recording', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onStateChange,
    });

    recorder.start();
    recorder.pause();
    recorder.resume();

    expect(onStateChange).toHaveBeenLastCalledWith(RecordingState.RECORDING);
    expect(recorder.getState()).toBe(RecordingState.RECORDING);
  });

  it('should stop recording', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onStateChange,
    });

    recorder.start();
    recorder.stop();

    expect(onStateChange).toHaveBeenLastCalledWith(RecordingState.STOPPED);
    expect(recorder.getState()).toBe(RecordingState.STOPPED);
  });

  it('should track duration correctly', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
    });

    recorder.start();
    
    // Advance 5 seconds
    vi.advanceTimersByTime(5000);
    
    expect(recorder.getDuration()).toBeGreaterThan(0);
  });

  it('should handle multiple chunks with correct sequence numbers', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onChunk,
    });

    recorder.start();

    // Generate 3 chunks
    vi.advanceTimersByTime(30000);
    vi.advanceTimersByTime(30000);
    vi.advanceTimersByTime(30000);

    expect(onChunk).toHaveBeenCalledTimes(3);
    
    const chunk1: AudioChunk = onChunk.mock.calls[0][0];
    const chunk2: AudioChunk = onChunk.mock.calls[1][0];
    const chunk3: AudioChunk = onChunk.mock.calls[2][0];

    expect(chunk1.sequenceNumber).toBe(0);
    expect(chunk2.sequenceNumber).toBe(1);
    expect(chunk3.sequenceNumber).toBe(2);
  });

  it('should cleanup resources', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
    });

    recorder.start();
    recorder.cleanup();

    expect(recorder.getState()).toBe(RecordingState.IDLE);
    mockStream.getTracks().forEach(track => {
      expect(track.stop).toHaveBeenCalled();
    });
  });

  it('should handle permission denied error', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onError,
    });

    // Simulate permission denied by triggering error
    const mockMediaRecorder = (recorder as any).mediaRecorder;
    
    recorder.start();
    
    if (mockMediaRecorder && mockMediaRecorder.onerror) {
      const error = new Error('Permission denied');
      mockMediaRecorder.onerror(error);
    }

    expect(onError).toHaveBeenCalled();
  });

  it('should not start recording twice', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
      onStateChange,
    });

    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    recorder.start();
    recorder.start();

    expect(consoleSpy).toHaveBeenCalledWith('[AudioRecorder] Already recording');
    
    consoleSpy.mockRestore();
  });

  it('should get metadata', () => {
    const recorder = new AudioRecorder(mockStream, {
      sourceType: AudioSourceType.MICROPHONE,
    });

    recorder.start();
    vi.advanceTimersByTime(5000);
    recorder.stop();

    const metadata = recorder.getMetadata();
    
    expect(metadata.startTime).toBeGreaterThan(0);
    expect(metadata.endTime).toBeGreaterThan(0);
    expect(metadata.totalDuration).toBeGreaterThan(0);
    expect(metadata.chunkCount).toBeGreaterThanOrEqual(0);
  });
});

