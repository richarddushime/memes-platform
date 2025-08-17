#!/bin/bash
# start_dev.sh - Unix/Mac/Linux script to start both Django and React servers

echo "🚀 Starting Django + React Development Environment"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to check if directory exists
check_directory() {
    if [ ! -d "$1" ]; then
        echo -e "${RED}❌ Directory $1 not found!${NC}"
        exit 1
    fi
}

# Function to check if file exists
check_file() {
    if [ ! -f "$1" ]; then
        echo -e "${RED}❌ File $1 not found!${NC}"
        exit 1
    fi
}

# Check if required directories exist
echo -e "${BLUE}📋 Checking project structure...${NC}"
check_directory "memes_web_app"
check_file "memes_web_app/manage.py"

# Check if React frontend exists
if [ ! -d "frontend" ]; then
    echo -e "${YELLOW}⚠️  Frontend directory not found. Creating React app...${NC}"
    npx create-react-app frontend
    cd frontend
    npm install axios react-router-dom
    cd ..
    echo -e "${GREEN}✅ React app created successfully!${NC}"
fi

check_directory "frontend"
check_file "frontend/package.json"

# Function to cleanup background processes
cleanup() {
    echo -e "\n${YELLOW}🛑 Shutting down servers...${NC}"
    kill $(jobs -p) 2>/dev/null
    echo -e "${GREEN}✅ All servers stopped${NC}"
    exit 0
}

# Set up trap to cleanup on script exit
trap cleanup EXIT INT TERM

# Start Django backend
echo -e "${BLUE}🐍 Starting Django backend server...${NC}"
cd memes_web_app
python manage.py runserver > ../django.log 2>&1 &
DJANGO_PID=$!
cd ..

# Wait a moment for Django to start
sleep 3

# Check if Django started successfully
if kill -0 $DJANGO_PID 2>/dev/null; then
    echo -e "${GREEN}✅ Django backend started successfully on http://localhost:8000${NC}"
else
    echo -e "${RED}❌ Failed to start Django backend${NC}"
    echo -e "${YELLOW}Check django.log for details${NC}"
    exit 1
fi

# Start React frontend
echo -e "${BLUE}⚛️  Starting React frontend server...${NC}"
cd frontend
npm start > ../react.log 2>&1 &
REACT_PID=$!
cd ..

# Wait a moment for React to start
sleep 5

# Check if React started successfully
if kill -0 $REACT_PID 2>/dev/null; then
    echo -e "${GREEN}✅ React frontend started successfully on http://localhost:3000${NC}"
else
    echo -e "${RED}❌ Failed to start React frontend${NC}"
    echo -e "${YELLOW}Check react.log for details${NC}"
    exit 1
fi

echo -e "\n${GREEN}🎉 Both servers are running!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}📱 React Frontend: ${NC}http://localhost:3000"
echo -e "${GREEN}🔧 Django Backend: ${NC}http://localhost:8000"
echo -e "${GREEN}👨‍💻 Django Admin:  ${NC}http://localhost:8000/admin/"
echo -e "${GREEN}📡 API Endpoints: ${NC}http://localhost:8000/api/"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}📝 Logs:${NC}"
echo -e "   Django: tail -f django.log"
echo -e "   React:  tail -f react.log"
echo -e "\n${YELLOW}Press Ctrl+C to stop all servers${NC}"

# Keep the script running and show live logs
echo -e "\n${BLUE}📊 Live Django Logs:${NC}"
tail -f django.log &
echo -e "\n${BLUE}📊 Live React Logs:${NC}"
tail -f react.log &

# Wait for user to interrupt
wait
# End of start_dev.sh script