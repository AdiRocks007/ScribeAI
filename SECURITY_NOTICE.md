# ⚠️ Security Notice: API Key Exposure

## Issue Found

A hardcoded Gemini API key was discovered in the following test files:
- `tests/manual/test-gemini-direct.js`
- `tests/manual/test-api-key.js`

**Exposed Key**: `AIzaSyAlVYvZBqYDTgPFtoEGD8MvRBoEOiurboA`

## Status

✅ **FIXED**: The hardcoded keys have been removed and replaced with environment variable usage.

⚠️ **ACTION REQUIRED**: Since this key was committed to git history, you must:

1. **Rotate the API key immediately**:
   - Go to https://aistudio.google.com/app/apikey
   - Delete or regenerate the exposed API key
   - Create a new API key
   - Update your `.env.local` file with the new key

2. **Verify no unauthorized usage**:
   - Check your Google Cloud Console for any unexpected API usage
   - Review billing statements for unusual activity

3. **Prevent future exposure**:
   - ✅ `.env*` files are already in `.gitignore`
   - ✅ All API keys now use environment variables
   - ✅ Test files validate environment variables before use

## What Was Changed

- Removed hardcoded API keys from test files
- Updated files to use `process.env.GEMINI_API_KEY`
- Added validation to ensure API key is set before running tests
- Added `.env.local` loading in test files

## How to Use Test Files Now

```bash
# Set your API key in .env.local first
echo "GEMINI_API_KEY=your_new_key_here" >> .env.local

# Then run the tests
node tests/manual/test-gemini-direct.js
node tests/manual/test-api-key.js
```

## Prevention

- ✅ Never commit API keys to git
- ✅ Always use environment variables
- ✅ Keep `.env*` files in `.gitignore`
- ✅ Use secret management tools for production
- ✅ Regularly audit git history for exposed secrets

---

**Date**: 2025-11-28  
**Severity**: High  
**Status**: Fixed (Key rotation required)

