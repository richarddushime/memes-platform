#!/bin/bash

# Railway Deployment Script for Memes Web App
# This script helps you deploy your Django backend to Railway

echo "🚀 Starting Railway deployment for Memes Web App..."

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI is not installed. Installing..."
    npm install -g @railway/cli
fi

# Check if user is logged in to Railway
if ! railway whoami &> /dev/null; then
    echo "🔐 Please login to Railway..."
    railway login
fi

# Check if project is linked
if ! railway status &> /dev/null; then
    echo "🔗 Linking project to Railway..."
    railway link
fi

echo "📝 Current Railway configuration:"
echo "----------------------------------------"
echo "Project: $(railway status | grep 'Project' | cut -d' ' -f2)"
echo "Service: $(railway status | grep 'Service' | cut -d' ' -f2)"
echo "----------------------------------------"

# Ask user to update railway.toml with database details
echo ""
echo "⚠️  IMPORTANT: Please update railway.toml with your database details:"
echo "   - DB_NAME"
echo "   - DB_USER" 
echo "   - DB_PASSWORD"
echo "   - DB_HOST"
echo "   - DB_PORT"
echo "   - SECRET_KEY (generate a secure one)"
echo "   - CORS_ALLOWED_ORIGINS (your frontend URL)"
echo ""

read -p "Have you updated railway.toml with your database details? (y/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Please update railway.toml first and run this script again."
    exit 1
fi

# Deploy to Railway
echo "🚀 Deploying to Railway..."
railway up

echo ""
echo "✅ Deployment completed!"
echo ""
echo "🔗 Your Railway app URLs:"
echo "   - Main app: https://$(railway status | grep 'Domain' | cut -d' ' -f2)"
echo "   - Health check: https://$(railway status | grep 'Domain' | cut -d' ' -f2)/health/"
echo "   - Admin panel: https://$(railway status | grep 'Domain' | cut -d' ' -f2)/admin/"
echo "   - API docs: https://$(railway status | grep 'Domain' | cut -d' ' -f2)/swagger/"
echo ""
echo "📊 View logs: railway logs"
echo "🔧 Open shell: railway shell"
echo "📈 View metrics: railway status"
echo ""
echo "🎉 Your Django backend is now live on Railway!"
