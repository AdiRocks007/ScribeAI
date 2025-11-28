#!/usr/bin/env node

/**
 * Script to ensure PostgreSQL database is running
 * Checks if Docker container is running, starts it if needed, and waits for it to be ready
 */

const { execSync, spawn } = require('child_process');
const { promisify } = require('util');

const exec = promisify(require('child_process').exec);

const CONTAINER_NAME = 'scribe-ai-postgres';
const MAX_WAIT_TIME = 60000; // 60 seconds
const CHECK_INTERVAL = 2000; // 2 seconds

function log(message, type = 'info') {
  const colors = {
    info: '\x1b[36m', // Cyan
    success: '\x1b[32m', // Green
    error: '\x1b[31m', // Red
    warning: '\x1b[33m', // Yellow
    reset: '\x1b[0m'
  };
  
  const prefix = {
    info: 'ℹ️',
    success: '✅',
    error: '❌',
    warning: '⚠️'
  };
  
  console.log(`${colors[type]}${prefix[type]} ${message}${colors.reset}`);
}

async function isDockerRunning() {
  try {
    execSync('docker info', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function isContainerRunning() {
  try {
    const output = execSync(
      `docker ps --filter name=${CONTAINER_NAME} --format "{{.Names}}"`,
      { encoding: 'utf8', stdio: 'pipe' }
    );
    return output.trim() === CONTAINER_NAME;
  } catch {
    return false;
  }
}

async function isDatabaseReady() {
  try {
    execSync(
      `docker exec ${CONTAINER_NAME} pg_isready -U scribeai -d scribe_ai`,
      { stdio: 'ignore' }
    );
    return true;
  } catch {
    return false;
  }
}

async function startDockerContainer() {
  log('Starting PostgreSQL container...', 'info');
  try {
    // Check if docker-compose or docker compose is available
    let composeCmd = 'docker-compose';
    try {
      execSync('docker-compose --version', { stdio: 'ignore' });
    } catch {
      try {
        execSync('docker compose version', { stdio: 'ignore' });
        composeCmd = 'docker compose';
      } catch {
        log('Neither docker-compose nor docker compose found', 'error');
        return false;
      }
    }
    
    execSync(`${composeCmd} up -d postgres`, { 
      stdio: 'inherit',
      cwd: require('path').join(__dirname, '..')
    });
    log('PostgreSQL container started', 'success');
    return true;
  } catch (error) {
    log(`Failed to start container: ${error.message}`, 'error');
    log('Make sure Docker Desktop is running', 'warning');
    return false;
  }
}

async function waitForDatabase() {
  log('Waiting for database to be ready...', 'info');
  const startTime = Date.now();
  
  while (Date.now() - startTime < MAX_WAIT_TIME) {
    if (await isDatabaseReady()) {
      log('Database is ready!', 'success');
      return true;
    }
    
    process.stdout.write('.');
    await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
  }
  
  console.log('');
  log('Database did not become ready in time', 'error');
  return false;
}

async function main() {
  // Check if Docker is running
  if (!(await isDockerRunning())) {
    log('Docker is not running. Please start Docker Desktop and try again.', 'error');
    process.exit(1);
  }
  
  // Check if container is running
  if (!(await isContainerRunning())) {
    log('PostgreSQL container is not running', 'warning');
    const started = await startDockerContainer();
    if (!started) {
      process.exit(1);
    }
  } else {
    log('PostgreSQL container is running', 'success');
  }
  
  // Wait for database to be ready
  const ready = await waitForDatabase();
  if (!ready) {
    log('Database is not ready. Please check Docker logs.', 'error');
    log('Run: docker logs scribe-ai-postgres', 'info');
    process.exit(1);
  }
  
  log('Database connection: postgresql://scribeai:scribeai_password@localhost:5432/scribe_ai', 'info');
}

main().catch(error => {
  log(`Unexpected error: ${error.message}`, 'error');
  process.exit(1);
});

