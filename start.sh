#!/bin/bash

# KRED Project Startup Script

echo "🚀 Starting KRED Project..."
echo ""

# Check prerequisites
echo "📋 Checking prerequisites..."

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v18+"
    exit 1
fi

# Check MongoDB
if ! command -v mongod &> /dev/null; then
    echo "⚠️  MongoDB is not installed locally. Using Docker instead..."
    USE_DOCKER=true
else
    USE_DOCKER=false
fi

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "⚠️  Python 3 is not installed. AI Agent will not run."
    SKIP_AGENT=true
else
    SKIP_AGENT=false
fi

echo "✅ Prerequisites checked"
echo ""

# Start MongoDB
echo "🗄️  Starting MongoDB..."
if [ "$USE_DOCKER" = true ]; then
    docker-compose up -d mongodb
else
    mongod --dbpath ./data --fork --logpath ./data/mongodb.log
fi
echo "✅ MongoDB started"
echo ""

# Install dependencies if needed
if [ ! -d "apps/backend/node_modules" ]; then
    echo "📦 Installing backend dependencies..."
    cd apps/backend && npm install && cd ../..
fi

# Start Backend
echo "🖥️  Starting Backend Server..."
cd apps/backend
npm run dev &
BACKEND_PID=$!
cd ../..
echo "✅ Backend started (PID: $BACKEND_PID)"
echo ""

# Start AI Agent
if [ "$SKIP_AGENT" = false ]; then
    echo "🤖 Starting AI Agent..."
    cd ai-agent
    if [ ! -d "venv" ]; then
        python3 -m venv venv
        source venv/bin/activate
        pip install -r requirements.txt
    else
        source venv/bin/activate
    fi
    python agent.py &
    AGENT_PID=$!
    cd ..
    echo "✅ AI Agent started (PID: $AGENT_PID)"
else
    echo "⏭️  Skipping AI Agent (Python not installed)"
fi
echo ""

echo "✅ KRED System is running!"
echo ""
echo "📝 Services:"
echo "   Backend API: http://localhost:3000"
echo "   MongoDB: mongodb://localhost:27017/kred"
echo ""
echo "📱 To test SMS flow:"
echo "   cd scripts && npm run demo"
echo ""
echo "🛑 To stop all services:"
echo "   Press Ctrl+C"

# Wait for interrupt
trap "echo ''; echo '🛑 Stopping services...'; kill $BACKEND_PID $AGENT_PID 2>/dev/null; exit" INT
wait
