/**
 * Manual Connection Test
 * Test Socket.io connection without Gemini API
 * 
 * Usage:
 *   1. Start server: npm run server
 *   2. Get auth token from browser (login first)
 *   3. Run: TEST_AUTH_TOKEN=your-token node tests/manual/test-connection.js
 */

const { io } = require('socket.io-client');

const SOCKET_URL = process.env.SOCKET_URL || 'http://localhost:3001';
const AUTH_TOKEN = process.env.TEST_AUTH_TOKEN;

if (!AUTH_TOKEN) {
  console.error('\n❌ Error: TEST_AUTH_TOKEN environment variable required');
  console.log('\nHow to get token:');
  console.log('  1. npm run dev');
  console.log('  2. Login at http://localhost:3000/login');
  console.log('  3. Open DevTools → Application → Cookies → better-auth.session_token');
  console.log('  4. Copy the token value');
  console.log('  5. Run: TEST_AUTH_TOKEN=<token> node tests/manual/test-connection.js\n');
  process.exit(1);
}

console.log('\n🔌 Connecting to Socket.io server...');
console.log(`URL: ${SOCKET_URL}\n`);

const socket = io(SOCKET_URL, {
  auth: {
    token: AUTH_TOKEN,
  },
  transports: ['websocket', 'polling'],
  timeout: 10000,
});

let sessionId;
let testsPassed = 0;
let testsFailed = 0;

// Connection test
socket.on('connect', () => {
  console.log('✅ Connected successfully!');
  console.log(`   Socket ID: ${socket.id}\n`);
  testsPassed++;
  
  // Test 1: Session Start
  console.log('📝 Test 1: Starting session...');
  socket.emit('session:start', {
    sourceType: 'MICROPHONE',
    title: 'Manual Connection Test',
  });
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection failed:', error.message);
  testsFailed++;
  
  if (error.message.includes('AUTHENTICATION_FAILED')) {
    console.log('\n💡 Tip: Your auth token may be invalid or expired.');
    console.log('   Try logging in again and getting a fresh token.\n');
  }
  
  process.exit(1);
});

// Session created test
socket.on('session:created', (data) => {
  console.log('✅ Test 1 PASSED: Session created');
  console.log(`   Session ID: ${data.sessionId}`);
  console.log(`   Status: ${data.status}\n`);
  testsPassed++;
  sessionId = data.sessionId;
  
  // Test 2: Session Pause
  console.log('📝 Test 2: Pausing session...');
  setTimeout(() => {
    socket.emit('session:pause', { sessionId });
  }, 500);
});

// Session status test
let statusUpdateCount = 0;
socket.on('session:status', (data) => {
  statusUpdateCount++;
  
  if (data.status === 'PAUSED' && statusUpdateCount === 1) {
    console.log('✅ Test 2 PASSED: Session paused');
    console.log(`   Status: ${data.status}`);
    console.log(`   Message: ${data.message}\n`);
    testsPassed++;
    
    // Test 3: Session Resume
    console.log('📝 Test 3: Resuming session...');
    setTimeout(() => {
      socket.emit('session:resume', { sessionId });
    }, 500);
  }
  
  if (data.status === 'RECORDING' && statusUpdateCount === 2) {
    console.log('✅ Test 3 PASSED: Session resumed');
    console.log(`   Status: ${data.status}`);
    console.log(`   Message: ${data.message}\n`);
    testsPassed++;
    
    // Test 4: Ping/Pong
    console.log('📝 Test 4: Testing ping/pong...');
    socket.emit('ping');
  }
  
  if (data.status === 'COMPLETED') {
    console.log('✅ Test 5 PASSED: Session completed');
    console.log(`   Status: ${data.status}\n`);
    testsPassed++;
    
    // All tests done
    printSummary();
    process.exit(0);
  }
});

// Ping/pong test
socket.on('pong', () => {
  console.log('✅ Test 4 PASSED: Ping/pong successful\n');
  testsPassed++;
  
  // Test 5: Session Stop
  console.log('📝 Test 5: Stopping session...');
  setTimeout(() => {
    socket.emit('session:stop', { sessionId });
  }, 500);
});

// Error handling
socket.on('error', (data) => {
  console.error('❌ Server error:', data.message);
  console.error(`   Code: ${data.code}`);
  testsFailed++;
});

socket.on('disconnect', (reason) => {
  console.log(`\n🔌 Disconnected: ${reason}`);
  
  if (reason === 'io server disconnect') {
    console.log('   (Server disconnected the client)');
  }
  
  printSummary();
  process.exit(testsFailed > 0 ? 1 : 0);
});

// Timeout
setTimeout(() => {
  console.log('\n⏱️  Test timeout (30 seconds)');
  printSummary();
  socket.disconnect();
  process.exit(1);
}, 30000);

function printSummary() {
  console.log('\n' + '='.repeat(50));
  console.log('TEST SUMMARY');
  console.log('='.repeat(50));
  console.log(`Tests Passed: ${testsPassed}`);
  console.log(`Tests Failed: ${testsFailed}`);
  console.log(`Total Tests: ${testsPassed + testsFailed}`);
  console.log('='.repeat(50) + '\n');
  
  if (testsPassed === 5 && testsFailed === 0) {
    console.log('🎉 All tests passed! Socket.io server is working correctly.\n');
    console.log('Note: This test does NOT require a Gemini API key.');
    console.log('      It tests the WebSocket server functionality only.\n');
  } else if (testsFailed > 0) {
    console.log('❌ Some tests failed. Check the errors above.\n');
  } else {
    console.log('⚠️  Tests incomplete.\n');
  }
}

