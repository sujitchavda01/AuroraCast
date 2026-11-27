import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';
const pythonCmd = isWindows ? 'python' : 'python3';

const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  dim: '\x1b[2m',
};

console.log(`${COLORS.cyan}${COLORS.bright}===============================================================${COLORS.reset}`);
console.log(`${COLORS.green}${COLORS.bright} 🌌 AVF (Aurora Visible Forecast) Full-Stack Environment Launcher${COLORS.reset}`);
console.log(`${COLORS.dim} Starting FastAPI Backend & Vite React Frontend concurrently...${COLORS.reset}`);
console.log(`${COLORS.magenta} [BACKEND]  -> http://127.0.0.1:8000 (API & ML Engine)${COLORS.reset}`);
console.log(`${COLORS.cyan} [FRONTEND] -> http://127.0.0.1:5173 (Interactive 3D Dashboard)${COLORS.reset}`);
console.log(`${COLORS.yellow} Press Ctrl+C at any time to shut down both servers cleanly.${COLORS.reset}`);
console.log(`${COLORS.cyan}${COLORS.bright}===============================================================${COLORS.reset}\n`);

function prefixStream(stream, prefix, color) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep partial line in buffer
    for (const line of lines) {
      if (line.trim().length > 0) {
        console.log(`${color}${prefix}${COLORS.reset} ${line}`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.trim().length > 0) {
      console.log(`${color}${prefix}${COLORS.reset} ${buffer}`);
    }
  });
}

// 1. Launch FastAPI Backend
const backendCwd = path.join(__dirname, 'backend');
const backendProc = spawn(pythonCmd, ['main.py'], {
  cwd: backendCwd,
  env: { ...process.env, PYTHONUNBUFFERED: '1' },
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: isWindows,
});

prefixStream(backendProc.stdout, '[BACKEND]', COLORS.magenta);
prefixStream(backendProc.stderr, '[BACKEND]', COLORS.magenta);

backendProc.on('error', (err) => {
  console.error(`${COLORS.red}[BACKEND ERROR] Failed to start Python backend:${COLORS.reset}`, err.message);
});

// 2. Launch Vite Frontend
const frontendCwd = path.join(__dirname, 'frontend');
const frontendProc = spawn(npmCmd, ['run', 'dev'], {
  cwd: frontendCwd,
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: isWindows,
});

prefixStream(frontendProc.stdout, '[FRONTEND]', COLORS.cyan);
prefixStream(frontendProc.stderr, '[FRONTEND:ERR]', COLORS.yellow);

frontendProc.on('error', (err) => {
  console.error(`${COLORS.red}[FRONTEND ERROR] Failed to start Vite frontend:${COLORS.reset}`, err.message);
});

// Clean shutdown handler
let isShuttingDown = false;
function shutdown() {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n${COLORS.yellow}[SHUTDOWN] Terminating backend and frontend processes...${COLORS.reset}`);

  if (isWindows) {
    if (backendProc.pid) {
      spawn('taskkill', ['/pid', backendProc.pid.toString(), '/T', '/F'], { stdio: 'ignore' });
    }
    if (frontendProc.pid) {
      spawn('taskkill', ['/pid', frontendProc.pid.toString(), '/T', '/F'], { stdio: 'ignore' });
    }
  } else {
    backendProc.kill('SIGINT');
    frontendProc.kill('SIGINT');
  }

  setTimeout(() => {
    console.log(`${COLORS.green}[SHUTDOWN] Servers stopped. Good night!${COLORS.reset}`);
    process.exit(0);
  }, 500);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', shutdown);

backendProc.on('close', (code) => {
  if (!isShuttingDown && code !== 0 && code !== null) {
    console.log(`${COLORS.red}[BACKEND] Process exited with code ${code}.${COLORS.reset}`);
  }
});

frontendProc.on('close', (code) => {
  if (!isShuttingDown && code !== 0 && code !== null) {
    console.log(`${COLORS.red}[FRONTEND] Process exited with code ${code}.${COLORS.reset}`);
  }
});
