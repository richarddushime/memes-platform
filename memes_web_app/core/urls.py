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
    path('search/unified/', views.unified_search, name='unified_search'),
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
    
    # GitHub repository submission endpoint
    path('github-submissions/', views.submit_github_repository, name='submit_github_repository'),
    path('github-submissions/list/', views.get_github_submissions, name='get_github_submissions'),
    path('github-submissions/<uuid:submission_id>/update-status/', views.update_github_submission_status, name='update_github_submission_status'),
    path('github-submissions/<uuid:submission_id>/delete/', views.delete_github_submission, name='delete_github_submission'),
    path('github-repositories/', views.get_approved_github_repositories, name='get_approved_github_repositories'),
    
    # Admin user management endpoints
    path('admin/users/', views.get_all_users, name='get_all_users'),
    path('admin/users/<uuid:user_id>/delete/', views.delete_user, name='delete_user'),
    path('admin/users/<uuid:user_id>/update-status/', views.update_user_status, name='update_user_status'),
    
    # Admin meme management endpoints
    path('admin/memes/', views.get_all_memes, name='get_all_memes'),
    path('admin/memes/<uuid:meme_id>/delete/', views.delete_meme, name='delete_meme'),
    path('admin/memes/<uuid:meme_id>/update-status/', views.update_meme_status, name='update_meme_status'),
    path('stats/public/', views.get_public_stats, name='get_public_stats'),
    path('admin/stats/comprehensive/', views.get_comprehensive_stats, name='get_comprehensive_stats'),
    
    # Debug endpoints
    path('debug/memes/', views.debug_memes, name='debug_memes'),
    
    # Data seeding endpoint
    path('seed-data/', views.seed_initial_data, name='seed_initial_data'),
    # Migration endpoint
    path('run-migration/', views.run_migration, name='run_migration'),
]