#!/bin/bash
cd "$(dirname "$0")"
echo "=========================================="
echo "   English Journey - macOS Launcher"
echo "=========================================="
if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
  if [ ! -d "node_modules" ]; then
    echo "Installing dependencies (first time only)..."
    npm install
  fi
  echo "Starting English Journey..."
  npm start
else
  echo "Node.js is not installed. Opening the official macOS installer (.dmg) download page..."
  open "https://github.com/paulom1007-cmyk/english-journey/releases/latest"
fi
