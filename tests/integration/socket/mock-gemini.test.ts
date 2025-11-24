/**
 * Mock Gemini API Tests
 * Tests transcription and summary generation with mocked Gemini responses
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GeminiService } from '@/server/services/gemini.service';

// Mock the Google Generative AI module
vi.mock('@google/generative-ai', () => {
  return {
    GoogleGenerativeAI: vi.fn().mockImplementation(() => {
      return {
        getGenerativeModel: vi.fn().mockReturnValue({
          generateContent: vi.fn().mockResolvedValue({
            response: {
              text: vi.fn().mockReturnValue('This is a mock transcription of the audio.'),
            },
          }),
        }),
      };
    }),
  };
});

describe('Gemini Service with Mocked API', () => {
  let geminiService: GeminiService;

  beforeEach(() => {
    // Set mock API key
    process.env.GEMINI_API_KEY = 'mock-api-key';
    geminiService = new GeminiService();
  });

  describe('Audio Transcription', () => {
    it('should transcribe audio buffer', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');
      
      const result = await geminiService.transcribeAudio(mockAudioBuffer);

      expect(result.text).toBeDefined();
      expect(result.text).toBe('This is a mock transcription of the audio.');
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    });

    it('should handle speaker labels option', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');
      
      const result = await geminiService.transcribeAudio(mockAudioBuffer, {
        includeSpeakerLabels: true,
      });

      expect(result.text).toBeDefined();
    });

    it('should handle different MIME types', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');
      
      const result = await geminiService.transcribeAudio(mockAudioBuffer, {
        mimeType: 'audio/wav',
      });

      expect(result.text).toBeDefined();
    });
  });

  describe('Summary Generation', () => {
    it('should generate summary from transcript', async () => {
      const mockTranscript = `
        This is a test meeting transcript.
        We discussed project timelines and deliverables.
        Action items: Complete documentation by Friday.
      `;

      // Mock summary response
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const mockModel = (GoogleGenerativeAI as any).mock.results[0].value.getGenerativeModel();
      mockModel.generateContent.mockResolvedValueOnce({
        response: {
          text: () => JSON.stringify({
            summary: 'Discussion about project timelines and deliverables.',
            keyPoints: ['Project timelines', 'Deliverables', 'Documentation'],
            actionItems: ['Complete documentation by Friday'],
            sentiment: 'NEUTRAL',
          }),
        },
      });

      const result = await geminiService.generateSummary(mockTranscript);

      expect(result.summaryText).toBeDefined();
      expect(result.keyPoints).toBeInstanceOf(Array);
      expect(result.actionItems).toBeInstanceOf(Array);
      expect(result.sentiment).toMatch(/POSITIVE|NEUTRAL|NEGATIVE/);
    });

    it('should handle markdown code blocks in response', async () => {
      const mockTranscript = 'Test transcript';

      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const mockModel = (GoogleGenerativeAI as any).mock.results[0].value.getGenerativeModel();
      mockModel.generateContent.mockResolvedValueOnce({
        response: {
          text: () => `\`\`\`json
{
  "summary": "Test summary",
  "keyPoints": ["Point 1"],
  "actionItems": [],
  "sentiment": "NEUTRAL"
}
\`\`\``,
        },
      });

      const result = await geminiService.generateSummary(mockTranscript);

      expect(result.summaryText).toBe('Test summary');
      expect(result.sentiment).toBe('NEUTRAL');
    });

    it('should return fallback on error', async () => {
      const mockTranscript = 'Test transcript';

      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const mockModel = (GoogleGenerativeAI as any).mock.results[0].value.getGenerativeModel();
      mockModel.generateContent.mockRejectedValueOnce(new Error('API Error'));

      const result = await geminiService.generateSummary(mockTranscript);

      expect(result.summaryText).toContain('failed');
      expect(result.sentiment).toBe('NEUTRAL');
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limit delay', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');
      
      const start = Date.now();
      
      // Make two consecutive requests
      await geminiService.transcribeAudio(mockAudioBuffer);
      await geminiService.transcribeAudio(mockAudioBuffer);
      
      const elapsed = Date.now() - start;
      
      // Should have at least 1 second delay between requests
      expect(elapsed).toBeGreaterThanOrEqual(1000);
    });
  });

  describe('Error Handling', () => {
    it('should retry on transient errors', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');

      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const mockModel = (GoogleGenerativeAI as any).mock.results[0].value.getGenerativeModel();
      
      // Fail twice, then succeed
      mockModel.generateContent
        .mockRejectedValueOnce(new Error('Transient error'))
        .mockRejectedValueOnce(new Error('Transient error'))
        .mockResolvedValueOnce({
          response: {
            text: () => 'Success after retries',
          },
        });

      const result = await geminiService.transcribeAudio(mockAudioBuffer);

      expect(result.text).toBe('Success after retries');
    });

    it('should throw after max retries', async () => {
      const mockAudioBuffer = Buffer.from('mock audio data');

      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const mockModel = (GoogleGenerativeAI as any).mock.results[0].value.getGenerativeModel();
      
      // Always fail
      mockModel.generateContent.mockRejectedValue(new Error('Persistent error'));

      await expect(geminiService.transcribeAudio(mockAudioBuffer)).rejects.toThrow();
    });
  });
});

