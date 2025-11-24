#!/usr/bin/env node

/**
 * Wait for server restart and automatically run all tests
 */

const { spawn } = require('child_process');

const BASE_URL = 'http://localhost:3000';
const MAX_WAIT_TIME = 60000; // 60 seconds
const CHECK_INTERVAL = 2000; // 2 seconds

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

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
  log('\n⏳ Waiting for server to restart...', 'cyan');
  log('(Start server in Terminal 4 with: npm run dev)\n', 'yellow');
  
  const startTime = Date.now();
  let attempts = 0;
  
  while (Date.now() - startTime < MAX_WAIT_TIME) {
    attempts++;
    process.stdout.write(`Checking... (attempt ${attempts})\r`);
    
    const isReady = await checkServer();
    
    if (isReady) {
      log('\n✅ SERVER IS READY!\n', 'green');
      return true;
    }
    
    await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
  }
  
  log('\n❌ Timeout: Server did not start within 60 seconds.', 'red');
  log('Please start the server manually with: npm run dev', 'yellow');
  return false;
}

function runCommand(command, args = []) {
  return new Promise((resolve, reject) => {
    log(`\n▶️  Running: ${command} ${args.join(' ')}\n`, 'cyan');
    
    const proc = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
    });
    
    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with code ${code}`));
      }
    });
    
    proc.on('error', reject);
  });
}

async function runTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('Running Comprehensive Test Suite', 'cyan');
  log('='.repeat(60) + '\n', 'cyan');
  
  try {
    // Test 1: Simple signup test
    log('📋 TEST 1: Simple Signup Test', 'yellow');
    await runCommand('npm', ['run', 'test:signup-simple']);
    log('✅ Simple signup test passed!\n', 'green');
    
    // Test 2: Full signup test suite
    log('📋 TEST 2: Comprehensive Signup Tests', 'yellow');
    await runCommand('npm', ['run', 'test:signup']);
    log('✅ Full test suite passed!\n', 'green');
    
    log('\n' + '='.repeat(60), 'green');
    log('🎉 ALL TESTS PASSED!', 'green');
    log('='.repeat(60) + '\n', 'green');
    log('✅ Signup is working correctly!', 'green');
    log('✅ Database connection is working!', 'green');
    log('✅ Auth API is responding correctly!\n', 'green');
    
    return true;
  } catch (error) {
    log('\n❌ Tests failed: ' + error.message, 'red');
    return false;
  }
}

async function main() {
  const serverReady = await waitForServer();
  
  if (!serverReady) {
    process.exit(1);
  }
  
  // Give server a moment to fully initialize
  log('Waiting 3 seconds for full initialization...\n', 'cyan');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  const testsPassed = await runTests();
  
  process.exit(testsPassed ? 0 : 1);
}

main().catch(err => {
  log(`Fatal error: ${err.message}`, 'red');
  console.error(err);
  process.exit(1);
});

