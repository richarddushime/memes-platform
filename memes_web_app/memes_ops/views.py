from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.generics import get_object_or_404
from django.db.models import Count, Q, F
from django.utils import timezone
from datetime import timedelta
from django.db import models
from drf_yasg.utils import swagger_auto_schema
from drf_yasg import openapi
from .models import Meme, MemeLike, AnonymousMemeLike, GitHubMemeLike, MemeShare, MemeView, MemeCollection, MemeCollectionItem
from .serializers import (
    MemeSerializer,
    MemeCreateSerializer,
    MemeListSerializer,
    MemeLikeSerializer,
    MemeShareSerializer,
    MemeAnalyticsSerializer,
    MemeCollectionSerializer,
    MemeCollectionItemSerializer,
    TrendingMemeSerializer,
    MemeStatsSerializer,
    MemeUpdateSerializer
)
from users_ops.models import UserProfile

class MemeViewSet(viewsets.ModelViewSet):
    """
    API endpoint for memes
    """
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        # Check if this is a Swagger schema generation request
        if getattr(self, 'swagger_fake_view', False):
            return Meme.objects.none()
        
        # Show all published memes (approved or not) - make them public by default
        queryset = Meme.objects.filter(status='PUBLISHED')
        
        # Filter by category if provided
        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category=category)
            
        # Filter by tag if provided
        tag = self.request.query_params.get('tag')
        if tag:
            queryset = queryset.filter(tags__contains=[tag])
            
        return queryset.order_by('-created_at')

    def get_serializer_class(self):
        if self.action == 'create':
            return MemeCreateSerializer
        elif self.action == 'list':
            return MemeListSerializer
        elif self.action in ['update', 'partial_update']:
            return MemeUpdateSerializer
        return MemeSerializer

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        # Record view when retrieving a meme
        meme = self.get_object()
        MemeView.record_view(meme, request)
        return super().retrieve(request, *args, **kwargs)

class MemeCollectionViewSet(viewsets.ModelViewSet):
    """
    API endpoint for meme collections
    """
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        # Check if this is a Swagger schema generation request
        if getattr(self, 'swagger_fake_view', False):
            return MemeCollection.objects.none()
        
        # Show public collections or user's own collections
        if self.request.user.is_authenticated:
            return MemeCollection.objects.filter(
                Q(is_public=True) | Q(user=self.request.user)
            ).order_by('-created_at')
        else:
            return MemeCollection.objects.filter(is_public=True).order_by('-created_at')

    def get_serializer_class(self):
        return MemeCollectionSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

