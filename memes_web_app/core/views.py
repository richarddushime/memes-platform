from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.generics import get_object_or_404
from django.db.models import Count, F
from django.utils import timezone
from datetime import timedelta
from .models import Template, TemplateCategory, Contribution, AppSettings
from .serializers import (
    TemplateSerializer,
    TemplateCreateSerializer,
    TemplateListSerializer,
    TemplateCategorySerializer,
    ContributionSerializer,
    ContributionCreateSerializer,
    AppSettingsSerializer,
    SearchResultSerializer,
    AppStatsSerializer,
    FlaggedContentSerializer,
    ContactFormSerializer
)

class TemplateViewSet(viewsets.ModelViewSet):
    """
    API endpoint for meme templates
    """
    queryset = Template.objects.filter(is_active=True)
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.action == 'create':
            return TemplateCreateSerializer
        elif self.action == 'list':
            return TemplateListSerializer
        return TemplateSerializer

    def perform_create(self, serializer):
        serializer.save(submitted_by=self.request.user)

class TemplateCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint for template categories (read-only)
    """
    queryset = TemplateCategory.objects.filter(is_active=True)
    serializer_class = TemplateCategorySerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'

class ContributionViewSet(viewsets.ModelViewSet):
    """
    API endpoint for user contributions
    """
    queryset = Contribution.objects.filter(is_approved=True)
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.action == 'create':
            return ContributionCreateSerializer
        return ContributionSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class AppSettingsViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API endpoint for application settings (admin only)
    """
    queryset = AppSettings.objects.filter(is_active=True)
    serializer_class = AppSettingsSerializer
    permission_classes = [permissions.IsAdminUser]
    lookup_field = 'key'

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def api_overview(request):
    api_urls = {
        'Template List': '/templates/',
        'Template Detail': '/templates/<uuid:pk>/',
        'Template Create': '/templates/create/',
        'Category List': '/categories/',
        'Category Detail': '/categories/<slug:slug>/',
        'Contributions': '/contributions/',
        'App Settings': '/settings/'
    }
    return Response(api_urls)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def featured_templates(request):
    """Get featured templates"""
    templates = Template.objects.filter(
        is_featured=True, 
        is_active=True
    ).order_by('-created_at')[:10]
    serializer = TemplateListSerializer(templates, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def popular_templates(request):
    """Get popular templates based on usage count"""
    templates = Template.objects.filter(
        is_active=True
    ).order_by('-usage_count', '-created_at')[:10]
    serializer = TemplateListSerializer(templates, many=True)
    return Response(serializer.data)

@api_view(['POST'])
@permission_classes([permissions.IsAuthenticated])
def use_template(request, template_id):
    """Record template usage and return template data"""
    template = get_object_or_404(Template, template_id=template_id, is_active=True)
    template.increment_usage()
    serializer = TemplateSerializer(template)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def templates_by_category(request, slug):
    """Get templates by category slug"""
    category = get_object_or_404(TemplateCategory, slug=slug, is_active=True)
    templates = Template.objects.filter(
        category=slug, 
        is_active=True
    ).order_by('-created_at')
    serializer = TemplateListSerializer(templates, many=True)
    return Response({
        'category': TemplateCategorySerializer(category).data,
        'templates': serializer.data
    })

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def search(request):
    """Unified search endpoint (stub implementation)"""
    # Actual search logic would go here
    return Response(SearchResultSerializer({
        'memes': [],
        'templates': [],
        'users': [],
        'total_results': 0,
        'search_time': 0.0
    }).data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def search_templates(request):
    """Search templates by name or tags (stub implementation)"""
    query = request.query_params.get('q', '')
    templates = Template.objects.filter(
        template_name__icontains=query,
        is_active=True
    )[:20]
    serializer = TemplateListSerializer(templates, many=True)
    return Response(serializer.data)

# Stub implementations for other search endpoints
@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def search_memes(request):
    """Search memes by title, description, or tags"""
    query = request.query_params.get('q', '')
    if not query:
        return Response([])
    
    # Import here to avoid circular imports
    from memes_ops.models import Meme
    from memes_ops.serializers import MemeListSerializer
    
    memes = Meme.objects.filter(
        Q(title__icontains=query) |
        Q(description__icontains=query) |
        Q(tags__contains=[query]) |
        Q(category__icontains=query),
        is_approved=True,
        status='PUBLISHED'
    )[:20]
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def search_users(request):
    """Search users by username or name"""
    query = request.query_params.get('q', '')
    if not query:
        return Response([])
    
    # Import here to avoid circular imports
    from users_ops.models import User
    from users_ops.serializers import UserSerializer
    
    users = User.objects.filter(
        Q(username__icontains=query) |
        Q(first_name__icontains=query) |
        Q(last_name__icontains=query),
        is_active=True
    )[:20]
    
    serializer = UserSerializer(users, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def app_stats(request):
    """Return application statistics"""
    # Example stats - customize with your actual metrics
    stats = {
        'total_users': User.objects.count(),
        'total_templates': Template.objects.filter(is_active=True).count(),
        'total_contributions': Contribution.objects.filter(is_approved=True).count(),
        'memes_created_today': 0,  # Would come from Meme model
        'popular_categories': list(
            TemplateCategory.objects.annotate(
                template_count=Count('template')
            ).order_by('-template_count')[:5].values('name', 'slug', 'template_count')
        ),
        'trending_templates': list(
            Template.objects.filter(
                created_at__gte=timezone.now()-timedelta(days=7)
            ).order_by('-usage_count')[:5].values(
                'template_id', 'template_name', 'usage_count'
            )
        )
    }
    serializer = AppStatsSerializer(stats)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def trending_stats(request):
    """Get trending content statistics"""
    # Similar to app_stats but focused on recent activity
    # Implement based on your specific requirements
    return Response({})

@api_view(['GET'])
@permission_classes([permissions.IsAdminUser])
def flagged_content(request):
    """Get flagged content for moderation"""
    # Actual implementation would query your flagging system
    return Response([])

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def pending_approval(request):
    """Get content pending approval (admin only)"""
    if not request.user.is_staff:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )
    
    # This would typically query for content pending approval
    # For now, return empty list
    return Response([])


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def submit_contact_form(request):
    """Submit a contact form"""
    serializer = ContactFormSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response({
            'message': 'Thank you for your message! We will get back to you soon.',
            'success': True
        }, status=status.HTTP_201_CREATED)
    else:
        return Response({
            'message': 'Please correct the errors below.',
            'errors': serializer.errors,
            'success': False
        }, status=status.HTTP_400_BAD_REQUEST)
