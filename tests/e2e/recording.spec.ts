/**
 * Recording E2E Tests
 * End-to-end tests for the recording flow with Playwright
 */

import { test, expect, Page } from '@playwright/test';

test.describe('Audio Recording Flow', () => {
  let page: Page;

  test.beforeEach(async ({ context }) => {
    // Grant microphone permissions
    await context.grantPermissions(['microphone']);
    
    page = await context.newPage();
    await page.goto('/record');
  });

  test('should load recording page', async () => {
    await expect(page.locator('h1')).toContainText('Record');
  });

  test('should show audio source selector', async () => {
    await expect(page.locator('text=Audio Source')).toBeVisible();
    await expect(page.locator('text=Microphone')).toBeVisible();
    await expect(page.locator('text=Tab Share')).toBeVisible();
  });

  test('should select microphone source', async () => {
    const micButton = page.locator('button:has-text("Microphone")');
    await micButton.click();
    
    await expect(micButton).toHaveClass(/border-blue-500/);
  });

  test('should request microphone permission', async () => {
    // Mock getUserMedia
    await page.evaluate(() => {
      const mockStream = {
        getTracks: () => [{
          kind: 'audio',
          stop: () => {},
          onended: null,
        }],
        getAudioTracks: () => [{
          kind: 'audio',
          stop: () => {},
        }],
      };

      (navigator.mediaDevices as any).getUserMedia = async () => mockStream;
    });

    const grantButton = page.locator('button:has-text("Grant Permission")');
    if (await grantButton.isVisible()) {
      await grantButton.click();
    }
  });

  test('should start recording', async () => {
    // Mock MediaRecorder
    await page.evaluate(() => {
      class MockMediaRecorder {
        state = 'inactive';
        ondataavailable: any = null;
        onstart: any = null;
        onstop: any = null;

        start() {
          this.state = 'recording';
          if (this.onstart) this.onstart();
        }

        stop() {
          this.state = 'inactive';
          if (this.onstop) this.onstop();
        }

        pause() {
          this.state = 'paused';
        }

        resume() {
          this.state = 'recording';
        }

        requestData() {}

        static isTypeSupported() {
          return true;
        }
      }

      (window as any).MediaRecorder = MockMediaRecorder;
      
      const mockStream = {
        getTracks: () => [{
          kind: 'audio',
          stop: () => {},
          onended: null,
        }],
        getAudioTracks: () => [{
          kind: 'audio',
          stop: () => {},
        }],
      };

      (navigator.mediaDevices as any).getUserMedia = async () => mockStream;
    });

    const startButton = page.locator('button:has-text("Start Recording")');
    await startButton.click();

    // Check for recording indicator
    await expect(page.locator('text=Recording')).toBeVisible();
  });

  test('should display recording timer', async () => {
    // Setup mocks
    await page.evaluate(() => {
      class MockMediaRecorder {
        state = 'inactive';
        onstart: any = null;
        start() {
          this.state = 'recording';
          if (this.onstart) this.onstart();
        }
        stop() {}
        pause() {}
        resume() {}
        requestData() {}
        static isTypeSupported() { return true; }
      }
      (window as any).MediaRecorder = MockMediaRecorder;
      
      const mockStream = {
        getTracks: () => [{ kind: 'audio', stop: () => {}, onended: null }],
        getAudioTracks: () => [{ kind: 'audio', stop: () => {} }],
      };
      (navigator.mediaDevices as any).getUserMedia = async () => mockStream;
    });

    const startButton = page.locator('button:has-text("Start Recording")');
    await startButton.click();

    // Wait for timer to update
    await page.waitForTimeout(1000);

    // Timer should show time (00:00 or similar)
    const timerRegex = /\d{2}:\d{2}/;
    await expect(page.locator(`text=${timerRegex}`)).toBeVisible();
  });

  test('should pause and resume recording', async () => {
    // Setup mocks
    await page.evaluate(() => {
      class MockMediaRecorder {
        state = 'inactive';
        onstart: any = null;
        onpause: any = null;
        onresume: any = null;
        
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
        stop() {}
        requestData() {}
        static isTypeSupported() { return true; }
      }
      (window as any).MediaRecorder = MockMediaRecorder;
      
      const mockStream = {
        getTracks: () => [{ kind: 'audio', stop: () => {}, onended: null }],
        getAudioTracks: () => [{ kind: 'audio', stop: () => {} }],
      };
      (navigator.mediaDevices as any).getUserMedia = async () => mockStream;
    });

    // Start recording
    await page.locator('button:has-text("Start Recording")').click();
    await expect(page.locator('text=Recording')).toBeVisible();

    // Pause
    await page.locator('button:has-text("Pause")').click();
    await expect(page.locator('text=Paused')).toBeVisible();

    // Resume
    await page.locator('button:has-text("Resume")').click();
    await expect(page.locator('text=Recording')).toBeVisible();
  });

  test('should stop recording', async () => {
    // Setup mocks
    await page.evaluate(() => {
      class MockMediaRecorder {
        state = 'inactive';
        onstart: any = null;
        onstop: any = null;
        
        start() {
          this.state = 'recording';
          if (this.onstart) this.onstart();
        }
        stop() {
          this.state = 'inactive';
          if (this.onstop) this.onstop();
        }
        pause() {}
        resume() {}
        requestData() {}
        static isTypeSupported() { return true; }
      }
      (window as any).MediaRecorder = MockMediaRecorder;
      
      const mockStream = {
        getTracks: () => [{ kind: 'audio', stop: () => {}, onended: null }],
        getAudioTracks: () => [{ kind: 'audio', stop: () => {} }],
      };
      (navigator.mediaDevices as any).getUserMedia = async () => mockStream;
    });

    // Start recording
    await page.locator('button:has-text("Start Recording")').click();
    
    // Stop
    await page.locator('button:has-text("Stop")').click();
    await expect(page.locator('text=Recording stopped')).toBeVisible();
  });

  test('should handle permission denied gracefully', async () => {
    // Deny permission
    await page.context().clearPermissions();

    // Mock getUserMedia to reject
    await page.evaluate(() => {
      (navigator.mediaDevices as any).getUserMedia = async () => {
        throw new DOMException('Permission denied', 'NotAllowedError');
      };
    });

    const startButton = page.locator('button:has-text("Start Recording")');
    await startButton.click();

    // Should show error message
    await expect(page.locator('text=Permission Denied')).toBeVisible();
  });

  test('should show browser not supported message', async () => {
    // Remove MediaRecorder support
    await page.evaluate(() => {
      delete (window as any).MediaRecorder;
    });

    await page.reload();

    // Should show unsupported message
    await expect(page.locator('text=Browser Not Supported')).toBeVisible();
  });
});

