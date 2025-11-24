#!/usr/bin/env node

/**
 * Wait for server to be ready
 */

const BASE_URL = 'http://localhost:3000';
const MAX_ATTEMPTS = 30;
const DELAY_MS = 2000;

async function checkServer() {
  try {
    const response = await fetch(BASE_URL, { 
      signal: AbortSignal.timeout(2000) 
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForServer() {
  console.log('⏳ Waiting for server to be ready...\n');
  
  for (let i = 1; i <= MAX_ATTEMPTS; i++) {
    process.stdout.write(`Attempt ${i}/${MAX_ATTEMPTS}... `);
    
    const isReady = await checkServer();
    
    if (isReady) {
      console.log('✅ SERVER IS READY!\n');
      return true;
    }
    
    console.log('⏳ waiting...');
    await new Promise(resolve => setTimeout(resolve, DELAY_MS));
  }
  
  console.log('\n❌ Server did not start in time.');
  return false;
}

waitForServer().then(success => {
  process.exit(success ? 0 : 1);
});

