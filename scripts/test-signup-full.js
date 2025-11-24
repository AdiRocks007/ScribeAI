#!/usr/bin/env node

/**
 * Comprehensive signup test - tests every step
 */

require('dotenv').config({ path: '.env' });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const BASE_URL = 'http://localhost:3000';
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

async function test1_ServerReachable() {
  log('\n=== TEST 1: Server Reachable ===', 'cyan');
  try {
    const response = await fetch(`${BASE_URL}`, { signal: AbortSignal.timeout(3000) });
    log(`✅ Server responds: ${response.status}`, 'green');
    return true;
  } catch (error) {
    log(`❌ Server not reachable: ${error.message}`, 'red');
    return false;
  }
}

async function test2_SignupPageLoads() {
  log('\n=== TEST 2: Signup Page Loads ===', 'cyan');
  try {
    const response = await fetch(`${BASE_URL}/signup`, { signal: AbortSignal.timeout(3000) });
    log(`✅ Signup page: ${response.status}`, 'green');
    return true;
  } catch (error) {
    log(`❌ Signup page error: ${error.message}`, 'red');
    return false;
  }
}

async function test3_AuthSessionEndpoint() {
  log('\n=== TEST 3: Auth Session Endpoint ===', 'cyan');
  try {
    const response = await fetch(`${BASE_URL}/api/auth/session`, {
      signal: AbortSignal.timeout(3000),
    });
    log(`Status: ${response.status}`, 'cyan');
    
    if (response.status === 404) {
      log('❌ Auth API returns 404 - route not working', 'red');
      return false;
    }
    
    if (response.status === 200 || response.status === 401) {
      log('✅ Auth API responding correctly', 'green');
      return true;
    }
    
    log(`⚠️  Unexpected status: ${response.status}`, 'yellow');
    return false;
  } catch (error) {
    log(`❌ Auth session error: ${error.message}`, 'red');
    return false;
  }
}

async function test4_SignupEndpointExists() {
  log('\n=== TEST 4: Signup Endpoint Exists ===', 'cyan');
  try {
    // Try with empty body to see if endpoint responds
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(5000),
    });
    
    log(`Status: ${response.status}`, 'cyan');
    const text = await response.text();
    log(`Response: ${text.substring(0, 200)}`, 'cyan');
    
    if (response.status === 404) {
      log('❌ Signup endpoint returns 404', 'red');
      return false;
    }
    
    log('✅ Signup endpoint exists and responds', 'green');
    return true;
  } catch (error) {
    log(`❌ Signup endpoint error: ${error.message}`, 'red');
    if (error.message.includes('Failed to fetch')) {
      log('   This is the same error the browser sees!', 'red');
    }
    return false;
  }
}

async function test5_SignupWithValidData() {
  log('\n=== TEST 5: Signup With Valid Data ===', 'cyan');
  const testEmail = `test-${Date.now()}@example.com`;
  
  try {
    const payload = {
      email: testEmail,
      password: 'TestPassword123!',
      name: 'Test User',
    };
    
    log(`Sending: ${JSON.stringify(payload, null, 2)}`, 'cyan');
    
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    
    log(`Status: ${response.status}`, 'cyan');
    
    const contentType = response.headers.get('content-type');
    log(`Content-Type: ${contentType}`, 'cyan');
    
    let data;
    try {
      data = await response.json();
      log(`Response: ${JSON.stringify(data, null, 2)}`, 'cyan');
    } catch (e) {
      const text = await response.text();
      log(`Response (text): ${text}`, 'cyan');
    }
    
    if (response.status === 200 || response.status === 201) {
      log('✅ Signup successful!', 'green');
      
      // Check database
      const user = await prisma.user.findUnique({ where: { email: testEmail } });
      if (user) {
        log(`✅ User created in database: ${user.email}`, 'green');
        // Cleanup
        await prisma.user.delete({ where: { email: testEmail } });
        log('   Cleaned up test user', 'cyan');
      }
      return true;
    }
    
    log(`⚠️  Signup returned ${response.status}`, 'yellow');
    return false;
  } catch (error) {
    log(`❌ Signup test failed: ${error.message}`, 'red');
    log(`   Error type: ${error.constructor.name}`, 'red');
    if (error.cause) {
      log(`   Cause: ${error.cause}`, 'red');
    }
    return false;
  }
}

