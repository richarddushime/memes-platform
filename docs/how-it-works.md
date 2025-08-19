# How It Works - Memes Web App

## Overview

The Memes Web App is a full-stack application built with Django (backend) and Next.js (frontend). It allows users to create, share, and discover memes with features like user authentication, meme collections, templates, and social interactions.

## Architecture

```
┌─────────────────┐    HTTP/API    ┌─────────────────┐
│   Frontend      │ ◄────────────► │    Backend      │
│   (Next.js)     │                │   (Django)      │
│   Port: 3000    │                │   Port: 8000    │
└─────────────────┘                └─────────────────┘
         │                                   │
         │                                   │
         ▼                                   ▼
┌─────────────────┐                ┌─────────────────┐
│   Browser       │                │   PostgreSQL    │
│   (Client)      │                │   Database      │
└─────────────────┘                └─────────────────┘
```

## Backend Architecture (Django)

### Project Structure
```
memes_web_app/
├── memes_web_app/          # Main Django project
│   ├── settings.py         # Django configuration
│   ├── urls.py            # Main URL routing
│   └── wsgi.py            # WSGI configuration
├── core/                   # Core app (templates, categories)
├── memes_ops/             # Memes management app
├── users_ops/             # User management app
└── manage.py              # Django management script
```

### Key Django Apps

#### 1. Core App (`core/`)
**Purpose**: Handles templates, categories, and core functionality

**Key Files**:
- `models.py`: Template, TemplateCategory, Contribution, AppSettings models
- `views.py`: Template views, search functionality, statistics
- `serializers.py`: Data serialization for templates and categories
- `urls.py`: URL routing for core endpoints

**Key Models**:
```python
class Template(models.Model):
    template_id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    template_name = models.CharField(max_length=200)
    image = models.ImageField(upload_to='templates/')
    category = models.ForeignKey(TemplateCategory, on_delete=models.CASCADE)
    usage_count = models.IntegerField(default=0)
    is_featured = models.BooleanField(default=False)
```

#### 2. Memes Operations App (`memes_ops/`)
**Purpose**: Handles meme creation, management, and interactions

**Key Files**:
- `models.py`: Meme, MemeLike, MemeShare, MemeView, MemeCollection models
- `views.py`: Meme CRUD operations, like/unlike, share, view tracking
- `serializers.py`: Meme data serialization
- `urls.py`: Meme-related URL routing

**Key Models**:
```python
class Meme(models.Model):
    meme_id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='memes/')
    created_by = models.ForeignKey(User, on_delete=models.CASCADE)
    template = models.ForeignKey(Template, on_delete=models.SET_NULL, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    tags = models.JSONField(default=list)
    category = models.CharField(max_length=100)
```

#### 3. Users Operations App (`users_ops/`)
**Purpose**: Handles user authentication, profiles, and user-related operations

**Key Files**:
- `models.py`: Custom User model, UserProfile, UserActivity
- `views.py`: Authentication views, user management, profile operations
- `serializers.py`: User data serialization
- `urls.py`: User-related URL routing

**Key Models**:
```python
class User(AbstractUser):
    user_id = models.UUIDField(primary_key=True, default=uuid.uuid4)
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=150, blank=True, null=True)
    last_name = models.CharField(max_length=150, blank=True, null=True)
    profile_image = models.ImageField(upload_to='profile_images/', null=True, blank=True)
    is_verified = models.BooleanField(default=False)
```

### Authentication System

**JWT Authentication**:
- Uses `djangorestframework-simplejwt` for token-based authentication
- Access tokens for API requests
- Refresh tokens for token renewal
- Custom user registration and login endpoints

**Key Configuration** (`settings.py`):
```python
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
}

SIMPLE_JWT = {
    'USER_ID_FIELD': 'user_id',
    'USER_ID_CLAIM': 'user_id',
    'AUTH_HEADER_TYPES': ('Bearer',),
}
```

### API Documentation

**Swagger/OpenAPI**:
- Uses `drf-yasg` for automatic API documentation
- Interactive API testing interface at `/swagger/`
- Automatic schema generation from Django views and serializers

**Key Configuration**:
```python
INSTALLED_APPS = [
    # ...
    'drf_yasg',
]

# Swagger configuration in urls.py
schema_view = get_schema_view(
    openapi.Info(
        title="Memes Web App API",
        default_version='v1',
        description="API documentation for the Memes Web Application",
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)
```

### Database Design

**PostgreSQL Database**:
- UUID primary keys for all models
- JSON fields for flexible data storage (tags, activity data)
- Foreign key relationships for data integrity
- Indexes on frequently queried fields

**Key Relationships**:
- User → Memes (one-to-many)
- User → Collections (one-to-many)
- Template → Memes (one-to-many)
- Meme → Likes/Shares/Views (one-to-many)

## Frontend Architecture (Next.js)

### Project Structure
```
frontend/
├── app/                    # Next.js 13+ App Router
│   ├── layout.tsx         # Root layout component
│   ├── page.tsx           # Homepage
│   ├── lib/               # Utility libraries
│   │   ├── api.ts         # API client configuration
│   │   └── auth.ts        # Authentication utilities
│   ├── ui/                # Reusable UI components
│   │   ├── navbar.tsx     # Navigation component
│   │   ├── footer.tsx     # Footer component
│   │   └── components/    # Other UI components
│   ├── memes/             # Meme-related pages
│   ├── users/             # User-related pages
│   └── generator/         # Meme generator pages
├── public/                # Static assets
└── package.json           # Dependencies and scripts
```

### Key Components

#### 1. API Client (`app/lib/api.ts`)
**Purpose**: Centralized API communication layer

