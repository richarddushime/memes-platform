# Memes Web App - Frontend

A modern, responsive web application for creating, sharing, and discovering memes. Built with Next.js 14, TypeScript, and Tailwind CSS.

## 🏗️ Project Structure

```
frontend/
├── app/
│   ├── ui/
│   │   ├── common/           # Shared UI components
│   │   │   ├── loading-spinner.tsx
│   │   │   ├── toast.tsx     # Toast notification system
│   │   │   └── toast-example.tsx
│   │   ├── home/             # Homepage components
│   │   │   ├── featured-memes.tsx
│   │   │   ├── hero-section.tsx
│   │   │   └── stats-section.tsx
│   │   ├── memes/            # Meme-related components
│   │   ├── auth/             # Authentication components
│   │   └── users/            # User-related components
│   ├── lib/                  # Utility functions and API
│   ├── globals.css           # Global styles and design tokens
│   └── layout.tsx            # Root layout with providers
```