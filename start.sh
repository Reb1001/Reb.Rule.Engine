#!/bin/bash

# Reb Bot - Automated Startup Script
# This script starts both the Electron app and the API server

echo "🤖 Reb Bot Startup Script"
echo "=========================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$SCRIPT_DIR"

# Function to check if port is in use
check_port() {
    if lsof -Pi :$1 -sTCP:LISTEN -t >/dev/null ; then
        return 0
    else
        return 1
    fi
}

# Function to kill process on port
kill_port() {
    echo -e "${BLUE}Cleaning up port $1...${NC}"
    lsof -ti:$1 | xargs kill -9 2>/dev/null || true
    sleep 1
}

# Check Node.js installation
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed!${NC}"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo -e "${GREEN}✅ Node.js found: $(node --version)${NC}"

# Check if npm dependencies are installed
if [ ! -d "node_modules" ]; then
    echo -e "${BLUE}📦 Installing dependencies...${NC}"
    npm install
fi

if [ ! -d "api/node_modules" ]; then
    echo -e "${BLUE}📦 Installing API dependencies...${NC}"
    cd api && npm install && cd ..
fi

# Clean up ports if already in use
if check_port 3000; then
    echo -e "${BLUE}Port 3000 is in use${NC}"
    kill_port 3000
fi

# Start API Server
echo ""
echo -e "${GREEN}🚀 Starting API Server...${NC}"
cd api
node src/server.js > ../api.log 2>&1 &
API_PID=$!
cd ..

# Wait for API to start
echo -e "${BLUE}Waiting for API to start...${NC}"
sleep 3

# Check if API is running
if check_port 3000; then
    echo -e "${GREEN}✅ API Server started successfully on http://localhost:3000${NC}"
    echo -e "${GREEN}📊 Dashboard: http://localhost:3000${NC}"
else
    echo -e "${RED}❌ API Server failed to start${NC}"
    echo "Check api.log for details"
    exit 1
fi

# Start Electron App
echo ""
echo -e "${GREEN}🎨 Starting Electron App...${NC}"
npm start &
ELECTRON_PID=$!

echo ""
echo -e "${GREEN}=========================="
echo "✅ Reb Bot Started Successfully!"
echo "=========================="
echo ""
echo "📍 API Server PID: $API_PID"
echo "📍 Electron App PID: $ELECTRON_PID"
echo ""
echo "🌍 API Dashboard: http://localhost:3000"
echo "📝 API Logs: api.log"
echo ""
echo "Press Ctrl+C to stop all services"
echo -e "${NC}"

# Trap Ctrl+C
trap ctrl_c INT

function ctrl_c() {
    echo ""
    echo -e "${BLUE}Stopping services...${NC}"
    kill $API_PID 2>/dev/null
    kill $ELECTRON_PID 2>/dev/null
    kill_port 3000
    echo -e "${GREEN}✅ All services stopped${NC}"
    exit 0
}

# Wait for processes
wait
