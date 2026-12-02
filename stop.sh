#!/usr/bin/env bash

# CyberAuth AI - Service Terminator
# Stops all running instances of the Risk Engine, Core API, and Vite Dashboard.

echo "Stopping any running CyberAuth AI services..."

# Kill processes by port
for port in 8000 4002 5173; do
  pids=$(lsof -ti :$port 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "  - Terminating process(es) on port $port (PIDs: $pids)..."
    kill -9 $pids 2>/dev/null || true
  fi
done

echo "✔ All CyberAuth AI services stopped cleanly."
