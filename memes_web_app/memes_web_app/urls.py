"""
URL configuration for memes_web_app project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse, FileResponse
from django.utils import timezone
import os
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
    TokenVerifyView,
)
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi
from drf_yasg.utils import swagger_auto_schema


# Health check endpoint for Railway
def health_check(request):
    try:
        # Simple health check that doesn't require database
        return JsonResponse({
            "status": "healthy",
            "timestamp": timezone.now().isoformat(),
            "version": "1.0.0",
            "service": "memes-web-app-api",
            "database": "checking..."
        })
    except Exception as e:
        return JsonResponse({
            "status": "unhealthy",
            "error": str(e),
            "timestamp": timezone.now().isoformat()
        }, status=500)

# Media serving view
def serve_media(request, path):
    """Serve media files directly"""
    file_path = os.path.join(settings.MEDIA_ROOT, path)
    if os.path.exists(file_path):
        try:
            response = FileResponse(open(file_path, 'rb'))
            # Set appropriate content type
            if path.lower().endswith(('.jpg', '.jpeg')):
                response['Content-Type'] = 'image/jpeg'
            elif path.lower().endswith('.png'):
                response['Content-Type'] = 'image/png'
            elif path.lower().endswith('.gif'):
                response['Content-Type'] = 'image/gif'
            elif path.lower().endswith('.webp'):
                response['Content-Type'] = 'image/webp'
            return response
        except Exception as e:
            return JsonResponse({'error': f'Error serving file: {str(e)}'}, status=500)
    else:
        return JsonResponse({'error': f'File not found: {path}'}, status=404)


# API Documentation setup
schema_view = get_schema_view(
    openapi.Info(
        title="Memes Web App API",
        default_version='v1',
        description="API documentation for the Memes Web Application",
        terms_of_service="https://www.google.com/policies/terms/",
        contact=openapi.Contact(email="contact@memesapp.local"),
        license=openapi.License(name="BSD License"),
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
    patterns=[
        path('api/', include('core.urls')),
        path('api/', include('memes_ops.urls')),
        path('api/', include('users_ops.urls')),
    ],
)

# Initialize urlpatterns
urlpatterns = []

# Serve media files in both development and production
# In production, Railway serves static files, but we need to handle media files
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

urlpatterns += [
    # Health check endpoint for Railway
    path('health/', health_check, name='health_check'),
    path('api/health/', health_check, name='api_health_check'),
    
    # Media serving (custom view for Railway compatibility)
    path('media/<path:path>', serve_media, name='serve_media'),
    

    
    # Django Admin
    path('admin/', admin.site.urls),
    
    # API Documentation
    path('swagger<format>/', schema_view.without_ui(cache_timeout=0), name='schema-json'),
    path('swagger/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
    
    # JWT Authentication endpoints
    path('api/auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/token/verify/', TokenVerifyView.as_view(), name='token_verify'),
    
    # App URLs
    path('api/', include('core.urls', namespace='core')),
    path('api/', include('memes_ops.urls', namespace='memes_ops')),
    path('api/', include('users_ops.urls', namespace='users_ops')),
    
    # Django REST Framework browsable API (for development)
    path('api-auth/', include('rest_framework.urls')),
]

# Serve static files in development
if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    