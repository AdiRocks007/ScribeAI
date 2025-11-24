/**
 * AudioChunker Utility
 * Converts and validates audio chunks for API transmission
 */

import { AudioChunk } from '@/types/audio.types';

export class AudioChunker {
  // Maximum chunk size for Gemini API (10MB)
  private static readonly MAX_CHUNK_SIZE = 10 * 1024 * 1024;

  /**
   * Convert Blob to ArrayBuffer
   */
  public static async blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = () => {
        if (reader.result instanceof ArrayBuffer) {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to convert blob to ArrayBuffer'));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('FileReader error'));
      };
      
      reader.readAsArrayBuffer(blob);
    });
  }

  /**
   * Convert Blob to Base64 string
   */
  public static async blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          // Remove data URL prefix
          const base64 = reader.result.split(',')[1];
          resolve(base64);
        } else {
          reject(new Error('Failed to convert blob to base64'));
        }
      };
      
      reader.onerror = () => {
        reject(new Error('FileReader error'));
      };
      
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Validate chunk size
   */
  public static validateChunkSize(chunk: AudioChunk): boolean {
    const size = chunk.data.byteLength;
    
    if (size > this.MAX_CHUNK_SIZE) {
      console.warn(`[AudioChunker] Chunk ${chunk.sequenceNumber} exceeds max size: ${(size / 1024 / 1024).toFixed(2)} MB`);
      return false;
    }
    
    if (size === 0) {
      console.warn(`[AudioChunker] Chunk ${chunk.sequenceNumber} is empty`);
      return false;
    }
    
    return true;
  }

  /**
   * Get chunk size in bytes
   */
  public static getChunkSize(chunk: AudioChunk): number {
    return chunk.data.byteLength;
  }

  /**
   * Get chunk size in human-readable format
   */
  public static getReadableSize(chunk: AudioChunk): string {
    const bytes = chunk.data.byteLength;
    
    if (bytes < 1024) {
      return `${bytes} B`;
    } else if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(2)} KB`;
    } else {
      return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    }
  }

  /**
   * Prepare chunk for Gemini API
   * Converts to format expected by the API
   */
  public static async prepareForAPI(chunk: AudioChunk): Promise<{
    data: ArrayBuffer;
    metadata: {
      sequenceNumber: number;
      timestamp: number;
      duration: number;
      size: number;
      mimeType: string;
    };
  }> {
    // chunk.data is already an ArrayBuffer
    return {
      data: chunk.data,
      metadata: {
        sequenceNumber: chunk.sequenceNumber,
        timestamp: chunk.timestamp,
        duration: chunk.duration,
        size: chunk.data.byteLength,
        mimeType: 'audio/webm;codecs=opus', // Default mimeType since ArrayBuffer doesn't have type
      },
    };
  }

  /**
   * Convert PCM audio to WebM if needed
   * (Placeholder for future implementation)
   */
  public static async convertToPCM(blob: Blob): Promise<Blob> {
    // For now, return as-is since we're using WebM/Opus
    // This can be implemented if PCM format is specifically required
    console.log('[AudioChunker] PCM conversion not implemented, returning original');
    return blob;
  }

  /**
   * Merge multiple chunks into single blob
   */
  public static mergeChunks(chunks: AudioChunk[]): Blob {
    const arrayBuffers = chunks.map(chunk => chunk.data);
    const mimeType = 'audio/webm;codecs=opus';
    
    return new Blob(arrayBuffers, { type: mimeType });
  }

  /**
   * Calculate total size of chunks
   */
  public static getTotalSize(chunks: AudioChunk[]): number {
    return chunks.reduce((total, chunk) => total + chunk.data.byteLength, 0);
  }

  /**
   * Get duration from chunks
   */
  public static getTotalDuration(chunks: AudioChunk[]): number {
    if (chunks.length === 0) return 0;
    
    const lastChunk = chunks[chunks.length - 1];
    return lastChunk.duration;
  }

  /**
   * Validate chunk sequence integrity
   */
  public static validateSequence(chunks: AudioChunk[]): boolean {
    for (let i = 0; i < chunks.length; i++) {
      if (chunks[i].sequenceNumber !== i) {
        console.error(`[AudioChunker] Sequence mismatch at index ${i}: expected ${i}, got ${chunks[i].sequenceNumber}`);
        return false;
      }
    }
    return true;
  }

  /**
   * Detect missing chunks in sequence
   */
  public static findMissingChunks(chunks: AudioChunk[]): number[] {
    if (chunks.length === 0) return [];
    
    const missing: number[] = [];
    const maxSequence = Math.max(...chunks.map(c => c.sequenceNumber));
    
    for (let i = 0; i <= maxSequence; i++) {
      if (!chunks.find(c => c.sequenceNumber === i)) {
        missing.push(i);
      }
    }
    
    return missing;
  }

  /**
   * Create download link for audio
   */
  public static createDownloadUrl(chunks: AudioChunk[]): string {
    const blob = this.mergeChunks(chunks);
    return URL.createObjectURL(blob);
  }

  /**
   * Cleanup download URL
   */
  public static revokeDownloadUrl(url: string): void {
    URL.revokeObjectURL(url);
  }
}

