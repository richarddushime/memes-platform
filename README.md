# MEMES Web Platform

**Memes**🎯 have become a universal language that helps create moments of joy and shared cultural commentary, especially among developers and tech enthusiasts. This Application aims to harness this cultural phenomenon by providing a web-based platform where users can generate, store, and share memes. This platform not only promotes creativity but also serves as a repository for community-driven content, enabling contributions that enrich the meme ecosystem.

Welcome to – a fun and interactive platform for sharing and discovering memes! 🎭🔥  

✅ Upload and share memes 📤  
✅ Browse trending and latest memes 🏆  
✅ Like, comment, and share memes ❤️💬  

<img src="docs/images/why-so-serious.png" alt="Contribution Guide">

# Quick Start

##  Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Vercel        │    │   Django        │    │   PostgreSQL    │
│   (Frontend)    │◄──►│   Backend       │◄──►│   Database      │
│   Next.js       │    │   (Railway)     │    │   (Railway)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Prerequisites
- Python 3.8+
- Node.js 16+
- pnpm or yarn

### Running the Application

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd memes-web-app
   ```

2. **Start both servers with one command**
   ```bash
   ./start-app
   ```

   This will:
   - ✅ Check and install Python dependencies
   - ✅ Check and install Node.js dependencies
   - ✅ Start Django backend on http://localhost:8000
   - ✅ Start Next.js frontend on http://localhost:3000
   - ✅ Show live logs from both servers

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000/api/
   - Admin Panel: http://localhost:8000/admin/
   - API Documentation: http://localhost:8000/swagger/

### Manual Setup (Alternative)

If you prefer to run servers separately:

**Backend (Django)**
```bash
cd memes_web_app
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver
```

**Frontend (Next.js)**
```bash
cd frontend
pnpm install
pnpm run dev
```

##  Contributing 

We ❤️ contributions! Follow our [CONTRIBUTING guidelines](/docs/contributing.md) to get started.

## License

This project is licensed under the [MIT License](LICENSE).
