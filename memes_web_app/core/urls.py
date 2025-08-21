from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

# Create router for ViewSets
router = DefaultRouter()
router.register(r'templates', views.TemplateViewSet, basename='template')
router.register(r'categories', views.TemplateCategoryViewSet, basename='category')
router.register(r'contributions', views.ContributionViewSet, basename='contribution')
router.register(r'settings', views.AppSettingsViewSet, basename='settings')

app_name = 'core'

urlpatterns = [
    # API Overview
    path('', views.api_overview, name='api_overview'),
    
    # ViewSet URLs
    path('', include(router.urls)),
    
    # Template specific endpoints
    path('templates/featured/', views.featured_templates, name='featured_templates'),
    path('templates/popular/', views.popular_templates, name='popular_templates'),
    path('templates/<uuid:template_id>/use/', views.use_template, name='use_template'),
    
    # Category endpoints
    path('categories/<slug:slug>/templates/', views.templates_by_category, name='templates_by_category'),
    
    # Search endpoints
    path('search/', views.search, name='search'),
    path('search/memes/', views.search_memes, name='search_memes'),
    path('search/templates/', views.search_templates, name='search_templates'),
    path('search/users/', views.search_users, name='search_users'),
    
    # Statistics endpoints
    path('stats/overview/', views.app_stats, name='app_stats'),
    path('stats/trending/', views.trending_stats, name='trending_stats'),
    
    # Content moderation endpoints (admin only)
    path('moderation/flagged-content/', views.flagged_content, name='flagged_content'),
    path('moderation/pending-approval/', views.pending_approval, name='pending_approval'),
    
    # Contact form endpoint
    path('contact/', views.submit_contact_form, name='submit_contact_form'),
]