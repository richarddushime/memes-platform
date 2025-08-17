from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.generics import get_object_or_404
from django.db.models import Count, Q, F
from django.utils import timezone
from datetime import timedelta
from .models import Meme, MemeLike, MemeShare, MemeView, MemeCollection, MemeCollectionItem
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
        # Only show approved, published memes to non-owners
        queryset = Meme.objects.filter(
            is_approved=True, 
            status='PUBLISHED'
        )
        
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
        # Show public collections or user's own collections
        return MemeCollection.objects.filter(
            Q(is_public=True) | Q(user=self.request.user)
        ).order_by('-created_at')

    def get_serializer_class(self):
        return MemeCollectionSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def like_meme(request, meme_id):
    """Like a meme"""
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
@permission_classes([permissions.IsAuthenticated])
def unlike_meme(request, meme_id):
    """Unlike a meme"""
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
    """Get trending memes"""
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
def popular_memes(request):
    """Get popular memes (all-time)"""
    memes = Meme.objects.filter(
        is_approved=True,
        status='PUBLISHED'
    ).annotate(
        popularity=F('likes') + F('shares') * 0.5 + F('views') * 0.1
    ).order_by('-popularity')[:20]
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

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
    """Get memes liked by the current user"""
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
