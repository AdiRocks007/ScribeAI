/**
 * Audio Processor Service
 * Handles audio chunk buffering, validation, and format conversion
 */

export interface AudioChunkMetadata {
  sequenceNumber: number;
  timestamp: number;
  duration: number;
  size: number;
}

export class AudioProcessorService {
  private buffers: Map<string, Buffer[]> = new Map();
  private metadata: Map<string, AudioChunkMetadata[]> = new Map();
  private readonly MAX_BUFFER_SIZE = 10 * 1024 * 1024; // 10MB max per session
  private readonly MIN_CHUNK_SIZE = 1024; // 1KB minimum
  private readonly MAX_CHUNK_SIZE = 5 * 1024 * 1024; // 5MB maximum

  /**
   * Add audio chunk to buffer for a session
   */
  addChunk(sessionId: string, chunk: Buffer, metadata: AudioChunkMetadata): void {
    // Validate chunk size
    if (chunk.length < this.MIN_CHUNK_SIZE) {
      throw new Error(`Chunk too small: ${chunk.length} bytes (min: ${this.MIN_CHUNK_SIZE})`);
    }

    if (chunk.length > this.MAX_CHUNK_SIZE) {
      throw new Error(`Chunk too large: ${chunk.length} bytes (max: ${this.MAX_CHUNK_SIZE})`);
    }

    // Initialize buffers for session if needed
    if (!this.buffers.has(sessionId)) {
      this.buffers.set(sessionId, []);
      this.metadata.set(sessionId, []);
    }

    const sessionBuffers = this.buffers.get(sessionId)!;
    const sessionMetadata = this.metadata.get(sessionId)!;

    // Check total buffer size
    const totalSize = sessionBuffers.reduce((sum, buf) => sum + buf.length, 0);
    if (totalSize + chunk.length > this.MAX_BUFFER_SIZE) {
      throw new Error(`Buffer size limit exceeded for session ${sessionId}`);
    }

    // Add chunk
    sessionBuffers.push(chunk);
    sessionMetadata.push(metadata);

    console.log(`[AudioProcessor] Added chunk ${metadata.sequenceNumber} to session ${sessionId} (${chunk.length} bytes)`);
  }

  /**
   * Get aggregated audio buffer for transcription
   * Combines multiple chunks into a single buffer
   */
  getAggregatedBuffer(sessionId: string, minChunks = 1, maxChunks?: number): Buffer | null {
    const sessionBuffers = this.buffers.get(sessionId);

    if (!sessionBuffers || sessionBuffers.length < minChunks) {
      return null;
    }

    // If maxChunks is specified, only take the last N chunks
    const buffersToProcess = maxChunks 
      ? sessionBuffers.slice(-maxChunks)
      : sessionBuffers;

    // Concatenate buffers
    const aggregated = Buffer.concat(buffersToProcess);
    console.log(`[AudioProcessor] Aggregated ${buffersToProcess.length} chunks for session ${sessionId} (${aggregated.length} bytes)`);

    return aggregated;
  }

  /**
   * Get and clear buffer (for processing)
   */
  getAndClearBuffer(sessionId: string): Buffer | null {
    const buffer = this.getAggregatedBuffer(sessionId, 1);
    
    if (buffer) {
      this.clearBuffer(sessionId);
    }

    return buffer;
  }

  /**
   * Remove last N chunks from buffer (for processed chunks)
   */
  removeLastChunks(sessionId: string, count: number): void {
    const sessionBuffers = this.buffers.get(sessionId);
    const sessionMetadata = this.metadata.get(sessionId);

    if (!sessionBuffers || !sessionMetadata) {
      return;
    }

    if (count >= sessionBuffers.length) {
      // Remove all if count is greater than or equal to buffer length
      this.clearBuffer(sessionId);
    } else {
      // Remove last N chunks
      sessionBuffers.splice(-count);
      sessionMetadata.splice(-count);
      console.log(`[AudioProcessor] Removed last ${count} chunks from session ${sessionId}, ${sessionBuffers.length} chunks remaining`);
    }
  }

  /**
   * Clear buffer for a session
   */
  clearBuffer(sessionId: string): void {
    this.buffers.delete(sessionId);
    this.metadata.delete(sessionId);
    console.log(`[AudioProcessor] Cleared buffer for session ${sessionId}`);
  }

  /**
   * Get buffer statistics
   */
  getBufferStats(sessionId: string): {
    chunkCount: number;
    totalSize: number;
    totalDuration: number;
    averageChunkSize: number;
  } | null {
    const sessionBuffers = this.buffers.get(sessionId);
    const sessionMetadata = this.metadata.get(sessionId);

    if (!sessionBuffers || !sessionMetadata) {
      return null;
    }

    const totalSize = sessionBuffers.reduce((sum, buf) => sum + buf.length, 0);
    const totalDuration = sessionMetadata.reduce((sum, meta) => sum + meta.duration, 0);

    return {
      chunkCount: sessionBuffers.length,
      totalSize,
      totalDuration,
      averageChunkSize: totalSize / sessionBuffers.length,
    };
  }

  /**
   * Validate audio format
   */
  validateFormat(buffer: Buffer, expectedMimeType = 'audio/webm'): boolean {
    // Check for WebM signature
    if (expectedMimeType === 'audio/webm') {
      const webmSignature = Buffer.from([0x1A, 0x45, 0xDF, 0xA3]);
      return buffer.slice(0, 4).equals(webmSignature);
    }

    // Check for WAV signature
    if (expectedMimeType === 'audio/wav') {
      const wavSignature = Buffer.from('RIFF', 'ascii');
      return buffer.slice(0, 4).equals(wavSignature);
    }

    // Check for MP3 signature
    if (expectedMimeType === 'audio/mp3' || expectedMimeType === 'audio/mpeg') {
      return buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0;
    }

    return true; // Unknown format, assume valid
  }

  /**
   * Get all active session IDs
   */
  getActiveSessions(): string[] {
    return Array.from(this.buffers.keys());
  }

  /**
   * Cleanup old sessions (garbage collection)
   */
  cleanup(maxAgeMs = 3600000): void { // 1 hour default
    const now = Date.now();
    let cleaned = 0;

    for (const [sessionId, metadata] of this.metadata.entries()) {
      if (metadata.length > 0) {
        const lastChunkTime = metadata[metadata.length - 1].timestamp;
        if (now - lastChunkTime > maxAgeMs) {
          this.clearBuffer(sessionId);
          cleaned++;
        }
      }
    }

    if (cleaned > 0) {
      console.log(`[AudioProcessor] Cleaned up ${cleaned} stale sessions`);
    }
  }
}

// Singleton instance
let audioProcessorInstance: AudioProcessorService | null = null;

export function getAudioProcessor(): AudioProcessorService {
  if (!audioProcessorInstance) {
    audioProcessorInstance = new AudioProcessorService();
    
    // Start periodic cleanup
    setInterval(() => {
      audioProcessorInstance?.cleanup();
    }, 600000); // Every 10 minutes
  }
  
  return audioProcessorInstance;
}

