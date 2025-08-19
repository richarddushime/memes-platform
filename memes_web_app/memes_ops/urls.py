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
    path('memes/<uuid:meme_id>/like/', views.like_meme, name='like_meme'),
    path('memes/<uuid:meme_id>/unlike/', views.unlike_meme, name='unlike_meme'),
    path('memes/<uuid:meme_id>/share/', views.share_meme, name='share_meme'),
    path('memes/<uuid:meme_id>/view/', views.record_view, name='record_view'),
    
    # Analytics endpoints
    path('memes/<uuid:meme_id>/analytics/', views.meme_analytics, name='meme_analytics'),
    path('trending/', views.trending_memes, name='trending_memes'),
    path('popular/', views.popular_memes, name='popular_memes'),
    
    # User specific endpoints
    path('my-memes/', views.user_memes, name='user_memes'),
    path('liked-memes/', views.liked_memes, name='liked_memes'),
    
    # Collection management endpoints
    path('collections/<uuid:collection_id>/memes/', views.collection_memes, name='collection_memes'),
    path('collections/<uuid:collection_id>/memes/<uuid:meme_id>/add/', views.add_meme_to_collection, name='add_meme_to_collection'),
    path('collections/<uuid:collection_id>/memes/<uuid:meme_id>/remove/', views.remove_meme_from_collection, name='remove_meme_from_collection'),
]
