// Quick script to inspect the auth object structure
require('dotenv').config({ path: '.env' });

async function checkAuth() {
  const { auth } = await import('../lib/auth/better-auth.config.ts');
  
  console.log('Auth object keys:', Object.keys(auth));
  console.log('\nAuth.api keys:', Object.keys(auth.api || {}));
  console.log('\nHas handler?', typeof auth.handler);
  console.log('Has fetch?', typeof auth.fetch);
  console.log('Has request?', typeof auth.request);
  
  if (auth.$fetch) console.log('Has $fetch?', typeof auth.$fetch);
  if (auth.$Inline) console.log('Has $Inline?', typeof auth.$Inline);
}

checkAuth().catch(console.error);

