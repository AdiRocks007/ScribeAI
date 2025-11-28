/**
 * Direct Gemini API Test
 * Tests the Gemini service with your real API key
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env.local') });

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error('❌ GEMINI_API_KEY environment variable is required');
  console.error('💡 Set it in your .env.local file');
  process.exit(1);
}

async function testGemini() {
  console.log('\n🧪 Testing Gemini API directly...\n');
  
  try {
    const genAI = new GoogleGenerativeAI(API_KEY);
    // Use gemini-2.5-flash (confirmed available via API)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    console.log('✅ Gemini API initialized');
    
    // Test 1: Simple text generation
    console.log('\n📝 Test 1: Text generation');
    const prompt = 'Say "Hello from Gemini!" in exactly those words.';
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    
    console.log('   Response:', text);
    console.log('   ✅ Text generation working');
    
    // Test 2: Transcription prompt (simulated)
    console.log('\n🎤 Test 2: Transcription prompt');
    const transcriptionPrompt = 'This is a test of audio transcription. Please transcribe: "Testing one two three."';
    const transcriptionResult = await model.generateContent(transcriptionPrompt);
    const transcriptionText = transcriptionResult.response.text();
    
    console.log('   Response:', transcriptionText);
    console.log('   ✅ Transcription simulation working');
    
    // Test 3: Summary generation
    console.log('\n📊 Test 3: Summary generation');
    const summaryPrompt = `Generate a summary in JSON format for this transcript:
    
"Welcome to the meeting. Today we will discuss the quarterly results. Sales were up 15% compared to last quarter. We need to focus on customer retention for Q4."

Return JSON with: summary, keyPoints (array), actionItems (array), sentiment`;
    
    const summaryResult = await model.generateContent(summaryPrompt);
    const summaryText = summaryResult.response.text();
    
    console.log('   Response:', summaryText.substring(0, 200) + '...');
    console.log('   ✅ Summary generation working');
    
    console.log('\n✅ All Gemini API tests passed!\n');
    console.log('📌 Your API key is valid and working');
    console.log('📌 Socket.io server can use this for real transcription');
    
  } catch (error) {
    console.error('\n❌ Gemini API test failed:', error.message);
    
    if (error.message.includes('API key')) {
      console.log('\n💡 Check your API key at: https://aistudio.google.com/app/apikey');
    }
    
    process.exit(1);
  }
}

testGemini();

