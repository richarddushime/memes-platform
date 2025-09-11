from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

# Create router for ViewSets
router = DefaultRouter()
router.register(r'memes', views.MemeViewSet, basename='meme')
router.register(r'collections', views.MemeCollectionViewSet, basename='collection')

app_name = 'memes_ops'

urlpatterns = [
    # ViewSet URLs
    path('', include(router.urls)),
    
    # Custom endpoints
    path('test-admin-operation/', views.test_admin_operation, name='test_admin_operation'),
    path('test-user-permissions/', views.test_user_permissions, name='test_user_permissions'),
    path('test-media-files/', views.test_media_files, name='test_media_files'),
    path('test-image-urls/', views.test_image_urls, name='test_image_urls'),
    path('test-meme-creation/', views.test_meme_creation, name='test_meme_creation'),
    path('memes/<uuid:meme_id>/like/', views.like_meme, name='like_meme'),
    path('memes/<uuid:meme_id>/unlike/', views.unlike_meme, name='unlike_meme'),
    path('memes/<uuid:meme_id>/like-anonymous/', views.like_meme_anonymous, name='like_meme_anonymous'),
    path('memes/<uuid:meme_id>/unlike-anonymous/', views.unlike_meme_anonymous, name='unlike_meme_anonymous'),
    path('memes/<uuid:meme_id>/boost-anonymous/', views.boost_meme_anonymous, name='boost_meme_anonymous'),
    
    # GitHub meme endpoints
    path('github-memes/<str:github_meme_id>/like/', views.like_github_meme, name='like_github_meme'),
    path('github-memes/<str:github_meme_id>/unlike/', views.unlike_github_meme, name='unlike_github_meme'),
    path('github-memes/<str:github_meme_id>/boost/', views.boost_github_meme, name='boost_github_meme'),
    path('github-memes/<str:github_meme_id>/likes/', views.get_github_meme_likes, name='get_github_meme_likes'),
    path('memes/<uuid:meme_id>/share/', views.share_meme, name='share_meme'),
    path('memes/<uuid:meme_id>/view/', views.record_view, name='record_view'),
    
    # Analytics endpoints
    path('memes/<uuid:meme_id>/analytics/', views.meme_analytics, name='meme_analytics'),
    path('trending/', views.trending_memes, name='trending_memes'),
    path('trending-with-github/', views.trending_memes_with_github, name='trending_memes_with_github'),
    path('popular/', views.popular_memes, name='popular_memes'),
    path('popular-with-github/', views.popular_memes_with_github, name='popular_memes_with_github'),
    
    # User specific endpoints
    path('my-memes/', views.user_memes, name='user_memes'),
    path('liked-memes/', views.liked_memes, name='liked_memes'),
    path('liked-memes-with-github/', views.liked_memes_with_github, name='liked_memes_with_github'),
    
    # Collection management endpoints
    path('collections/<uuid:collection_id>/memes/', views.collection_memes, name='collection_memes'),
    path('collections/<uuid:collection_id>/memes/<uuid:meme_id>/add/', views.add_meme_to_collection, name='add_meme_to_collection'),
    path('collections/<uuid:collection_id>/memes/<uuid:meme_id>/remove/', views.remove_meme_from_collection, name='remove_meme_from_collection'),
]
