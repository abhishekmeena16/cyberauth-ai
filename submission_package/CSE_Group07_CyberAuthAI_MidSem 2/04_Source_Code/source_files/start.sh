#!/usr/bin/env bash

# CyberAuth AI - Multi-Tier Orchestrator
# Launches the Python ML Risk Engine, Node.js Core API Gateway, and Vite React Dashboard.

set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "=========================================================="
echo "      🛡️  CyberAuth AI — Behavioral Authentication       "
echo "=========================================================="
echo ""

# Cleanup handler on exit
cleanup() {
  echo ""
  echo "Shutting down CyberAuth AI services..."
  kill $(jobs -p) 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# 1. Start Python ML Risk Engine (Port 8000)
echo "▶ Starting AI Risk Engine (FastAPI) on port 8000..."
python3 services/risk-engine/main.py &
PID_RISK=$!

# Wait for Risk Engine to respond
for i in {1..20}; do
  if curl -s http://127.0.0.1:8000/health >/dev/null 2>&1; then
    echo "  ✔ AI Risk Engine online (PID: $PID_RISK)"
    break
  fi
  sleep 0.5
done

# 2. Start Node.js Core API Gateway (Port 4002)
echo "▶ Starting Node.js Core API Gateway on port 4002..."
node services/core-api/src/server.js &
PID_API=$!

# Wait for Core API to respond
for i in {1..20}; do
  if curl -s http://127.0.0.1:4002/health >/dev/null 2>&1; then
    echo "  ✔ Core API Gateway & WebSocket online (PID: $PID_API)"
    break
  fi
  sleep 0.5
done

# 3. Start Vite React Dashboard (Port 5173)
echo "▶ Starting React Dashboard on port 5173..."
cd dashboard
npm run dev -- --host 0.0.0.0 --port 5173 &
PID_DASH=$!
cd "$DIR"

echo ""
echo "=========================================================="
echo "  🚀 CyberAuth AI System is Live and Fully Operational!   "
echo "=========================================================="
echo "  - NeoBank & SOC Dashboard : http://localhost:5173"
echo "  - Node.js Core API        : http://localhost:4002"
echo "  - Python ML Risk Engine   : http://localhost:8000"
echo "  - WebSocket Risk Stream   : ws://localhost:4002/ws/risk-feed"
echo "=========================================================="
echo "Press Ctrl+C to terminate all services."
echo ""

# Keep orchestrator alive
wait
