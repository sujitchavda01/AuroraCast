import os
import sys
import subprocess
import threading
import time

# Ensure UTF-8 output on Windows
if sys.platform == "win32":
    os.system("")
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

CYAN = "\033[36m"
MAGENTA = "\033[35m"
GREEN = "\033[32m"
YELLOW = "\033[33m"
RED = "\033[31m"
DIM = "\033[2m"
BRIGHT = "\033[1m"
RESET = "\033[0m"

root_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(root_dir, "backend")
frontend_dir = os.path.join(root_dir, "frontend")

npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"

print(f"{CYAN}{BRIGHT}{'=' * 65}{RESET}", flush=True)
print(f"{GREEN}{BRIGHT} AuroraCast Full-Stack Environment Launcher{RESET}", flush=True)
print(f"{DIM} Starting FastAPI Backend & Vite React Frontend concurrently...{RESET}", flush=True)
print(f"{MAGENTA} [BACKEND]  -> http://127.0.0.1:8000 (API & ML Engine){RESET}", flush=True)
print(f"{CYAN} [FRONTEND] -> http://127.0.0.1:5173 (Interactive 3D Dashboard){RESET}", flush=True)
print(f"{YELLOW} Press Ctrl+C at any time to shut down both servers cleanly.{RESET}", flush=True)
print(f"{CYAN}{BRIGHT}{'=' * 65}{RESET}\n", flush=True)

backend_env = os.environ.copy()
backend_env["PYTHONUNBUFFERED"] = "1"

# 1. Start Backend
backend_proc = subprocess.Popen(
    [sys.executable, "main.py"],
    cwd=backend_dir,
    env=backend_env,
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1,
    encoding="utf-8",
    errors="replace"
)

# 2. Start Frontend
frontend_proc = subprocess.Popen(
    [npm_cmd, "run", "dev"],
    cwd=frontend_dir,
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    bufsize=1,
    encoding="utf-8",
    errors="replace",
    shell=(sys.platform == "win32")
)

def stream_output(proc, tag, color):
    try:
        for line in iter(proc.stdout.readline, ''):
            if line:
                line_str = line.rstrip()
                if line_str:
                    print(f"{color}{tag}{RESET} {line_str}", flush=True)
    except Exception:
        pass

t1 = threading.Thread(target=stream_output, args=(backend_proc, "[BACKEND] ", MAGENTA), daemon=True)
t2 = threading.Thread(target=stream_output, args=(frontend_proc, "[FRONTEND]", CYAN), daemon=True)
t1.start()
t2.start()

def cleanup():
    print(f"\n{YELLOW}[SHUTDOWN] Terminating servers...{RESET}")
    if sys.platform == "win32":
        for p in (backend_proc, frontend_proc):
            try:
                subprocess.call(["taskkill", "/pid", str(p.pid), "/T", "/F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except Exception:
                pass
    else:
        for p in (backend_proc, frontend_proc):
            try:
                p.terminate()
            except Exception:
                pass
    time.sleep(0.4)
    print(f"{GREEN}[SHUTDOWN] Done. Both servers stopped.{RESET}")

try:
    while True:
        if backend_proc.poll() is not None:
            print(f"{RED}[BACKEND] Process exited with code {backend_proc.returncode}{RESET}")
            break
        if frontend_proc.poll() is not None:
            print(f"{RED}[FRONTEND] Process exited with code {frontend_proc.returncode}{RESET}")
            break
        time.sleep(0.5)
except KeyboardInterrupt:
    pass
finally:
    cleanup()