@api_view(['GET', 'POST'])
@permission_classes([permissions.IsAuthenticated])
def test_admin_operation(request):
    """Test endpoint to test admin operations"""
    try:
        user = request.user
        
        # Check if user is admin
        if not (user.is_staff or user.is_superuser):
            return Response({
                'success': False,
                'error': 'Admin access required'
            }, status=403)
        
        # Get a meme to test with
        from memes_ops.models import Meme
        test_meme = Meme.objects.filter(status='PUBLISHED').first()
        
        if not test_meme:
            return Response({
                'success': False,
                'error': 'No memes found to test with'
            }, status=404)
        
        operation = request.data.get('operation', 'read')
        
        if operation == 'read':
            return Response({
                'success': True,
                'message': 'Admin read operation successful',
                'test_meme': {
                    'id': str(test_meme.meme_id),
                    'title': test_meme.title,
                    'is_approved': test_meme.is_approved,
                    'is_featured': test_meme.is_featured,
                    'status': test_meme.status
                }
            })
        
        elif operation == 'update':
            # Test updating the meme
            old_approved = test_meme.is_approved
            test_meme.is_approved = not old_approved
            test_meme.save()
            
            # Revert the change
            test_meme.is_approved = old_approved
            test_meme.save()
            
            return Response({
                'success': True,
                'message': 'Admin update operation successful',
                'test_meme_id': str(test_meme.meme_id)
            })
        
        else:
            return Response({
                'success': False,
                'error': 'Invalid operation. Use "read" or "update"'
            }, status=400)
        
    except Exception as e:
        import traceback
        return Response({
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def test_user_permissions(request):
    """Test endpoint to check user permissions"""
    try:
        user = request.user
        return Response({
            'success': True,
            'user_info': {
                'user_id': str(user.user_id),
                'username': user.username,
                'email': user.email,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
                'is_active': user.is_active,
                'is_authenticated': user.is_authenticated,
            },
            'permissions': {
                'can_delete_memes': user.is_staff or user.is_superuser,
                'can_edit_memes': user.is_staff or user.is_superuser,
                'can_approve_memes': user.is_staff or user.is_superuser,
            }
        })
        
    except Exception as e:
        import traceback
        return Response({
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def test_media_files(request):
    """Test endpoint to check media file availability"""
    try:
        import os
        from django.conf import settings
        
        media_root = settings.MEDIA_ROOT
        memes_dir = os.path.join(media_root, 'memes')
        
        files_info = []
        if os.path.exists(memes_dir):
            for filename in os.listdir(memes_dir):
                if filename.lower().endswith(('.jpg', '.jpeg', '.png', '.gif', '.webp')):
                    file_path = os.path.join(memes_dir, filename)
                    file_size = os.path.getsize(file_path) if os.path.exists(file_path) else 0
                    files_info.append({
                        'filename': filename,
                        'size': file_size,
                        'exists': os.path.exists(file_path)
                    })
        
        return Response({
            'success': True,
            'media_root': str(media_root),
            'memes_dir': str(memes_dir),
            'memes_dir_exists': os.path.exists(memes_dir),
            'files': files_info,
            'total_files': len(files_info)
        })
        
    except Exception as e:
        import traceback
        return Response({
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def test_image_urls(request):
    """Test endpoint to check image URL generation"""
    try:
        from memes_ops.models import Meme
        
        # Get a few memes with images
        memes_with_images = Meme.objects.filter(image__isnull=False)[:3]
        
        results = []
        for meme in memes_with_images:
            results.append({
                'meme_id': str(meme.meme_id),
                'title': meme.title,
                'image_url': meme.get_image_url(),
                'image_field': str(meme.image) if meme.image else None,
                'image_url_field': meme.image_url,
            })
        
        return Response({
            'success': True,
            'memes': results,
            'total_memes_with_images': Meme.objects.filter(image__isnull=False).count()
        })
        
    except Exception as e:
        import traceback
        return Response({
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def test_meme_creation(request):
    """Test endpoint to debug meme creation issues"""
    try:
        from memes_ops.models import Meme
        from memes_ops.serializers import MemeCreateSerializer
        
        # Test basic data
        test_data = {
            'title': f'Test Meme {timezone.now().timestamp()}',
            'description': 'Test description',
            'status': 'PUBLISHED',
            'category': 'test',
            'tags': '["test"]'
        }
        
        # Create a test meme without image
        meme = Meme.objects.create(
            title=test_data['title'],
            description=test_data['description'],
            status=test_data['status'],
            category=test_data['category'],
            tags=['test'],
            created_by=request.user,
            image_url='https://via.placeholder.com/300x200'  # Use placeholder image
        )
        
        return Response({
            'success': True,
            'message': 'Test meme created successfully',
            'meme_id': str(meme.meme_id),
            'title': meme.title
        })
        
    except Exception as e:
        import traceback
        return Response({
            'success': False,
            'error': str(e),
            'traceback': traceback.format_exc()
        }, status=500)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def like_meme(request, meme_id):
    """Like a meme (authenticated users)"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    user = request.user
    
    # Check if already liked
    if MemeLike.objects.filter(meme=meme, user=user).exists():
        return Response(
            {"detail": "You already liked this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create like
    MemeLike.objects.create(meme=meme, user=user)
    meme.increment_likes()
    
    return Response({"detail": "Meme liked successfully"}, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def like_meme_anonymous(request, meme_id):
    """Like a meme (anonymous users)"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Check if already liked or boosted by this anonymous user
    if AnonymousMemeLike.objects.filter(meme=meme).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    ).exists():
        return Response(
            {"detail": "You have already liked or boosted this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create anonymous like
    AnonymousMemeLike.objects.create(meme=meme, anonymous_id=anonymous_id)
    meme.increment_likes()
    
    return Response({"detail": "Meme liked successfully"}, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def unlike_meme(request, meme_id):
    """Unlike a meme (authenticated users)"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    user = request.user
    
    # Find and delete like
    like = MemeLike.objects.filter(meme=meme, user=user).first()
    if not like:
        return Response(
            {"detail": "You haven't liked this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    like.delete()
    meme.decrement_likes()
    
    return Response({"detail": "Meme unliked successfully"}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def unlike_meme_anonymous(request, meme_id):
    """Unlike a meme (anonymous users)"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Find and delete all anonymous likes (regular and boost entries)
    likes = AnonymousMemeLike.objects.filter(meme=meme).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    )
    
    if not likes.exists():
        return Response(
            {"detail": "You haven't liked this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Delete all likes from this user
    deleted_count = likes.count()
    likes.delete()
    
    # Update meme like count
    meme.likes = max(0, meme.likes - deleted_count)
    meme.save(update_fields=['likes'])
    
    return Response({"detail": "Meme unliked successfully"}, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def boost_meme_anonymous(request, meme_id):
    """Boost a meme with 10 likes (anonymous users)"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Check if already liked or boosted by this anonymous user
    if AnonymousMemeLike.objects.filter(meme=meme).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    ).exists():
        return Response(
            {"detail": "You have already liked or boosted this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create 10 anonymous meme likes for boost
    boost_likes = []
    for i in range(10):
        boost_likes.append(AnonymousMemeLike(
            meme=meme,
            anonymous_id=f"{anonymous_id}_boost_{i}"
        ))
    
    AnonymousMemeLike.objects.bulk_create(boost_likes)
    
    # Update meme like count
    meme.likes += 10
    meme.save(update_fields=['likes'])
    
    return Response({
        "detail": "Meme boosted with 10 likes!",
        "new_like_count": meme.likes
    }, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def like_github_meme(request, github_meme_id):
    """Like a GitHub meme (anonymous users)"""
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Get meme data from request body
    github_meme_title = request.data.get('title', 'GitHub Meme')
    github_meme_url = request.data.get('url', '')
    repository_owner = request.data.get('repository_owner', '')
    
    # Validate that we have a proper image URL
    if not github_meme_url or github_meme_url.strip() == '':
        return Response(
            {"detail": "Image URL is required for GitHub memes"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check if already liked or boosted by this anonymous user
    if GitHubMemeLike.objects.filter(
        github_meme_id=github_meme_id
    ).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    ).exists():
        return Response(
            {"detail": "You already liked this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create GitHub meme like
    GitHubMemeLike.objects.create(
        github_meme_id=github_meme_id,
        github_meme_title=github_meme_title,
        github_meme_url=github_meme_url,
        repository_owner=repository_owner,
        anonymous_id=anonymous_id
    )
    
    return Response({"detail": "GitHub meme liked successfully"}, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def unlike_github_meme(request, github_meme_id):
    """Unlike a GitHub meme (anonymous users)"""
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Find and delete all GitHub meme likes (regular and boost entries)
    likes = GitHubMemeLike.objects.filter(
        github_meme_id=github_meme_id
    ).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    )
    
    if not likes.exists():
        return Response(
            {"detail": "You haven't liked this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Delete all likes from this user
    deleted_count = likes.count()
    likes.delete()
    
    return Response({
        "detail": f"GitHub meme unliked successfully ({deleted_count} like{'s' if deleted_count != 1 else ''} removed)"
    }, status=status.HTTP_200_OK)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def boost_github_meme(request, github_meme_id):
    """
    Boost a GitHub meme with 10 likes (anonymous users)
    """
    # Get client IP and user agent for anonymous identification
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    
    # Create a simple identifier for anonymous users
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Get meme data from request body
    github_meme_title = request.data.get('title', 'GitHub Meme')
    github_meme_url = request.data.get('url', '')
    repository_owner = request.data.get('repository_owner', '')
    
    # Validate that we have a proper image URL
    if not github_meme_url or github_meme_url.strip() == '':
        return Response(
            {"detail": "Image URL is required for GitHub memes"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Check if already liked or boosted by this anonymous user
    if GitHubMemeLike.objects.filter(
        github_meme_id=github_meme_id
    ).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    ).exists():
        return Response(
            {"detail": "You have already liked or boosted this meme"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Create 10 GitHub meme likes for boost
    boost_likes = []
    for i in range(10):
        boost_likes.append(GitHubMemeLike(
            github_meme_id=github_meme_id,
            github_meme_title=github_meme_title,
            github_meme_url=github_meme_url,
            repository_owner=repository_owner,
            anonymous_id=f"{anonymous_id}_boost_{i}"
        ))
    
    GitHubMemeLike.objects.bulk_create(boost_likes)
    
    return Response({"detail": "GitHub meme boosted with 10 likes successfully"}, status=status.HTTP_201_CREATED)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_github_meme_likes(request, github_meme_id):
    """Get like count for a GitHub meme"""
    like_count = GitHubMemeLike.objects.filter(github_meme_id=github_meme_id).count()
    
    # Check if current user has liked this meme
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    # Check for both regular likes and boost likes (which have _boost_ in the anonymous_id)
    is_liked = GitHubMemeLike.objects.filter(
        github_meme_id=github_meme_id
    ).filter(
        Q(anonymous_id=anonymous_id) | 
        Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
    ).exists()
    
    return Response({
        'like_count': like_count,
        'is_liked_by_user': is_liked
    })

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def share_meme(request, meme_id):
    """Share a meme"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    platform = request.data.get('platform', 'web')
    
    # Create share record
    share = MemeShare.objects.create(
        meme=meme,
        user=request.user,
        platform=platform
    )
    
    # Record share in meme
    meme.increment_shares()
    
    # Return share data
    serializer = MemeShareSerializer(share)
    return Response(serializer.data, status=status.HTTP_201_CREATED)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def record_view(request, meme_id):
    """Record a view of a meme"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Create view record
    MemeView.record_view(meme, request)
    
    return Response({"detail": "View recorded"}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def meme_analytics(request, meme_id):
    """Get analytics for a specific meme"""
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Check if user owns the meme
    if meme.created_by != request.user and not request.user.is_staff:
        return Response(
            {"detail": "You don't have permission to view these analytics"},
            status=status.HTTP_403_FORBIDDEN
        )
    
    # Generate analytics data (simplified example)
    analytics_data = {
        'total_views': meme.views,
        'total_likes': meme.likes,
        'total_shares': meme.shares,
        'total_downloads': meme.downloads,
        'daily_views': MemeView.get_daily_views(meme),
        'top_share_platforms': MemeShare.get_top_platforms(meme),
        'viewer_demographics': MemeView.get_demographics(meme),
        'performance_score': meme.get_performance_score()
    }
    
    serializer = MemeAnalyticsSerializer(analytics_data)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def trending_memes(request):
    """Get trending memes (local memes only)"""
    # Get memes from the last 7 days ordered by engagement
    cutoff = timezone.now() - timedelta(days=7)
    memes = Meme.objects.filter(
        created_at__gte=cutoff,
        is_approved=True,
        status='PUBLISHED'
    ).annotate(
        engagement=F('likes') + F('shares') * 2 + F('views') * 0.1
    ).order_by('-engagement')[:20]
    
    # Calculate trend metrics
    trending_data = []
    for meme in memes:
        trend_score = meme.get_performance_score()
        growth_rate = meme.get_growth_rate()
        
        trending_data.append({
            'meme': meme,
            'trend_score': trend_score,
            'growth_rate': growth_rate,
            'time_period': '7 days'
        })
    
    serializer = TrendingMemeSerializer(trending_data, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def trending_memes_with_github(request):
    """Get trending memes including GitHub memes"""
    # Get local memes from the last 7 days ordered by engagement
    cutoff = timezone.now() - timedelta(days=7)
    local_memes = Meme.objects.filter(
        created_at__gte=cutoff,
        is_approved=True,
        status='PUBLISHED'
    ).annotate(
        engagement=F('likes') + F('shares') * 2 + F('views') * 0.1
    ).order_by('-engagement')[:15]  # Get fewer local memes to make room for GitHub memes
    
    # Get trending GitHub memes (from the last 7 days)
    github_cutoff = timezone.now() - timedelta(days=7)
    trending_github_memes = GitHubMemeLike.objects.filter(
        created_at__gte=github_cutoff
    ).values('github_meme_id', 'github_meme_title', 'github_meme_url', 'repository_owner').annotate(
        like_count=Count('id')
    ).order_by('-like_count')[:5]  # Get top 5 trending GitHub memes
    
    # Combine and format the data
    trending_data = []
    
    # Add local memes
    for meme in local_memes:
        trend_score = meme.get_performance_score()
        growth_rate = meme.get_growth_rate()
        
        # Serialize the meme object
        meme_serializer = MemeListSerializer(meme, context={'request': request})
        meme_data = meme_serializer.data
        
        # Format for frontend MixedMeme interface
        trending_data.append({
            'id': str(meme_data['meme_id']),
            'title': meme_data['title'],
            'image_url': meme_data.get('image_url', ''),
            'source': 'local',
            'like_count': meme_data.get('likes', 0),
            'is_liked_by_user': meme_data.get('is_liked_by_user', False),
            'created_at': meme_data['created_at'],
            'created_by_username': meme_data.get('created_by', {}).get('username', '') if isinstance(meme_data.get('created_by'), dict) else '',
            'created_by_profile_image': meme_data.get('created_by', {}).get('profile_image_url', '') if isinstance(meme_data.get('created_by'), dict) else '',
            'originalMeme': meme_data,  # Keep original data for reference
            'trend_score': trend_score,
            'growth_rate': growth_rate,
            'time_period': '7 days'
        })
    
    # Add GitHub memes
    for github_meme in trending_github_memes:
        # Get like status for this GitHub meme
        client_ip = request.META.get('REMOTE_ADDR', '')
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
        is_liked = GitHubMemeLike.objects.filter(
            github_meme_id=github_meme['github_meme_id']
        ).filter(
            Q(anonymous_id=anonymous_id) | 
            Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
        ).exists()
        
        trending_data.append({
            'id': github_meme['github_meme_id'],
            'title': github_meme['github_meme_title'],
            'image_url': github_meme['github_meme_url'],
            'source': 'github',
            'like_count': github_meme['like_count'],
            'is_liked_by_user': is_liked,
            'created_at': github_cutoff.isoformat(),  # Convert to ISO string
            'created_by_username': github_meme.get('repository_owner', 'GitHub'),
            'created_by_profile_image': '',
            'githubMeme': {
                'github_meme_id': github_meme['github_meme_id'],
                'title': github_meme['github_meme_title'],
                'url': github_meme['github_meme_url'],
                'download_url': github_meme['github_meme_url'],
                'repository_owner': github_meme.get('repository_owner', 'GitHub')
            },
            'trend_score': github_meme['like_count'] * 0.5,  # Simplified scoring
            'growth_rate': 0,
            'time_period': '7 days'
        })
    
    # Sort by trend score
    trending_data.sort(key=lambda x: x['trend_score'], reverse=True)
    
    return Response(trending_data[:20])  # Return top 20

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def popular_memes(request):
    """Get popular memes (all-time, local memes only)"""
    memes = Meme.objects.filter(
        is_approved=True,
        status='PUBLISHED'
    ).annotate(
        popularity=F('likes') + F('shares') * 0.5 + F('views') * 0.1
    ).order_by('-popularity')[:20]
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def popular_memes_with_github(request):
    """Get popular memes including GitHub memes (all-time)"""
    # Get popular local memes
    local_memes = Meme.objects.filter(
        is_approved=True,
        status='PUBLISHED'
    ).annotate(
        popularity=F('likes') + F('shares') * 0.5 + F('views') * 0.1
    ).order_by('-popularity')[:15]  # Get fewer local memes to make room for GitHub memes
    
    # Get popular GitHub memes (all-time)
    popular_github_memes = GitHubMemeLike.objects.values(
        'github_meme_id', 'github_meme_title', 'github_meme_url', 'repository_owner'
    ).annotate(
        like_count=Count('id')
    ).order_by('-like_count')[:5]  # Get top 5 popular GitHub memes
    
    # Combine and format the data
    popular_data = []
    
    # Add local memes
    for meme in local_memes:
        # Serialize the meme object
        meme_serializer = MemeListSerializer(meme, context={'request': request})
        meme_data = meme_serializer.data
        
        # Format for frontend MixedMeme interface
        popular_data.append({
            'id': str(meme_data['meme_id']),
            'title': meme_data['title'],
            'image_url': meme_data.get('image_url', ''),
            'source': 'local',
            'like_count': meme_data.get('likes', 0),
            'is_liked_by_user': meme_data.get('is_liked_by_user', False),
            'created_at': meme_data['created_at'],
            'created_by_username': meme_data.get('created_by', {}).get('username', '') if isinstance(meme_data.get('created_by'), dict) else '',
            'created_by_profile_image': meme_data.get('created_by', {}).get('profile_image_url', '') if isinstance(meme_data.get('created_by'), dict) else '',
            'originalMeme': meme_data,  # Keep original data for reference
            'popularity': meme.likes + meme.shares * 0.5 + meme.views * 0.1
        })
    
    # Add GitHub memes
    for github_meme in popular_github_memes:
        # Get like status for this GitHub meme
        client_ip = request.META.get('REMOTE_ADDR', '')
        user_agent = request.META.get('HTTP_USER_AGENT', '')
        anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
        is_liked = GitHubMemeLike.objects.filter(
            github_meme_id=github_meme['github_meme_id']
        ).filter(
            Q(anonymous_id=anonymous_id) | 
            Q(anonymous_id__startswith=f"{anonymous_id}_boost_")
        ).exists()
        
        popular_data.append({
            'id': github_meme['github_meme_id'],
            'title': github_meme['github_meme_title'],
            'image_url': github_meme['github_meme_url'],
            'source': 'github',
            'like_count': github_meme['like_count'],
            'is_liked_by_user': is_liked,
            'created_at': timezone.now().isoformat(),  # Convert to ISO string
            'created_by_username': github_meme.get('repository_owner', 'GitHub'),
            'created_by_profile_image': '',
            'githubMeme': {
                'github_meme_id': github_meme['github_meme_id'],
                'title': github_meme['github_meme_title'],
                'url': github_meme['github_meme_url'],
                'download_url': github_meme['github_meme_url'],
                'repository_owner': github_meme.get('repository_owner', 'GitHub')
            },
            'popularity': github_meme['like_count'] * 0.5,  # Simplified scoring
        })
    
    # Sort by popularity
    popular_data.sort(key=lambda x: x['popularity'], reverse=True)
    
    return Response(popular_data[:20])  # Return top 20

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def user_memes(request):
    """Get memes for the current user"""
    memes = Meme.objects.filter(
        created_by=request.user
    ).order_by('-created_at')
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def liked_memes(request):
    """Get memes liked by the current user (local memes only)"""
    liked_meme_ids = MemeLike.objects.filter(
        user=request.user
    ).values_list('meme_id', flat=True)
    
    memes = Meme.objects.filter(
        meme_id__in=liked_meme_ids,
        is_approved=True,
        status='PUBLISHED'
    ).order_by('-created_at')
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def liked_memes_with_github(request):
    """Get memes liked by the current user including GitHub memes"""
    # Get client IP address for anonymous tracking
    client_ip = request.META.get('REMOTE_ADDR', '')
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
    
    liked_data = []
    
    # Get liked local memes (for authenticated users)
    if request.user.is_authenticated:
        liked_meme_ids = MemeLike.objects.filter(
            user=request.user
        ).values_list('meme_id', flat=True)
        
        local_memes = Meme.objects.filter(
            meme_id__in=liked_meme_ids,
            is_approved=True,
            status='PUBLISHED'
        ).order_by('-created_at')
        
        for meme in local_memes:
            # Serialize the meme object
            meme_serializer = MemeListSerializer(meme, context={'request': request})
            meme_data = meme_serializer.data
            
            # Format for frontend MixedMeme interface
            liked_data.append({
                'id': str(meme_data['meme_id']),
                'title': meme_data['title'],
                'image_url': meme_data.get('image_url', ''),
                'source': 'local',
                'like_count': meme_data.get('likes', 0),
                'is_liked_by_user': meme_data.get('is_liked_by_user', False),
                'created_at': meme_data['created_at'],
                'created_by_username': meme_data.get('created_by', {}).get('username', '') if isinstance(meme_data.get('created_by'), dict) else '',
                'created_by_profile_image': meme_data.get('created_by', {}).get('profile_image_url', '') if isinstance(meme_data.get('created_by'), dict) else '',
                'originalMeme': meme_data,  # Keep original data for reference
                'liked_at': meme.created_at.isoformat()  # Convert to ISO string
            })
    
    # Get liked GitHub memes (for anonymous users)
    liked_github_memes = GitHubMemeLike.objects.filter(
        anonymous_id=anonymous_id
    ).order_by('-created_at')
    
    for github_like in liked_github_memes:
        liked_data.append({
            'id': github_like.github_meme_id,
            'title': github_like.github_meme_title,
            'image_url': github_like.github_meme_url,
            'source': 'github',
            'like_count': GitHubMemeLike.objects.filter(github_meme_id=github_like.github_meme_id).count(),
            'is_liked_by_user': True,  # This user has liked it
            'created_at': github_like.created_at.isoformat(),
            'created_by_username': github_like.repository_owner or 'GitHub',
            'created_by_profile_image': '',
            'githubMeme': {
                'github_meme_id': github_like.github_meme_id,
                'title': github_like.github_meme_title,
                'url': github_like.github_meme_url,
                'download_url': github_like.github_meme_url,
                'repository_owner': github_like.repository_owner or 'GitHub'
            },
            'liked_at': github_like.created_at.isoformat()
        })
    
    # Sort by liked_at (most recent first)
    liked_data.sort(key=lambda x: x['liked_at'], reverse=True)
    
    return Response(liked_data)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def add_meme_to_collection(request, collection_id, meme_id):
    """Add a meme to a collection"""
    collection = get_object_or_404(MemeCollection, collection_id=collection_id, user=request.user)
    meme = get_object_or_404(Meme, meme_id=meme_id, status='PUBLISHED', is_approved=True)
    
    # Check if meme is already in collection
    if MemeCollectionItem.objects.filter(collection=collection, meme=meme).exists():
        return Response(
            {"detail": "Meme is already in this collection"},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Get the next order number
    max_order = MemeCollectionItem.objects.filter(collection=collection).aggregate(
        max_order=models.Max('order')
    )['max_order'] or 0
    
    # Add meme to collection
    MemeCollectionItem.objects.create(
        collection=collection,
        meme=meme,
        order=max_order + 1
    )
    
    return Response({"detail": "Meme added to collection successfully"}, status=status.HTTP_201_CREATED)

@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def remove_meme_from_collection(request, collection_id, meme_id):
    """Remove a meme from a collection"""
    collection = get_object_or_404(MemeCollection, collection_id=collection_id, user=request.user)
    meme = get_object_or_404(Meme, meme_id=meme_id)
    
    # Remove meme from collection
    MemeCollectionItem.objects.filter(collection=collection, meme=meme).delete()
    
    return Response({"detail": "Meme removed from collection successfully"}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticatedOrReadOnly])
def collection_memes(request, collection_id):
    """Get memes in a collection"""
    collection = get_object_or_404(MemeCollection, collection_id=collection_id)
    
    # Check if user can view this collection
    if not collection.is_public and collection.user != request.user:
        return Response(
            {"detail": "You don't have permission to view this collection"},
            status=status.HTTP_403_FORBIDDEN
        )
    
    memes = collection.memes.filter(status='PUBLISHED', is_approved=True).order_by('memecollectionitem__order')
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)
