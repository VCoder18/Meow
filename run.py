#!/usr/bin/env python3
"""Launch Meow locally with one command: python run.py"""

from __future__ import annotations

import argparse
import hashlib
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV = BACKEND / ".venv"
IS_WINDOWS = os.name == "nt"


def say(message: str) -> None:
    print(f"\n==> {message}", flush=True)


def fail(message: str) -> None:
    print(f"\nERROR: {message}", file=sys.stderr, flush=True)
    raise SystemExit(1)


def venv_python() -> Path:
    return VENV / ("Scripts/python.exe" if IS_WINDOWS else "bin/python")


def run_step(command: list[str], cwd: Path, env: dict[str, str] | None = None) -> None:
    result = subprocess.run(command, cwd=cwd, env=env)
    if result.returncode != 0:
        fail(f"command failed ({result.returncode}): {' '.join(command)}")


def ensure_backend() -> Path:
    if not VENV.exists():
        say("Creating backend virtual environment (first run only)")
        run_step([sys.executable, "-m", "venv", str(VENV)], ROOT)
    python = venv_python()
    if not python.exists():
        fail(f"virtual environment is broken, delete {VENV} and run again")
    requirements = BACKEND / "requirements.txt"
    stamp = VENV / ".requirements.sha256"
    digest = hashlib.sha256(requirements.read_bytes()).hexdigest()
    if not stamp.exists() or stamp.read_text(encoding="utf-8").strip() != digest:
        say("Installing backend dependencies (first run only)")
        run_step(
            [
                str(python),
                "-m",
                "pip",
                "install",
                "--disable-pip-version-check",
                "--quiet",
                "-r",
                str(requirements),
            ],
            BACKEND,
        )
        stamp.write_text(digest, encoding="utf-8")
    return python


def ensure_frontend() -> str:
    node = shutil.which("node")
    npm = shutil.which("npm")
    if not node or not npm:
        fail(
            "Node.js 18+ and npm are required. Install Node.js from https://nodejs.org "
            "and run python run.py again."
        )
    lock = FRONTEND / "package-lock.json"
    marker = FRONTEND / "node_modules" / ".deps.sha256"
    digest = hashlib.sha256(lock.read_bytes()).hexdigest()
    if not marker.exists() or marker.read_text(encoding="utf-8").strip() != digest:
        say("Installing frontend dependencies (first run only)")
        run_step([npm, "ci", "--no-audit", "--no-fund"], FRONTEND)
        marker.write_text(digest, encoding="utf-8")
    return node


def port_free(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        try:
            sock.bind(("127.0.0.1", port))
        except OSError:
            return False
    return True


def pick_port(preferred: int) -> int:
    for port in range(preferred, preferred + 100):
        if port_free(port):
            return port
    fail(f"no free port found near {preferred}")
    raise AssertionError("unreachable")


def forward_output(stream: object, prefix: str) -> None:
    try:
        for line in iter(stream.readline, ""):
            if line:
                sys.stdout.write(f"[{prefix}] {line}")
                sys.stdout.flush()
    except Exception:
        pass


def stop_process(proc: subprocess.Popen[str] | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    try:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=5)
    except OSError:
        pass


def wait_http(
    url: str,
    label: str,
    processes: list[subprocess.Popen[str]],
    timeout: float = 90.0,
) -> None:
    deadline = time.time() + timeout
    last_error = ""
    while time.time() < deadline:
        for proc in processes:
            if proc.poll() is not None:
                fail(f"{label} exited before it was ready (exit code {proc.returncode})")
        try:
            with urllib.request.urlopen(url, timeout=2) as response:
                if response.status < 500:
                    return
        except Exception as exc:
            last_error = str(exc)
        time.sleep(0.3)
    fail(f"{label} did not become ready at {url} ({last_error})")


def main() -> int:
    parser = argparse.ArgumentParser(description="Launch the Meow app locally (API + web UI).")
    parser.add_argument(
        "--no-browser", action="store_true", help="do not open the browser automatically"
    )
    args = parser.parse_args()

    if sys.version_info < (3, 10):
        fail("Python 3.10+ is required.")
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    python = ensure_backend()
    node = ensure_frontend()

    api_port = pick_port(8000)
    web_port = pick_port(5173)

    backend_env = os.environ.copy()
    backend_env["PYTHONUNBUFFERED"] = "1"
    backend_env["PYTHONIOENCODING"] = "utf-8"
    origins = [
        f"http://localhost:{web_port}",
        f"http://127.0.0.1:{web_port}",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    backend_env["CORS_ORIGINS"] = ",".join(dict.fromkeys(origins))

    say("Preparing demo data")
    run_step([str(python), "-m", "app.seed"], BACKEND, backend_env)

    popen_extra: dict[str, object] = {}
    if IS_WINDOWS:
        popen_extra["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        popen_extra["start_new_session"] = True

    processes: list[subprocess.Popen[str]] = []
    api_proc: subprocess.Popen[str] | None = None
    web_proc: subprocess.Popen[str] | None = None
    try:
        say(f"Starting API on http://127.0.0.1:{api_port}")
        api_proc = subprocess.Popen(
            [
                str(python),
                "-m",
                "uvicorn",
                "app.main:app",
                "--host",
                "127.0.0.1",
                "--port",
                str(api_port),
            ],
            cwd=BACKEND,
            env=backend_env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            **popen_extra,
        )
        processes.append(api_proc)
        threading.Thread(
            target=forward_output, args=(api_proc.stdout, "api"), daemon=True
        ).start()

        vite_bin = FRONTEND / "node_modules" / "vite" / "bin" / "vite.js"
        if not vite_bin.exists():
            fail("Vite is missing after npm install; delete frontend/node_modules and run again.")
        web_env = os.environ.copy()
        web_env["VITE_API_URL"] = f"http://127.0.0.1:{api_port}"
        say(f"Starting web app on http://127.0.0.1:{web_port}")
        web_proc = subprocess.Popen(
            [
                node,
                str(vite_bin),
                "--host",
                "127.0.0.1",
                "--port",
                str(web_port),
                "--strictPort",
            ],
            cwd=FRONTEND,
            env=web_env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
            bufsize=1,
            **popen_extra,
        )
        processes.append(web_proc)
        threading.Thread(
            target=forward_output, args=(web_proc.stdout, "web"), daemon=True
        ).start()

        wait_http(f"http://127.0.0.1:{api_port}/health", "API", processes)
        wait_http(f"http://127.0.0.1:{web_port}/", "Web app", processes)

        url = f"http://127.0.0.1:{web_port}"
        print("\n" + "=" * 62)
        print(f"Meow is running: {url}")
        print(f"API docs:        http://127.0.0.1:{api_port}/docs")
        print("Demo student:    amine@stagetrack.dz / Student123!")
        print("Demo company:    company@stagetrack.dz / Company123!")
        print("Press Ctrl+C to stop both servers.")
        print("=" * 62 + "\n", flush=True)

        if not args.no_browser:
            try:
                webbrowser.open(url)
            except Exception:
                pass

        while True:
            if api_proc.poll() is not None:
                fail(f"API process stopped unexpectedly (exit code {api_proc.returncode}).")
            if web_proc.poll() is not None:
                fail(f"Web app process stopped unexpectedly (exit code {web_proc.returncode}).")
            time.sleep(0.5)
    except KeyboardInterrupt:
        print("\nStopping...", flush=True)
        return 0
    finally:
        for proc in reversed(processes):
            stop_process(proc)


if __name__ == "__main__":
    raise SystemExit(main())
