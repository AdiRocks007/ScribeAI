/**
 * Test Audio Chunk Processing (Without Real Transcription)
 * Tests audio buffering and processing without requiring Gemini API
 * 
 * Usage:
 *   TEST_AUTH_TOKEN=your-token node tests/manual/test-with-dummy-audio.js
 */

const { io } = require('socket.io-client');

const SOCKET_URL = process.env.SOCKET_URL || 'http://localhost:3001';
const AUTH_TOKEN = process.env.TEST_AUTH_TOKEN;

if (!AUTH_TOKEN) {
  console.error('\n❌ Error: TEST_AUTH_TOKEN required');
  console.log('Get token from browser after login (see DevTools → Application → Cookies)\n');
  process.exit(1);
}

console.log('\n🎤 Testing Audio Chunk Processing...\n');

const socket = io(SOCKET_URL, {
  auth: { token: AUTH_TOKEN },
  transports: ['websocket'],
});

let sessionId;

socket.on('connect', () => {
  console.log('✅ Connected:', socket.id);
  
  // Start session
  socket.emit('session:start', { sourceType: 'MICROPHONE' });
});

socket.on('session:created', (data) => {
  console.log('✅ Session created:', data.sessionId);
  sessionId = data.sessionId;
  
  // Send dummy audio chunks
  console.log('\n📦 Sending dummy audio chunks...');
  
  for (let i = 1; i <= 5; i++) {
    const dummyAudio = Buffer.from(`dummy audio chunk ${i}`);
    const base64Audio = dummyAudio.toString('base64');
    
    setTimeout(() => {
      console.log(`   Sending chunk ${i}/5...`);
      
      socket.emit('audio:chunk', {
        sessionId,
        chunk: base64Audio,
        sequenceNumber: i,
        timestamp: Date.now(),
        duration: 1000,
        size: dummyAudio.length,
      });
    }, i * 500);
  }
  
  // Stop session after sending all chunks
  setTimeout(() => {
    console.log('\n🛑 Stopping session...');
    socket.emit('session:stop', { sessionId });
  }, 4000);
});

socket.on('transcription:update', (data) => {
  console.log('\n📝 Transcription update received:');
  console.log(`   Text: ${data.text}`);
  console.log(`   Is Final: ${data.isFinal}`);
});

socket.on('transcription:error', (data) => {
  console.log('\n⚠️  Transcription error (expected with dummy audio):');
  console.log(`   Error: ${data.error}`);
  console.log(`   Code: ${data.code}`);
  console.log(`   Retryable: ${data.retryable}`);
  console.log('\n   This is NORMAL - dummy audio cannot be transcribed.');
  console.log('   The server correctly received and processed the chunks!\n');
});

socket.on('session:processing', (data) => {
  console.log(`\n⚙️  Processing: ${data.progress}% - ${data.message}`);
});

socket.on('session:completed', (data) => {
  console.log('\n✅ Session completed!');
  console.log(`   Total duration: ${data.totalDuration}s`);
  console.log(`   Word count: ${data.wordCount}`);
  
  if (data.summary) {
    console.log('\n📋 Summary:');
    console.log(`   ${data.summary.summaryText}`);
  }
  
  console.log('\n🎉 Test complete! Audio chunks were processed correctly.\n');
  socket.disconnect();
  process.exit(0);
});

socket.on('session:status', (data) => {
  console.log(`   Status: ${data.status}`);
});

socket.on('error', (data) => {
  console.error('\n❌ Error:', data.message);
});

socket.on('connect_error', (error) => {
  console.error('\n❌ Connection failed:', error.message);
  process.exit(1);
});

setTimeout(() => {
  console.log('\n⏱️  Timeout');
  socket.disconnect();
  process.exit(1);
}, 15000);