**Key Features**:
- Automatic JWT token management
- Request/response interceptors
- Error handling
- TypeScript interfaces for type safety

**Key Methods**:
```typescript
class ApiClient {
  // Authentication
  async login(credentials: LoginCredentials): Promise<AuthResponse>
  async register(userData: RegisterData): Promise<AuthResponse>
  async refreshToken(): Promise<AuthTokens>
  async logout(): Promise<void>

  // Memes
  async getMemes(params?: QueryParams): Promise<MemeResponse>
  async createMeme(memeData: FormData): Promise<Meme>
  async likeMeme(memeId: string): Promise<void>

  // Users
  async getCurrentUser(): Promise<User>
  async updateProfile(profileData: Partial<User>): Promise<User>
}
```

#### 2. Authentication Provider (`app/lib/auth-provider.tsx`)
**Purpose**: Global authentication state management

**Key Features**:
- React Context for global auth state
- Automatic token refresh
- User session persistence
- Protected route handling

#### 3. UI Components (`app/ui/`)
**Purpose**: Reusable UI components

**Key Components**:
- `navbar.tsx`: Navigation with authentication state
- `footer.tsx`: Site footer
- `meme-card.tsx`: Individual meme display
- `meme-grid.tsx`: Grid layout for memes
- `loading-spinner.tsx`: Loading indicators

### State Management

**React Hooks**:
- `useState` for local component state
- `useContext` for global authentication state
- `useEffect` for side effects and API calls

**Authentication State**:
```typescript
interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  loading: boolean;
}
```

### Routing

**Next.js App Router**:
- File-based routing system
- Dynamic routes with parameters
- Layout components for shared UI
- Server-side rendering capabilities

**Key Routes**:
- `/` - Homepage
- `/memes` - Browse memes
- `/memes/[id]` - Individual meme view
- `/users/login` - Login page
- `/users/signup` - Registration page
- `/generator/create` - Meme creation

### Styling

**Tailwind CSS**:
- Utility-first CSS framework
- Responsive design
- Dark mode support
- Custom component styling

**Key Features**:
- Responsive grid layouts
- Hover and focus states
- Animation classes
- Custom color schemes

## Data Flow

### 1. User Authentication Flow
```
1. User enters credentials → Frontend form
2. Frontend sends POST to /api/auth/login/
3. Backend validates credentials → Returns JWT tokens
4. Frontend stores tokens in localStorage
5. Frontend updates auth context
6. User redirected to dashboard
```

### 2. Meme Creation Flow
```
1. User uploads image → Frontend FormData
2. Frontend sends POST to /api/memes/
3. Backend processes image → Saves to database
4. Backend returns meme data
5. Frontend updates UI → Shows new meme
```

### 3. Meme Interaction Flow
```
1. User clicks like → Frontend sends POST to /api/memes/{id}/like/
2. Backend updates like count → Returns updated data
3. Frontend updates UI → Shows new like count
```

## Key Configuration Files

### Backend Configuration

**`memes_web_app/settings.py`**:
```python
# Database configuration
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'memes_db',
        'USER': 'postgres',
        'PASSWORD': 'password',
        'HOST': 'localhost',
        'PORT': '5432',
    }
}

# CORS configuration
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

# Media files configuration
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
```

**`memes_web_app/urls.py`**:
```python
# Main URL configuration
urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('core.urls')),
    path('api/', include('memes_ops.urls')),
    path('api/', include('users_ops.urls')),
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0)),
]
```

### Frontend Configuration

**`frontend/next.config.ts`**:
```typescript
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/api/:path*',
      },
    ];
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  },
};
```

**`frontend/app/lib/api.ts`**:
```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

class ApiClient {
  private baseUrl: string;
  private accessToken: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
    this.accessToken = localStorage.getItem('access_token');
  }
}
```

## Security Features

### Backend Security
- JWT token authentication
- CORS configuration
- Input validation and sanitization
- File upload security
- SQL injection prevention (Django ORM)

### Frontend Security
- HTTPS in production
- XSS prevention (React)
- CSRF protection
- Secure token storage
- Input validation

## Performance Optimizations

### Backend Optimizations
- Database query optimization
- Caching strategies
- Image compression
- Pagination for large datasets
- Lazy loading of related data

### Frontend Optimizations
- Code splitting
- Image optimization
- Lazy loading
- Memoization
- Bundle size optimization

## Development Workflow

### Local Development Setup
1. **Backend**: `cd memes_web_app && python manage.py runserver`
2. **Frontend**: `cd frontend && npm run dev`
3. **Database**: PostgreSQL running on localhost:5432

### API Testing
- Swagger UI: `http://localhost:8000/swagger/`
- Postman collection available
- Frontend API test component

### Database Management
- Django admin: `http://localhost:8000/admin/`
- Migrations: `python manage.py makemigrations && python manage.py migrate`
- Seed data: `python manage.py loaddata initial_data.json`

## Deployment Considerations

### Backend Deployment
- WSGI server (Gunicorn)
- Reverse proxy (Nginx)
- Environment variables
- Static file serving
- Database connection pooling

### Frontend Deployment
- Static file hosting
- CDN for assets
- Environment configuration
- Build optimization
- Caching strategies

## Monitoring and Logging

### Backend Monitoring
- Django debug toolbar
- Database query logging
- Error tracking
- Performance monitoring

### Frontend Monitoring
- Error boundaries
- Performance metrics
- User analytics
- Console logging

This architecture provides a scalable, maintainable, and user-friendly platform for meme creation and sharing with robust authentication, real-time interactions, and comprehensive API documentation.
