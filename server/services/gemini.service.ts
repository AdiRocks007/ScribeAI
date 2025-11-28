/**
 * Gemini Service
 * Integration with Google Gemini API for audio transcription
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private requestCount = 0;
  private lastRequestTime = 0;
  private readonly RATE_LIMIT_DELAY = 1000; // 1 second between requests
  private readonly MAX_RETRIES = 3;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required');
    }

    this.genAI = new GoogleGenerativeAI(apiKey);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    console.log('[GeminiService] Initialized successfully');
  }

  /**
   * Transcribe audio chunk
   */
  async transcribeAudio(audioBuffer: Buffer, options?: {
    mimeType?: string;
    includeSpeakerLabels?: boolean;
  }): Promise<{ text: string; confidence: number }> {
    await this.enforceRateLimit();

    const mimeType = options?.mimeType || 'audio/webm';
    const prompt = options?.includeSpeakerLabels
      ? 'Transcribe this audio accurately. Only add speaker labels (like "Speaker 1:", "Speaker 2:") if you detect multiple distinct speakers. If there is only one speaker, transcribe the text directly without any speaker labels.'
      : 'Transcribe this audio accurately.';

    try {
      console.log(`[GeminiService] Transcribing audio chunk (${audioBuffer.length} bytes)`);

      const response = await this.retryWithBackoff(async () => {
        return await this.model.generateContent([
          prompt,
          {
            inlineData: {
              data: audioBuffer.toString('base64'),
              mimeType,
            },
          },
        ]);
      });

      let text = response.response.text().trim();
      
      // Clean up transcription: Remove unnecessary "Speaker 1:" prefix if it's the only speaker
      // This handles cases where Gemini adds speaker labels even for single speakers
      if (text.startsWith('Speaker 1:') || text.startsWith('Speaker 1 :')) {
        // Check if there are other speakers in the text
        const hasMultipleSpeakers = /Speaker [2-9]|Speaker \d{2,}/i.test(text);
        if (!hasMultipleSpeakers) {
          // Only one speaker, remove the prefix
          text = text.replace(/^Speaker 1:\s*/i, '').replace(/^Speaker 1\s*:\s*/i, '').trim();
        }
      }

      const confidence = this.estimateConfidence(text);

      if (text.length > 0) {
        console.log(`[GeminiService] Transcription complete (${text.length} chars): "${text.substring(0, 100)}${text.length > 100 ? '...' : ''}"`);
      } else {
        console.log(`[GeminiService] Empty transcription - no speech detected in ${audioBuffer.length} bytes`);
      }

      return { text, confidence };
    } catch (error) {
      console.error('[GeminiService] Transcription error:', error);
      throw new Error(`Transcription failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate summary from full transcript
   */
  async generateSummary(fullTranscript: string): Promise<{
    summaryText: string;
    keyPoints: string[];
    actionItems: string[];
    sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  }> {
    await this.enforceRateLimit();

    try {
      console.log(`[GeminiService] Generating summary for transcript (${fullTranscript.length} chars)`);

      const prompt = `
Analyze the following transcript and provide:
1. A concise summary (2-3 sentences)
2. Key points (3-5 bullet points)
3. Action items (if any)
4. Overall sentiment (POSITIVE, NEUTRAL, or NEGATIVE)

Format your response as JSON:
{
  "summary": "...",
  "keyPoints": ["...", "..."],
  "actionItems": ["...", "..."],
  "sentiment": "NEUTRAL"
}

Transcript:
${fullTranscript}
      `;

      const response = await this.retryWithBackoff(async () => {
        return await this.model.generateContent(prompt);
      });

      const text = response.response.text();
      
      // Extract JSON from response (handle markdown code blocks)
      let parsed;
      try {
        const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/\{[\s\S]*\}/);
        const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : text;
        parsed = JSON.parse(jsonStr);
      } catch (parseError) {
        // If JSON parsing fails, treat the entire text as the summary
        console.log('[GeminiService] Response is not JSON, using text as summary');
        parsed = {
          summary: text,
          keyPoints: [],
          actionItems: [],
          sentiment: 'NEUTRAL'
        };
      }

      console.log('[GeminiService] Summary generated successfully');

      return {
        summaryText: parsed.summary || '',
        keyPoints: parsed.keyPoints || [],
        actionItems: parsed.actionItems || [],
        sentiment: parsed.sentiment || 'NEUTRAL',
      };
    } catch (error) {
      console.error('[GeminiService] Summary generation error:', error);
      
      // Return fallback summary
      return {
        summaryText: 'Summary generation failed.',
        keyPoints: [],
        actionItems: [],
        sentiment: 'NEUTRAL',
      };
    }
  }

  /**
   * Enforce rate limiting
   */
  private async enforceRateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.RATE_LIMIT_DELAY) {
      const waitTime = this.RATE_LIMIT_DELAY - timeSinceLastRequest;
      console.log(`[GeminiService] Rate limit: waiting ${waitTime}ms`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  /**
   * Retry with exponential backoff
   */
  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    retries = this.MAX_RETRIES
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        
        if (i < retries - 1) {
          const delay = Math.pow(2, i) * 1000; // Exponential backoff
          console.log(`[GeminiService] Retry ${i + 1}/${retries} after ${delay}ms`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Max retries exceeded');
  }

  /**
   * Estimate confidence based on text characteristics
   * (Placeholder - Gemini API doesn't return confidence scores for audio)
   */
  private estimateConfidence(text: string): number {
    // Simple heuristic: longer, well-formed text = higher confidence
    if (!text || text.trim().length === 0) return 0;
    
    const hasProperCapitalization = /^[A-Z]/.test(text.trim());
    const hasPunctuation = /[.!?]$/.test(text.trim());
    const wordCount = text.trim().split(/\s+/).length;
    
    let confidence = 0.7; // Base confidence
    
    if (hasProperCapitalization) confidence += 0.1;
    if (hasPunctuation) confidence += 0.1;
    if (wordCount > 5) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }

  /**
   * Get service statistics
   */
  getStats() {
    return {
      requestCount: this.requestCount,
      lastRequestTime: this.lastRequestTime,
    };
  }
}

// Singleton instance
let geminiServiceInstance: GeminiService | null = null;

export function getGeminiService(): GeminiService {
  if (!geminiServiceInstance) {
    geminiServiceInstance = new GeminiService();
  }
  return geminiServiceInstance;
}

