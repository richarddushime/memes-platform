#!/bin/bash

# Railway Deployment Script for Memes Web App Backend
echo "🚀 Starting Railway deployment process..."

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI is not installed. Please install it first:"
    echo "npm install -g @railway/cli"
    echo "or visit: https://docs.railway.app/develop/cli"
    exit 1
fi

# Check if user is logged in to Railway
if ! railway whoami &> /dev/null; then
    echo "🔐 Please log in to Railway first:"
    echo "railway login"
    exit 1
fi

echo "✅ Railway CLI is ready"

# Navigate to the backend directory
cd memes_web_app

echo "📦 Installing Python dependencies..."
pip install -r requirements.txt

echo "🗄️ Running database migrations..."
python manage.py makemigrations
python manage.py migrate

echo "📊 Seeding database with initial data..."
python manage.py seed_data

echo "📁 Collecting static files..."
python manage.py collectstatic --noinput

echo "🧪 Running tests..."
python manage.py test

echo "✅ Backend is ready for deployment!"

# Go back to root directory
cd ..

echo "🚀 Deploying to Railway..."
railway up

echo "🎉 Deployment completed!"
echo "Your backend should now be available on Railway!"
echo "Check the Railway dashboard for your deployment URL."
