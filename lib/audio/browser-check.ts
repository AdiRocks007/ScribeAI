/**
 * Browser Compatibility Checker
 * Utility to check browser support for audio recording features
 */

import { BrowserSupport } from '@/types/audio.types';

export class BrowserCheck {
  /**
   * Check all browser capabilities
   */
  public static checkSupport(): BrowserSupport {
    return {
      mediaRecorder: this.hasMediaRecorder(),
      getUserMedia: this.hasGetUserMedia(),
      getDisplayMedia: this.hasGetDisplayMedia(),
      webm: this.supportsWebM(),
      opus: this.supportsOpus(),
      audioContext: this.hasAudioContext(),
    };
  }

  /**
   * Check if MediaRecorder is supported
   */
  private static hasMediaRecorder(): boolean {
    return typeof MediaRecorder !== 'undefined';
  }

  /**
   * Check if getUserMedia is supported
   */
  private static hasGetUserMedia(): boolean {
    return !!(
      navigator.mediaDevices && 
      navigator.mediaDevices.getUserMedia
    );
  }

  /**
   * Check if getDisplayMedia is supported
   */
  private static hasGetDisplayMedia(): boolean {
    return !!(
      navigator.mediaDevices && 
      navigator.mediaDevices.getDisplayMedia
    );
  }

  /**
   * Check if WebM format is supported
   */
  private static supportsWebM(): boolean {
    if (!this.hasMediaRecorder()) return false;
    return MediaRecorder.isTypeSupported('audio/webm');
  }

  /**
   * Check if Opus codec is supported
   */
  private static supportsOpus(): boolean {
    if (!this.hasMediaRecorder()) return false;
    return MediaRecorder.isTypeSupported('audio/webm;codecs=opus');
  }

  /**
   * Check if AudioContext is supported
   */
  private static hasAudioContext(): boolean {
    return typeof AudioContext !== 'undefined' || 
           typeof (window as any).webkitAudioContext !== 'undefined';
  }

  /**
   * Get human-readable browser support report
   */
  public static getReport(): string {
    const support = this.checkSupport();
    
    return `Browser Audio Support:
- MediaRecorder: ${support.mediaRecorder ? '✅' : '❌'}
- getUserMedia: ${support.getUserMedia ? '✅' : '❌'}
- getDisplayMedia: ${support.getDisplayMedia ? '✅' : '❌'}
- WebM Format: ${support.webm ? '✅' : '❌'}
- Opus Codec: ${support.opus ? '✅' : '❌'}
- AudioContext: ${support.audioContext ? '✅' : '❌'}`;
  }

  /**
   * Check if browser is fully supported
   */
  public static isFullySupported(): boolean {
    const support = this.checkSupport();
    
    return (
      support.mediaRecorder &&
      support.getUserMedia &&
      support.webm &&
      support.audioContext
    );
  }

  /**
   * Get unsupported features
   */
  public static getUnsupportedFeatures(): string[] {
    const support = this.checkSupport();
    const unsupported: string[] = [];

    if (!support.mediaRecorder) unsupported.push('MediaRecorder API');
    if (!support.getUserMedia) unsupported.push('getUserMedia API');
    if (!support.getDisplayMedia) unsupported.push('getDisplayMedia API');
    if (!support.webm) unsupported.push('WebM audio format');
    if (!support.opus) unsupported.push('Opus audio codec');
    if (!support.audioContext) unsupported.push('AudioContext API');

    return unsupported;
  }
}

