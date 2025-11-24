#!/usr/bin/env node

/**
 * Comprehensive connection and functionality test script
 * Tests database, API endpoints, and auth functionality
 */

// Load environment variables from .env.local or .env
require('dotenv').config({ path: '.env.local' });
require('dotenv').config({ path: '.env' });

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const BASE_URL = process.env.NEXT_PUBLIC_BETTER_AUTH_URL || process.env.BETTER_AUTH_URL || 'http://localhost:3000';
const AUTH_API_BASE = `${BASE_URL}/api/auth`;

console.log('Using BASE_URL:', BASE_URL);

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(`✅ ${message}`, 'green');
}

function logError(message) {
  log(`❌ ${message}`, 'red');
}

function logWarning(message) {
  log(`⚠️  ${message}`, 'yellow');
}

function logInfo(message) {
  log(`ℹ️  ${message}`, 'cyan');
}

async function testDatabaseConnection() {
  logInfo('\n=== Testing Database Connection ===');
  try {
    await prisma.$connect();
    logSuccess('Database connection established');

    const result = await prisma.$queryRaw`SELECT 1 as test`;
    logSuccess('Database query executed successfully');

    const userCount = await prisma.user.count();
    logInfo(`Current user count: ${userCount}`);

    return true;
  } catch (error) {
    logError(`Database connection failed: ${error.message}`);
    console.error(error);
    return false;
  }
}

async function testNetworkConnectivity() {
  logInfo('\n=== Testing Network Connectivity ===');
  try {
    const response = await fetch(BASE_URL, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    logSuccess(`Server is reachable at ${BASE_URL} (Status: ${response.status})`);
    return true;
  } catch (error) {
    logError(`Cannot reach server at ${BASE_URL}: ${error.message}`);
    logWarning('Make sure the Next.js dev server is running: npm run dev');
    return false;
  }
}

async function testAuthAPIEndpoint() {
  logInfo('\n=== Testing Auth API Endpoint ===');
  try {
    const response = await fetch(`${AUTH_API_BASE}/session`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    const status = response.status;
    if ([200, 401, 404].includes(status)) {
      logSuccess(`Auth API endpoint is accessible (Status: ${status})`);
      return true;
    } else {
      logWarning(`Auth API returned unexpected status: ${status}`);
      return false;
    }
  } catch (error) {
    logError(`Auth API endpoint test failed: ${error.message}`);
    logWarning('Check if the API route is properly configured at /api/auth/[...auth]/route.ts');
    return false;
  }
}

async function testSignupEndpoint() {
  logInfo('\n=== Testing Signup Endpoint ===');
  const testEmail = `test-${Date.now()}@example.com`;
  const testPassword = 'TestPassword123!';
  const testName = 'Test User';

  try {
    const response = await fetch(`${AUTH_API_BASE}/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword,
        name: testName,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await response.json();
    const status = response.status;

    console.log('\nResponse Details:');
    console.log(`Status: ${status}`);
    console.log(`Headers:`, Object.fromEntries(response.headers.entries()));
    console.log(`Body:`, JSON.stringify(data, null, 2));

    if (status === 200 || status === 201) {
      logSuccess('Signup endpoint is working correctly');
      
      // Clean up test user
      try {
        await prisma.user.delete({
          where: { email: testEmail },
        });
        logInfo('Test user cleaned up');
      } catch (e) {
        logWarning('Could not clean up test user (may not exist)');
      }
      
      return true;
    } else if (status === 400 || status === 409) {
      logWarning(`Signup endpoint returned ${status}: ${JSON.stringify(data)}`);
      return false;
    } else {
      logError(`Unexpected status code: ${status}`);
      return false;
    }
  } catch (error) {
    logError(`Signup endpoint test failed: ${error.message}`);
    console.error('Full error:', error);
    return false;
  }
}

async function testEnvironmentVariables() {
  logInfo('\n=== Testing Environment Variables ===');
  const required = {
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    NEXT_PUBLIC_BETTER_AUTH_URL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
  };

  let allPresent = true;
  for (const [key, value] of Object.entries(required)) {
    if (value) {
      if (key === 'BETTER_AUTH_SECRET' && value.length < 32) {
        logWarning(`${key} is present but too short (minimum 32 characters)`);
        allPresent = false;
      } else {
        logSuccess(`${key} is set`);
      }
    } else {
      logError(`${key} is missing`);
      allPresent = false;
    }
  }

  return allPresent;
}

async function runAllTests() {
  log('\n' + '='.repeat(60), 'blue');
  log('Scribe AI - Connection & Functionality Test Suite', 'blue');
  log('='.repeat(60) + '\n', 'blue');

  const results = {
    environment: await testEnvironmentVariables(),
    database: await testDatabaseConnection(),
    network: await testNetworkConnectivity(),
    authAPI: await testAuthAPIEndpoint(),
    signup: false,
  };

  // Only test signup if other tests pass
  if (results.database && results.network && results.authAPI) {
    results.signup = await testSignupEndpoint();
  } else {
    logWarning('Skipping signup test due to previous failures');
  }

  // Summary
  log('\n' + '='.repeat(60), 'blue');
  log('Test Summary', 'blue');
  log('='.repeat(60), 'blue');
  
  Object.entries(results).forEach(([test, passed]) => {
    if (passed) {
      logSuccess(`${test}: PASSED`);
    } else {
      logError(`${test}: FAILED`);
    }
  });

  const allPassed = Object.values(results).every(r => r);
  
  log('\n' + '='.repeat(60), 'blue');
  if (allPassed) {
    logSuccess('All tests passed! ✅');
    process.exit(0);
  } else {
    logError('Some tests failed. Please review the errors above. ❌');
    process.exit(1);
  }
}

// Run tests
runAllTests()
  .catch((error) => {
    logError(`Fatal error: ${error.message}`);
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

