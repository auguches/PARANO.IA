#!/bin/bash
# Jelti 💪🔥 - Quick Setup Script
# Run: chmod +x setup.sh && ./setup.sh

set -e

echo "💪🔥 Setting up Jelti..."
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is required. Install it from https://nodejs.org"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js 18+ required. You have $(node -v)"
  exit 1
fi

echo "✅ Node.js $(node -v)"

# Create .env if not exists
if [ ! -f server/.env ]; then
  cp server/.env.example server/.env
  echo "📝 Created server/.env from .env.example"
  echo "   ⚠️  Edit server/.env with your API keys before running!"
else
  echo "✅ server/.env already exists"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit server/.env with your API keys"
echo "  2. Run the Supabase schema: supabase/schema.sql"
echo "  3. Create a 'photos' storage bucket in Supabase (public)"
echo "  4. Run: npm run dev"
echo ""
echo "💪🔥 Jelti is ready!"
