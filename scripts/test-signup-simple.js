#!/usr/bin/env node

/**
 * Simple signup test - direct API call
 */

const BASE_URL = 'http://localhost:3000';

async function testSignup() {
  const testEmail = `test-${Date.now()}@example.com`;
  
  console.log('\n🔍 Testing Signup API...\n');
  console.log(`Email: ${testEmail}`);
  console.log(`Password: TestPassword123!`);
  console.log(`Name: Test User\n`);
  
  try {
    const response = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        email: testEmail,
        password: 'TestPassword123!',
        name: 'Test User',
      }),
    });
    
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log(`Content-Type: ${response.headers.get('content-type')}\n`);
    
    const text = await response.text();
    
    try {
      const data = JSON.parse(text);
      console.log('Response JSON:');
      console.log(JSON.stringify(data, null, 2));
    } catch (e) {
      console.log('Response Text:');
      console.log(text);
    }
    
    if (response.ok) {
      console.log('\n✅ SIGNUP SUCCESS!');
      return true;
    } else {
      console.log('\n❌ SIGNUP FAILED!');
      return false;
    }
  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    return false;
  }
}

testSignup().then(success => {
  process.exit(success ? 0 : 1);
});

