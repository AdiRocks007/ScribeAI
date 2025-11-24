#!/usr/bin/env node

/**
 * Quick diagnostic script to check system status
 */

const fs = require('fs');
const path = require('path');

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

function logSuccess(message) { log(`✅ ${message}`, 'green'); }
function logError(message) { log(`❌ ${message}`, 'red'); }
function logWarning(message) { log(`⚠️  ${message}`, 'yellow'); }
function logInfo(message) { log(`ℹ️  ${message}`, 'cyan'); }

console.log('\n' + '='.repeat(60));
log('Scribe AI - Quick Diagnostic', 'blue');
console.log('='.repeat(60) + '\n');

// Check .env files
logInfo('Checking .env files...');
const envFiles = ['.env', '.env.local', '.env.development', '.env.production'];
let envFileFound = false;

envFiles.forEach(file => {
  if (fs.existsSync(file)) {
    logSuccess(`Found: ${file}`);
    envFileFound = true;
    
    // Read and check for required vars (without showing values)
    const content = fs.readFileSync(file, 'utf8');
    const hasDBUrl = content.includes('DATABASE_URL=');
    const hasAuthSecret = content.includes('BETTER_AUTH_SECRET=');
    const hasAuthUrl = content.includes('BETTER_AUTH_URL=');
    
    if (hasDBUrl) logSuccess('  - DATABASE_URL defined');
    else logError('  - DATABASE_URL missing');
    
    if (hasAuthSecret) logSuccess('  - BETTER_AUTH_SECRET defined');
    else logError('  - BETTER_AUTH_SECRET missing');
    
    if (hasAuthUrl) logSuccess('  - BETTER_AUTH_URL defined');
    else logWarning('  - BETTER_AUTH_URL missing (will use default)');
  }
});

if (!envFileFound) {
  logError('No .env files found!');
  logInfo('Create .env.local with required variables');
}

// Check Docker
logInfo('\nChecking Docker...');
const { execSync } = require('child_process');

try {
  const dockerPs = execSync('docker ps --filter name=scribe-ai-postgres --format "{{.Status}}"', { 
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  
  if (dockerPs.includes('Up')) {
    logSuccess('PostgreSQL container is running');
    
    // Test DB connection
    try {
      execSync('docker exec scribe-ai-postgres pg_isready -U scribeai -d scribe_ai', {
        encoding: 'utf8',
        stdio: ['pipe', 'pipe', 'pipe']
      });
      logSuccess('Database is accepting connections');
    } catch (e) {
      logWarning('Database not ready yet (wait a few seconds)');
    }
  } else {
    logError('PostgreSQL container not running');
    logInfo('Run: npm run docker:up');
  }
} catch (e) {
  logError('Docker not running or container not found');
  logInfo('Start Docker Desktop and run: npm run docker:up');
}

// Check if Next.js server is running
logInfo('\nChecking Next.js server...');
const http = require('http');

const checkServer = (port) => {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}`, (res) => {
      resolve(true);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
};

checkServer(3000).then(running => {
  if (running) {
    logSuccess('Next.js server is running on port 3000');
    
    // Check auth API
    http.get('http://localhost:3000/api/auth/session', (res) => {
      if (res.statusCode === 200 || res.statusCode === 401) {
        logSuccess('Auth API endpoint is accessible');
      } else {
        logWarning(`Auth API returned status ${res.statusCode}`);
      }
    }).on('error', (e) => {
      logError('Auth API not accessible');
    });
  } else {
    logError('Next.js server not running on port 3000');
    logInfo('Run: npm run dev');
  }
});

// Check Prisma Client
logInfo('\nChecking Prisma...');
if (fs.existsSync('node_modules/@prisma/client')) {
  logSuccess('Prisma Client is installed');
  
  if (fs.existsSync('prisma/migrations')) {
    const migrations = fs.readdirSync('prisma/migrations');
    if (migrations.length > 1) { // More than just the .gitkeep
      logSuccess(`Migrations exist (${migrations.length - 1} migration(s))`);
    } else {
      logWarning('No migrations found');
      logInfo('Run: npm run db:migrate');
    }
  }
} else {
  logError('Prisma Client not generated');
  logInfo('Run: npm run db:generate');
}

// Summary
setTimeout(() => {
  console.log('\n' + '='.repeat(60));
  log('Diagnostic Complete', 'blue');
  console.log('='.repeat(60) + '\n');
  
  if (!envFileFound) {
    logError('ACTION REQUIRED: Create .env.local file');
    console.log('\nCopy this template to .env.local:\n');
    console.log('DATABASE_URL="postgresql://scribeai:scribeai_password@localhost:5432/scribe_ai?schema=public"');
    console.log('BETTER_AUTH_SECRET="' + require('crypto').randomBytes(32).toString('hex') + '"');
    console.log('BETTER_AUTH_URL="http://localhost:3000"');
    console.log('NEXT_PUBLIC_BETTER_AUTH_URL="http://localhost:3000"');
    console.log('NODE_ENV="development"\n');
  }
}, 2000);

