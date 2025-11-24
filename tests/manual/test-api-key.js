/**
 * Simple API Key Test
 * Test if the API key is valid by making a direct HTTP request
 */

const https = require('https');

const API_KEY = 'AIzaSyAlVYvZBqYDTgPFtoEGD8MvRBoEOiurboA';

async function testApiKey() {
  console.log('\n🔑 Testing API key validity...\n');
  
  // Try to list models using REST API
  const url = `https://generativelanguage.googleapis.com/v1/models?key=${API_KEY}`;
  
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          
          if (res.statusCode === 200) {
            console.log('✅ API key is VALID\n');
            console.log(`Found ${response.models ? response.models.length : 0} models:\n`);
            
            if (response.models) {
              response.models.forEach((model, index) => {
                console.log(`${index + 1}. ${model.name}`);
              });
            }
            
            console.log('\n📌 Use one of these models in your code!');
            resolve();
          } else {
            console.error('❌ API key test failed');
            console.error(`Status: ${res.statusCode}`);
            console.error('Response:', JSON.stringify(response, null, 2));
            reject(new Error('API key invalid'));
          }
        } catch (error) {
          console.error('❌ Error parsing response:', error.message);
          console.error('Raw response:', data);
          reject(error);
        }
      });
    }).on('error', (error) => {
      console.error('❌ HTTP request failed:', error.message);
      reject(error);
    });
  });
}

testApiKey().catch(err => {
  console.error('\n💡 Check your API key at: https://aistudio.google.com/app/apikey');
  process.exit(1);
});

