from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

# Create router for ViewSets
router = DefaultRouter()
router.register(r'users', views.UserViewSet, basename='user')
router.register(r'profiles', views.UserProfileViewSet, basename='profile')
router.register(r'activities', views.UserActivityViewSet, basename='activity')

app_name = 'users_ops'

urlpatterns = [
    # ViewSet URLs
    path('', include(router.urls)),
    
    # Authentication endpoints
    path('auth/register/', views.register_user, name='register'),
    path('auth/login/', views.login_user, name='login'),
    path('auth/logout/', views.logout_user, name='logout'),
    path('auth/refresh/', views.refresh_token, name='refresh_token'),
    
    # Profile management
    path('profile/me/', views.my_profile, name='my_profile'),
    path('profile/update/', views.update_profile, name='update_profile'),
    path('profile/upload-image/', views.upload_profile_image, name='upload_profile_image'),
    
    # User stats and activity
    path('users/<uuid:user_id>/', views.get_user_profile, name='get_user_profile'),
    path('users/<uuid:user_id>/stats/', views.user_stats, name='user_stats'),
    path('users/<uuid:user_id>/activity/', views.user_activity, name='user_activity'),
    path('my-activity/', views.my_activity, name='my_activity'),
    
    # Social features
    path('users/<uuid:user_id>/follow/', views.follow_user, name='follow_user'),
    path('users/<uuid:user_id>/unfollow/', views.unfollow_user, name='unfollow_user'),
    
    # Password reset endpoints
    path('auth/request-password-reset/', views.request_password_reset, name='request_password_reset'),
    path('auth/validate-reset-token/', views.validate_reset_token, name='validate_reset_token'),
    path('auth/reset-password/', views.reset_password, name='reset_password'),
]
