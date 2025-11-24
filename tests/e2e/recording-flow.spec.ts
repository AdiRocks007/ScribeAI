/**
 * Recording Flow E2E Tests
 * Full end-to-end tests for recording functionality
 */

import { test, expect } from '@playwright/test';

test.describe('Recording Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication
    await page.goto('/login');
    
    // Mock login (in real test, you'd actually log in)
    await page.evaluate(() => {
      localStorage.setItem('auth-token', 'mock-token');
    });
  });

  test('should complete full recording flow', async ({ page, context }) => {
    // Grant microphone permissions
    await context.grantPermissions(['microphone']);

    // Navigate to record page
    await page.goto('/record');
    
    // Wait for page to load
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Verify initial state
    await expect(page.locator('text=Ready')).toBeVisible();
    await expect(page.locator('text=Start Recording')).toBeVisible();

    // Select microphone source (should be default)
    await expect(page.locator('text=Microphone')).toBeVisible();

    // Mock Socket.io connection
    await page.evaluate(() => {
      // Mock socket connection
      (window as any).mockSocket = {
        connected: true,
        emit: () => {},
        on: () => {},
      };
    });

    // Start recording
    await page.click('text=Start Recording');
    
    // Wait for recording state
    await page.waitForSelector('text=Recording', { timeout: 5000 });
    await expect(page.locator('text=Recording')).toBeVisible();
    await expect(page.locator('text=Pause')).toBeVisible();
    await expect(page.locator('text=Stop')).toBeVisible();

    // Verify timer is running
    const timer = page.locator('text=/\\d{2}:\\d{2}:\\d{2}/');
    await expect(timer).toBeVisible();

    // Wait a bit to simulate recording
    await page.waitForTimeout(2000);

    // Pause recording
    await page.click('text=Pause');
    await page.waitForSelector('text=Paused', { timeout: 2000 });
    await expect(page.locator('text=Paused')).toBeVisible();
    await expect(page.locator('text=Resume')).toBeVisible();

    // Resume recording
    await page.click('text=Resume');
    await page.waitForSelector('text=Recording', { timeout: 2000 });
    await expect(page.locator('text=Recording')).toBeVisible();

    // Wait a bit more
    await page.waitForTimeout(2000);

    // Stop recording
    await page.click('text=Stop');
    
    // Wait for processing state
    await page.waitForSelector('text=Processing', { timeout: 5000 });
    await expect(page.locator('text=Generating summary')).toBeVisible();

    // Mock completion event
    await page.evaluate(() => {
      const event = new CustomEvent('session:completed', {
        detail: {
          sessionId: 'test-session',
          summary: {
            summaryText: 'Test summary',
            keyPoints: ['Key point 1', 'Key point 2'],
            actionItems: ['Action 1'],
            sentiment: 'POSITIVE',
          },
        },
      });
      window.dispatchEvent(event);
    });

    // Wait for summary modal
    await page.waitForSelector('text=Session Summary', { timeout: 10000 });
    await expect(page.locator('text=Session Summary')).toBeVisible();
    await expect(page.locator('text=Test summary')).toBeVisible();
    await expect(page.locator('text=Key point 1')).toBeVisible();
    await expect(page.locator('text=Action 1')).toBeVisible();
  });

  test('should handle tab share source selection', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Click Tab Share option
    await page.click('text=Tab Share');
    
    // Verify Tab Share is selected
    const tabShareButton = page.locator('text=Tab Share').locator('..');
    await expect(tabShareButton).toHaveClass(/border-blue-500/);
  });

  test('should display transcription segments in real-time', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Mock Socket.io transcription events
    await page.evaluate(() => {
      const mockTranscription = [
        {
          sessionId: 'test-session',
          text: 'Hello world',
          timestamp: Date.now(),
          isFinal: true,
        },
        {
          sessionId: 'test-session',
          text: 'This is a test',
          timestamp: Date.now() + 1000,
          isFinal: true,
        },
      ];

      // Simulate transcription updates
      setTimeout(() => {
        mockTranscription.forEach((segment, index) => {
          setTimeout(() => {
            const event = new CustomEvent('transcription:update', {
              detail: segment,
            });
            window.dispatchEvent(event);
          }, index * 500);
        });
      }, 1000);
    });

    // Start recording
    await page.click('text=Start Recording');
    await page.waitForSelector('text=Recording', { timeout: 5000 });

    // Wait for transcription segments
    await page.waitForSelector('text=Hello world', { timeout: 10000 });
    await expect(page.locator('text=Hello world')).toBeVisible();
    await expect(page.locator('text=This is a test')).toBeVisible();
  });

  test('should handle permission denied', async ({ page, context }) => {
    // Deny microphone permission
    await context.setPermissions([], ['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Try to start recording
    await page.click('text=Start Recording');

    // Should show permission error
    await page.waitForSelector('text=Permission Denied', { timeout: 5000 });
    await expect(page.locator('text=Permission Denied')).toBeVisible();
  });

  test('should handle socket disconnection', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Mock socket disconnection
    await page.evaluate(() => {
      const event = new CustomEvent('socket:disconnect', {
        detail: { reason: 'io server disconnect' },
      });
      window.dispatchEvent(event);
    });

    // Should show connection status
    await page.waitForSelector('text=Connecting to server', { timeout: 2000 });
    await expect(page.locator('text=Connecting to server')).toBeVisible();
  });

  test('should download transcript', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Mock completed session with transcript
    await page.evaluate(() => {
      const event = new CustomEvent('session:completed', {
        detail: {
          sessionId: 'test-session',
          summary: {
            summaryText: 'Test summary',
            keyPoints: [],
            actionItems: [],
            sentiment: 'NEUTRAL',
          },
        },
      });
      window.dispatchEvent(event);
    });

    // Wait for summary modal
    await page.waitForSelector('text=Session Summary', { timeout: 10000 });

    // Mock download
    const downloadPromise = page.waitForEvent('download');
    await page.click('text=Download');

    // Verify download was triggered
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('transcript');
  });

  test('should handle error states', async ({ page, context }) => {
    await context.grantPermissions(['microphone']);

    await page.goto('/record');
    await page.waitForSelector('text=Ready to record', { timeout: 5000 });

    // Mock error event
    await page.evaluate(() => {
      const event = new CustomEvent('transcription:error', {
        detail: {
          sessionId: 'test-session',
          error: 'Test error message',
          code: 'TRANSCRIPTION_FAILED',
          retryable: true,
        },
      });
      window.dispatchEvent(event);
    });

    // Should show error message
    await page.waitForSelector('text=Test error message', { timeout: 5000 });
    await expect(page.locator('text=Test error message')).toBeVisible();
  });
});

