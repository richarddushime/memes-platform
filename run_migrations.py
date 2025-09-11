#!/usr/bin/env python3
"""
Script to run Django migrations on Railway via API
"""
import requests
import json

def run_migrations():
    """Run migrations on Railway deployment"""
    try:
        # First, let's try to run migrations via a management command endpoint
        url = "https://laugh-it-out-memes.up.railway.app/api/run-migration/"
        
        response = requests.post(url, json={})
        
        if response.status_code == 200:
            print("✅ Migrations completed successfully!")
            print("Response:", response.json())
        else:
            print(f"❌ Migration failed with status {response.status_code}")
            print("Response:", response.text)
            
    except Exception as e:
        print(f"❌ Error running migrations: {e}")

if __name__ == "__main__":
    run_migrations()