async function test6_BrowserClientSimulation() {
  log('\n=== TEST 6: Simulate Browser Client ===', 'cyan');
  try {
    // Simulate what the browser client does
    const testEmail = `browser-test-${Date.now()}@example.com`;
    
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Origin': BASE_URL,
        'Referer': `${BASE_URL}/signup`,
      },
      credentials: 'include',
      body: JSON.stringify({
        email: testEmail,
        password: 'TestPassword123!',
        name: 'Browser Test',
      }),
      signal: AbortSignal.timeout(10000),
    });
    
    log(`Status: ${response.status}`, 'cyan');
    
    if (response.ok) {
      const data = await response.json();
      log('✅ Browser simulation successful!', 'green');
      log(`Response: ${JSON.stringify(data, null, 2)}`, 'cyan');
      
      // Cleanup
      try {
        await prisma.user.delete({ where: { email: testEmail } });
      } catch (e) {
        // Ignore
      }
      return true;
    }
    
    const text = await response.text();
    log(`Response: ${text}`, 'yellow');
    return false;
  } catch (error) {
    log(`❌ Browser simulation failed: ${error.message}`, 'red');
    return false;
  }
}

async function test7_DatabaseConnection() {
  log('\n=== TEST 7: Database Connection ===', 'cyan');
  try {
    await prisma.$connect();
    log('✅ Database connected', 'green');
    
    const userCount = await prisma.user.count();
    log(`Current users: ${userCount}`, 'cyan');
    
    return true;
  } catch (error) {
    log(`❌ Database error: ${error.message}`, 'red');
    return false;
  }
}

async function test8_CORSHeaders() {
  log('\n=== TEST 8: CORS Headers ===', 'cyan');
  try {
    const response = await fetch(`${BASE_URL}/api/auth/session`, {
      method: 'OPTIONS',
      headers: {
        'Origin': BASE_URL,
        'Access-Control-Request-Method': 'POST',
      },
    });
    
    log(`Status: ${response.status}`, 'cyan');
    log('CORS Headers:', 'cyan');
    response.headers.forEach((value, key) => {
      if (key.toLowerCase().includes('cors') || key.toLowerCase().includes('access-control')) {
        log(`  ${key}: ${value}`, 'cyan');
      }
    });
    
    return true;
  } catch (error) {
    log(`❌ CORS test error: ${error.message}`, 'red');
    return false;
  }
}

async function runAllTests() {
  log('\n' + '='.repeat(60), 'cyan');
  log('Comprehensive Signup Diagnostic Test', 'cyan');
  log('='.repeat(60), 'cyan');
  
  const results = {
    'Server Reachable': await test1_ServerReachable(),
    'Signup Page Loads': await test2_SignupPageLoads(),
    'Auth Session Endpoint': await test3_AuthSessionEndpoint(),
    'Signup Endpoint Exists': await test4_SignupEndpointExists(),
    'Signup With Valid Data': await test5_SignupWithValidData(),
    'Browser Client Simulation': await test6_BrowserClientSimulation(),
    'Database Connection': await test7_DatabaseConnection(),
    'CORS Headers': await test8_CORSHeaders(),
  };
  
  log('\n' + '='.repeat(60), 'cyan');
  log('TEST SUMMARY', 'cyan');
  log('='.repeat(60), 'cyan');
  
  Object.entries(results).forEach(([test, passed]) => {
    if (passed) {
      log(`✅ ${test}`, 'green');
    } else {
      log(`❌ ${test}`, 'red');
    }
  });
  
  const passedCount = Object.values(results).filter(r => r).length;
  const totalCount = Object.keys(results).length;
  
  log(`\n${passedCount}/${totalCount} tests passed`, passedCount === totalCount ? 'green' : 'yellow');
  
  await prisma.$disconnect();
  
  process.exit(passedCount === totalCount ? 0 : 1);
}

runAllTests().catch(err => {
  log(`Fatal error: ${err.message}`, 'red');
  console.error(err);
  process.exit(1);
});

