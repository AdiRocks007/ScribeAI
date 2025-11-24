#!/usr/bin/env node

/**
 * Test middleware - check if it works without errors
 */

const BASE_URL = 'http://localhost:3000';

async function testMiddleware() {
  console.log('\n🔍 Testing Middleware...\n');
  
  const tests = [
    { path: '/', name: 'Homepage' },
    { path: '/signup', name: 'Signup Page' },
    { path: '/login', name: 'Login Page' },
  ];
  
  for (const test of tests) {
    try {
      const response = await fetch(`${BASE_URL}${test.path}`, {
        signal: AbortSignal.timeout(5000),
      });
      
      if (response.ok) {
        console.log(`✅ ${test.name} (${test.path}): ${response.status}`);
      } else {
        console.log(`⚠️  ${test.name} (${test.path}): ${response.status}`);
      }
    } catch (error) {
      console.log(`❌ ${test.name} (${test.path}): ${error.message}`);
    }
  }
  
  console.log('\n✅ Middleware test complete!\n');
}

testMiddleware().catch(console.error);

