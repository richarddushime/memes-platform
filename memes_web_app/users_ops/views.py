from django.contrib.auth import login, logout
from django.contrib.auth import authenticate
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count, Sum
from django.utils import timezone
from django.core.exceptions import ValidationError
from django.core.files.storage import default_storage
from django.core.files.base import ContentFile
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from datetime import timedelta
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from django.utils.crypto import get_random_string
from .models import User, UserProfile, UserActivity, PasswordResetToken
from .serializers import (
    UserRegistrationSerializer, UserLoginSerializer, UserSerializer,
    UserProfileSerializer, UserStatsSerializer, UserActivitySerializer,
    UserUpdateSerializer, ProfileUpdateSerializer, PasswordChangeSerializer,
    PasswordResetRequestSerializer, PasswordResetTokenSerializer, PasswordResetSerializer
)


class UserViewSet(viewsets.ModelViewSet):
    """
    ViewSet for user management
    """
    queryset = User.objects.filter(is_active=True)
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'user_id'
    
    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            permission_classes = [AllowAny]
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]
    
    def get_queryset(self):
        # Check if this is a Swagger schema generation request
        if getattr(self, 'swagger_fake_view', False):
            return User.objects.none()
        
        queryset = User.objects.filter(is_active=True)
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(username__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search)
            )
        return queryset.select_related('profile')
    
    @action(detail=True, methods=['get'])
    def memes(self, request, user_id=None):
        """Get user's memes"""
        user = self.get_object()
        memes = user.memes.filter(status='PUBLISHED', is_approved=True)
        
        # Import here to avoid circular import
        from memes_ops.serializers import MemeListSerializer
        serializer = MemeListSerializer(memes, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def collections(self, request, user_id=None):
        """Get user's public collections"""
        user = self.get_object()
        collections = user.meme_collections.filter(is_public=True)
        
        from memes_ops.serializers import MemeCollectionSerializer
        serializer = MemeCollectionSerializer(collections, many=True, context={'request': request})
        return Response(serializer.data)


class UserProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for user profiles
    """
    queryset = UserProfile.objects.all()
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return UserProfile.objects.filter(user__is_active=True).select_related('user')


class UserActivityViewSet(viewsets.ReadOnlyModelViewSet):
    """
    ViewSet for user activities (read-only)
    """
    queryset = UserActivity.objects.all()
    serializer_class = UserActivitySerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return UserActivity.objects.filter(
            user__is_active=True
        ).select_related('user').order_by('-created_at')


@swagger_auto_schema(
    method='post',
    request_body=openapi.Schema(
        type=openapi.TYPE_OBJECT,
        required=['username', 'email', 'password', 'password_confirm'],
        properties={
            'username': openapi.Schema(type=openapi.TYPE_STRING, description='Username for the new account'),
            'email': openapi.Schema(type=openapi.TYPE_STRING, format=openapi.FORMAT_EMAIL, description='Email address'),
            'password': openapi.Schema(type=openapi.TYPE_STRING, description='Password (min 8 characters)'),
            'password_confirm': openapi.Schema(type=openapi.TYPE_STRING, description='Password confirmation'),
            'profile_image': openapi.Schema(type=openapi.TYPE_FILE, description='Optional profile image'),
        }
    ),
    responses={
        201: openapi.Response(
            description='User registered successfully',
            schema=openapi.Schema(
                type=openapi.TYPE_OBJECT,
                properties={
                    'message': openapi.Schema(type=openapi.TYPE_STRING),
                    'user': openapi.Schema(type=openapi.TYPE_OBJECT),
                    'tokens': openapi.Schema(
                        type=openapi.TYPE_OBJECT,
                        properties={
                            'refresh': openapi.Schema(type=openapi.TYPE_STRING),
                            'access': openapi.Schema(type=openapi.TYPE_STRING),
                        }
                    ),
                }
            )
        ),
        400: openapi.Response(description='Bad request - validation errors'),
    }
)
@api_view(['POST'])
@permission_classes([AllowAny])
def register_user(request):
    """
    Register a new user
    """
    serializer = UserRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        
        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)
        access_token = refresh.access_token
        
        # Log activity
        UserActivity.objects.create(
            user=user,
            activity_type='USER_REGISTERED',
            activity_data={'action': 'user_registered'}
        )
        
        return Response({
            'message': 'User registered successfully',
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(access_token),
            }
        }, status=status.HTTP_201_CREATED)
    else:
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@swagger_auto_schema(
    method='post',
    request_body=openapi.Schema(
        type=openapi.TYPE_OBJECT,
        required=['email', 'password'],
        properties={
            'email': openapi.Schema(type=openapi.TYPE_STRING, format=openapi.FORMAT_EMAIL, description='Email address'),
            'password': openapi.Schema(type=openapi.TYPE_STRING, description='Password'),
        }
    ),
    responses={
        200: openapi.Response(
            description='Login successful',
            schema=openapi.Schema(
                type=openapi.TYPE_OBJECT,
                properties={
                    'message': openapi.Schema(type=openapi.TYPE_STRING),
                    'user': openapi.Schema(type=openapi.TYPE_OBJECT),
                    'tokens': openapi.Schema(
                        type=openapi.TYPE_OBJECT,
                        properties={
                            'refresh': openapi.Schema(type=openapi.TYPE_STRING),
                            'access': openapi.Schema(type=openapi.TYPE_STRING),
                        }
                    ),
                }
            )
        ),
        400: openapi.Response(description='Bad request - invalid credentials'),
    }
)
@api_view(['POST'])
@permission_classes([AllowAny])
def login_user(request):
    """
    Authenticate user and return JWT tokens
    """
    serializer = UserLoginSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        access_token = refresh.access_token

        # Log login activity
        UserActivity.objects.create(
            user=user,
            activity_type='LOGIN',
            activity_data={'action': 'user_logged_in'}
        )

        user_data = UserSerializer(user).data
        
        return Response({
            'message': 'Login successful',
            'user': user_data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(access_token),
            },
            'is_admin': user.is_staff or user.is_superuser
        }, status=status.HTTP_200_OK)
    else:
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@swagger_auto_schema(
    method='post',
    request_body=openapi.Schema(
        type=openapi.TYPE_OBJECT,
        required=['refresh'],
        properties={
            'refresh': openapi.Schema(type=openapi.TYPE_STRING, description='Refresh token to blacklist'),
        }
    ),
    responses={
        200: openapi.Response(description='Logout successful'),
        400: openapi.Response(description='Bad request - invalid token'),
    }
)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_user(request):
    """
    Log out user (blacklist refresh token)
    """
    try:
        refresh_token = request.data.get('refresh')
        token = RefreshToken(refresh_token)
        token.blacklist()
        
        # Log logout activity
        UserActivity.objects.create(
            user=request.user,
            activity_type='LOGOUT',
            activity_data={'action': 'user_logged_out'}
        )
        
        return Response({'message': 'Logout successful'}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

@swagger_auto_schema(
    method='post',
    request_body=openapi.Schema(
        type=openapi.TYPE_OBJECT,
        required=['refresh'],
        properties={
            'refresh': openapi.Schema(type=openapi.TYPE_STRING, description='Refresh token'),
        }
    ),
    responses={
        200: openapi.Response(
            description='Token refreshed successfully',
            schema=openapi.Schema(
                type=openapi.TYPE_OBJECT,
                properties={
                    'access': openapi.Schema(type=openapi.TYPE_STRING),
                }
            )
        ),
        400: openapi.Response(description='Bad request - invalid token'),
    }
)
@api_view(['POST'])
@permission_classes([AllowAny])
def refresh_token(request):
    """
    Refresh JWT access token
    """
    serializer = TokenRefreshSerializer(data=request.data)
    try:
        serializer.is_valid(raise_exception=True)
    except TokenError as e:
        raise InvalidToken(e.args[0])
    
    return Response(serializer.validated_data, status=status.HTTP_200_OK)

# Profile views
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_profile(request):
    """
    Get current user's profile
    """
    user = request.user
    serializer = UserSerializer(user, context={'request': request})
    return Response(serializer.data)

@api_view(['PUT'])
@permission_classes([IsAuthenticated])
def update_profile(request):
    """
    Update user profile information
    """
    user = request.user
    profile = user.profile
    
    user_serializer = UserUpdateSerializer(user, data=request.data, partial=True)
    profile_serializer = ProfileUpdateSerializer(profile, data=request.data, partial=True)
    
    if user_serializer.is_valid() and profile_serializer.is_valid():
        user_serializer.save()
        profile_serializer.save()
        
        # Log activity
        UserActivity.objects.create(
            user=user,
            activity_type='PROFILE_UPDATED',
            activity_data={'action': 'update_profile'}
        )
        
        return Response({
            'message': 'Profile updated successfully',
            'user': UserUpdateSerializer(user).data,
            'profile': ProfileUpdateSerializer(profile).data
        })
    else:
        errors = {}
        if user_serializer.errors:
            errors.update(user_serializer.errors)
        if profile_serializer.errors:
            errors.update(profile_serializer.errors)
        return Response(errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_profile_image(request):
    """
    Upload or update profile image
    """
    user = request.user
    if 'profile_image' not in request.FILES:
        return Response({'error': 'No image provided'}, status=status.HTTP_400_BAD_REQUEST)
    
    image = request.FILES['profile_image']
    
    # Validate image size
    if image.size > 5 * 1024 * 1024:  # 5MB
        return Response({'error': 'Image size exceeds 5MB limit'}, status=status.HTTP_400_BAD_REQUEST)
    
    user.profile_image = image
    user.save()
    
    # Log activity
    UserActivity.objects.create(
        user=user,
        activity_type='PROFILE_IMAGE_UPDATED',
        activity_data={'action': 'upload_profile_image'}
    )
    
    return Response({
        'message': 'Profile image updated successfully',
        'profile_image_url': user.get_profile_image_url()
    })

# Stats and activity views
@api_view(['GET'])
@permission_classes([AllowAny])
def get_user_profile(request, user_id):
    """
    Get public profile for a specific user
    """
    user = get_object_or_404(User, user_id=user_id, is_active=True)
    serializer = UserSerializer(user, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([AllowAny])
def user_stats(request, user_id):
    """
    Get statistics for a specific user
    """
    user = get_object_or_404(User, user_id=user_id, is_active=True)
    
    # Import inside function to avoid circular imports
    from memes_ops.models import Meme, MemeCollection
    from core.models import Template
    
    # Calculate stats
    stats = {
        'total_memes': Meme.objects.filter(created_by=user, status='PUBLISHED', is_approved=True).count(),
        'total_likes': Meme.objects.filter(created_by=user, status='PUBLISHED', is_approved=True).aggregate(total=Sum('likes'))['total'] or 0,
        'total_shares': Meme.objects.filter(created_by=user, status='PUBLISHED', is_approved=True).aggregate(total=Sum('shares'))['total'] or 0,
        'total_views': Meme.objects.filter(created_by=user, status='PUBLISHED', is_approved=True).aggregate(total=Sum('views'))['total'] or 0,
        'total_collections': MemeCollection.objects.filter(user=user, is_public=True).count(),
        'total_templates_submitted': Template.objects.filter(submitted_by=user, is_active=True).count(),
        'join_date': user.created_at,
    }
    
    # Add most liked meme
    most_liked_meme = Meme.objects.filter(created_by=user).order_by('-likes').first()
    stats['most_liked_meme'] = {
        'id': str(most_liked_meme.meme_id) if most_liked_meme else None,
        'title': most_liked_meme.title if most_liked_meme else None,
        'likes_count': most_liked_meme.likes if most_liked_meme else 0,
    } if most_liked_meme else None
    
    # Add most viewed meme
    most_viewed_meme = Meme.objects.filter(created_by=user).order_by('-views').first()
    stats['most_viewed_meme'] = {
        'id': str(most_viewed_meme.meme_id) if most_viewed_meme else None,
        'title': most_viewed_meme.title if most_viewed_meme else None,
        'views_count': most_viewed_meme.views if most_viewed_meme else 0,
    } if most_viewed_meme else None
    
    # Recent activity (last 7 days)
    recent_activity = UserActivity.objects.filter(
        user=user,
        created_at__gte=timezone.now() - timedelta(days=7))
    stats['recent_activity_count'] = recent_activity.count()
    
    serializer = UserStatsSerializer(stats)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([AllowAny])
def user_activity(request, user_id):
    """
    Get activity for a specific user
    """
    user = get_object_or_404(User, user_id=user_id, is_active=True)
    activities = UserActivity.objects.filter(user=user).order_by('-created_at')
    serializer = UserActivitySerializer(activities, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_activity(request):
    """
    Get current user's activity
    """
    activities = UserActivity.objects.filter(user=request.user).order_by('-created_at')
    serializer = UserActivitySerializer(activities, many=True)
    return Response(serializer.data)

# Social features
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def follow_user(request, user_id):
    """
    Follow another user
    """
    current_user = request.user
    target_user = get_object_or_404(User, user_id=user_id, is_active=True)
    
    if current_user == target_user:
        return Response({'error': 'You cannot follow yourself'}, status=status.HTTP_400_BAD_REQUEST)
    
    if current_user.following.filter(user_id=target_user.user_id).exists():
        return Response({'error': 'You are already following this user'}, status=status.HTTP_400_BAD_REQUEST)
    
    current_user.following.add(target_user)
    
    # Log activity
    UserActivity.objects.create(
        user=current_user,
        activity_type='FOLLOW',
        activity_data={'target_user_id': str(target_user.user_id)}
    )
    
    return Response({
        'message': f'You are now following {target_user.username}',
        'follower_count': target_user.followers.count()
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def unfollow_user(request, user_id):
    """
    Unfollow a user
    """
    current_user = request.user
    target_user = get_object_or_404(User, user_id=user_id, is_active=True)
    
    if not current_user.following.filter(user_id=target_user.user_id).exists():
        return Response({'error': 'You are not following this user'}, status=status.HTTP_400_BAD_REQUEST)
    
    current_user.following.remove(target_user)
    
    # Log activity
    UserActivity.objects.create(
        user=current_user,
        activity_type='UNFOLLOW',
        activity_data={'target_user_id': str(target_user.user_id)}
    )
    
    return Response({
        'message': f'You have unfollowed {target_user.username}',
        'follower_count': target_user.followers.count()
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def request_password_reset(request):
    """Request a password reset for a user"""
    serializer = PasswordResetRequestSerializer(data=request.data)
    if serializer.is_valid():
        email = serializer.validated_data['email']
        user = User.objects.get(email=email)
        
        # Generate a secure token
        token = get_random_string(64)
        expires_at = timezone.now() + timedelta(hours=24)  # Token expires in 24 hours
        
        # Create or update the reset token
        reset_token, created = PasswordResetToken.objects.get_or_create(
            user=user,
            defaults={
                'token': token,
                'expires_at': expires_at
            }
        )
        
        if not created:
            # Update existing token
            reset_token.token = token
            reset_token.expires_at = expires_at
            reset_token.is_used = False
            reset_token.save()
        
        # Log the activity
        UserActivity.objects.create(
            user=user,
            activity_type='PASSWORD_RESET_REQUESTED',
            activity_data={'action': 'password_reset_requested'}
        )
        
        # In a real application, you would send an email here
        # For development, we'll return the token in the response
        reset_url = f"http://localhost:3000/users/reset-password?token={token}"
        
        return Response({
            'message': 'Password reset email sent successfully.',
            'success': True,
            'reset_url': reset_url  # Remove this in production
        }, status=status.HTTP_200_OK)
    else:
        return Response({
            'message': 'Please correct the errors below.',
            'errors': serializer.errors,
            'success': False
        }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def validate_reset_token(request):
    """Validate a password reset token"""
    serializer = PasswordResetTokenSerializer(data=request.data)
    if serializer.is_valid():
        token = serializer.validated_data['token']
        reset_token = PasswordResetToken.objects.get(token=token)
        
        return Response({
            'message': 'Token is valid.',
            'success': True,
            'user_email': reset_token.user.email
        }, status=status.HTTP_200_OK)
    else:
        return Response({
            'message': 'Invalid or expired token.',
            'errors': serializer.errors,
            'success': False
        }, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password(request):
    """Reset password using a valid token"""
    serializer = PasswordResetSerializer(data=request.data)
    if serializer.is_valid():
        token = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']
        
        reset_token = PasswordResetToken.objects.get(token=token)
        user = reset_token.user
        
        # Update the user's password
        user.set_password(new_password)
        user.save()
        
        # Mark the token as used
        reset_token.is_used = True
        reset_token.save()
        
        # Log the activity
        UserActivity.objects.create(
            user=user,
            activity_type='PASSWORD_RESET_COMPLETED',
            activity_data={'action': 'password_reset_completed'}
        )
        
        return Response({
            'message': 'Password reset successfully.',
            'success': True
        }, status=status.HTTP_200_OK)
    else:
        return Response({
            'message': 'Please correct the errors below.',
            'errors': serializer.errors,
            'success': False
        }, status=status.HTTP_400_BAD_REQUEST)
