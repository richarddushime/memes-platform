from django.contrib.auth.models import User
from django.shortcuts import get_object_or_404
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.generics import get_object_or_404
from django.db.models import Count, F, Q
from django.utils import timezone
from datetime import timedelta
from .models import Template, TemplateCategory, Contribution, AppSettings, GitHubRepositorySubmission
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
    
    # Debug logging
    print(f"Search query: '{query}'")
    total_memes = Meme.objects.count()
    approved_memes = Meme.objects.filter(is_approved=True, status='PUBLISHED').count()
    print(f"Total memes in DB: {total_memes}")
    print(f"Approved published memes: {approved_memes}")
    
    # Make search more flexible and case-insensitive
    query_lower = query.lower()
    
    memes = Meme.objects.filter(
        Q(title__icontains=query) |
        Q(title__icontains=query_lower) |
        Q(description__icontains=query) |
        Q(description__icontains=query_lower) |
        Q(category__icontains=query) |
        Q(category__icontains=query_lower) |
        Q(tags__contains=[query]) |
        Q(tags__contains=[query_lower]) |
        Q(created_by__username__icontains=query) |
        Q(created_by__username__icontains=query_lower),
        is_approved=True,
        status='PUBLISHED'
    ).distinct()[:20]
    
    print(f"Search results found: {memes.count()}")
    
    serializer = MemeListSerializer(memes, many=True, context={'request': request})
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def unified_search(request):
    """Unified search that includes both local memes and GitHub memes"""
    try:
        query = request.query_params.get('q', '')
        if not query:
            return Response([])
        
        print(f"Unified search query: '{query}'")
        
        # Search local memes
        from memes_ops.models import Meme
        
        # Build query safely
        local_memes = Meme.objects.filter(
            is_approved=True,
            status='PUBLISHED'
        ).filter(
            Q(title__icontains=query) |
            Q(description__icontains=query) |
            Q(category__icontains=query) |
            Q(created_by__username__icontains=query)
        ).distinct()[:10]
        
        print(f"Found {local_memes.count()} local memes for query '{query}'")
        for meme in local_memes:
            print(f"  - {meme.meme_id}: {meme.title} (approved: {meme.is_approved}, status: {meme.status})")
        
        # Search GitHub memes (this would need to be implemented based on your GitHub integration)
        # For now, we'll return local memes and indicate that GitHub search needs to be implemented
        github_memes = []  # Placeholder for GitHub search results
        
        # Combine results
        all_results = []
        
        # Add local memes
        for meme in local_memes:
            try:
                all_results.append({
                    'id': str(meme.meme_id),
                    'title': meme.title or '',
                    'description': meme.description or '',
                    'image_url': meme.get_image_url() if hasattr(meme, 'get_image_url') else '',
                    'source': 'local',
                    'created_by_username': meme.created_by.username if meme.created_by else 'Unknown',
                    'created_at': meme.created_at.isoformat() if meme.created_at else '',
                    'category': meme.category or '',
                    'tags': meme.tags or [],
                    'like_count': meme.likes or 0,
                    'is_approved': meme.is_approved,
                    'status': meme.status
                })
            except Exception as e:
                print(f"Error processing meme {meme.meme_id}: {e}")
                continue
        
        # Add GitHub memes (placeholder)
        for meme in github_memes:
            try:
                all_results.append({
                    'id': f"github-{meme.get('sha', 'unknown')}",
                    'title': meme.get('name', 'Unknown'),
                    'description': f"GitHub meme from {meme.get('repository_owner', 'Unknown')}/{meme.get('repository_name', 'Unknown')}",
                    'image_url': meme.get('download_url', ''),
                    'source': 'github',
                    'created_by_username': meme.get('repository_owner', 'Unknown'),
                    'created_at': meme.get('created_at', ''),
                    'category': 'github',
                    'tags': [],
                    'like_count': 0,
                    'is_approved': True,
                    'status': 'PUBLISHED'
                })
            except Exception as e:
                print(f"Error processing GitHub meme: {e}")
                continue
        
        print(f"Unified search results: {len(all_results)} total (local: {len(local_memes)}, github: {len(github_memes)})")
        
        return Response(all_results)
        
    except Exception as e:
        print(f"Error in unified_search: {e}")
        import traceback
        traceback.print_exc()
        return Response({'error': str(e)}, status=500)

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
    from memes_ops.models import Meme, MemeLike, AnonymousMemeLike, GitHubMemeLike, MemeView
    
    # Calculate actual stats from the database
    total_memes = Meme.objects.filter(status='PUBLISHED', is_approved=True).count()
    total_likes = MemeLike.objects.count() + AnonymousMemeLike.objects.count() + GitHubMemeLike.objects.count()
    total_users = User.objects.filter(is_active=True).count()
    total_views = MemeView.objects.count()
    
    stats = {
        'total_memes_created': total_memes,
        'total_likes_given': total_likes,
        'total_active_users': total_users,
        'total_views': total_views,
        'total_templates': Template.objects.filter(is_active=True).count(),
        'total_contributions': Contribution.objects.filter(is_approved=True).count(),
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


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def submit_github_repository(request):
    """Submit a GitHub repository for review"""
    try:
        # Extract data from request
        repository_url = request.data.get('repository_url')
        description = request.data.get('description')
        contact_email = request.data.get('contact_email', '')
        
        # Validate required fields
        if not repository_url or not description:
            return Response({
                'message': 'Repository URL and description are required.',
                'success': False
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Validate GitHub URL format - support repository URLs and subdirectory URLs
        if not repository_url.startswith('https://github.com/'):
            return Response({
                'message': 'Please provide a valid GitHub repository URL.',
                'success': False
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Extract repository info from URL (handle both repo root and subdirectory URLs)
        # Examples:
        # https://github.com/username/repo
        # https://github.com/username/repo/tree/main/images
        # https://github.com/username/repo/blob/main/images/file.jpg
        url_parts = repository_url.replace('https://github.com/', '').split('/')
        if len(url_parts) < 2:
            return Response({
                'message': 'Please provide a valid GitHub repository URL with username and repository name.',
                'success': False
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Extract username and repo name (always the first two parts)
        username = url_parts[0]
        repo_name = url_parts[1]
        
        # Check if this repository has already been submitted
        existing_submission = GitHubRepositorySubmission.objects.filter(
            repository_owner=username,
            repository_name=repo_name
        ).first()
        
        if existing_submission:
            return Response({
                'message': f'This repository ({username}/{repo_name}) has already been submitted for review.',
                'success': False,
                'existing_submission_id': str(existing_submission.submission_id)
            }, status=status.HTTP_409_CONFLICT)
        
        # Extract path if it's a subdirectory URL
        repository_path = ''
        if len(url_parts) > 4 and url_parts[2] == 'tree':
            # URL format: username/repo/tree/branch/path
            repository_path = '/'.join(url_parts[4:])
        elif len(url_parts) > 4 and url_parts[2] == 'blob':
            # URL format: username/repo/blob/branch/path
            repository_path = '/'.join(url_parts[4:-1])  # Exclude the filename
        
        # Store the full URL as provided by user
        full_repository_url = f"https://github.com/{username}/{repo_name}"
        
        # Create submission
        submission = GitHubRepositorySubmission.objects.create(
            repository_url=full_repository_url,  # Store the clean repo URL
            description=description,
            contact_email=contact_email if contact_email else None,
            repository_name=repo_name,
            repository_owner=username,
            repository_path=repository_path
        )
        
        return Response({
            'message': 'Thank you for your submission! Your GitHub repository has been submitted for review.',
            'submission_id': str(submission.submission_id),
            'success': True
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({
            'message': 'An error occurred while submitting your repository. Please try again.',
            'success': False
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_github_submissions(request):
    """
    Get all GitHub repository submissions (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        submissions = GitHubRepositorySubmission.objects.all().order_by('-submitted_at')
        
        # Convert to list of dictionaries
        submissions_data = []
        for submission in submissions:
            submissions_data.append({
                'submission_id': str(submission.submission_id),
                'repository_url': submission.repository_url,
                'description': submission.description,
                'contact_email': submission.contact_email,
                'status': submission.status,
                'admin_notes': submission.admin_notes,
                'repository_name': submission.repository_name,
                'repository_owner': submission.repository_owner,
                'repository_path': submission.repository_path,
                'repository_description': submission.repository_description,
                'repository_stars': submission.repository_stars,
                'repository_language': submission.repository_language,
                'submitted_at': submission.submitted_at.isoformat(),
                'reviewed_at': submission.reviewed_at.isoformat() if submission.reviewed_at else None,
                'reviewed_by': submission.reviewed_by.username if submission.reviewed_by else None,
            })

        return Response(submissions_data, status=status.HTTP_200_OK)

    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_approved_github_repositories(request):
    """
    Get all approved GitHub repositories for public access
    """
    try:
        # Get only approved submissions
        approved_submissions = GitHubRepositorySubmission.objects.filter(
            status='APPROVED'
        ).order_by('-submitted_at')
        
        # Convert to list of dictionaries
        repositories_data = []
        for submission in approved_submissions:
            repositories_data.append({
                'submission_id': str(submission.submission_id),
                'repository_url': submission.repository_url,
                'description': submission.description,
                'repository_name': submission.repository_name,
                'repository_owner': submission.repository_owner,
                'repository_path': submission.repository_path,
                'repository_description': submission.repository_description,
                'repository_stars': submission.repository_stars,
                'repository_language': submission.repository_language,
                'submitted_at': submission.submitted_at.isoformat(),
            })

        return Response(repositories_data, status=status.HTTP_200_OK)

    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_github_submission_status(request, submission_id):
    """
    Update GitHub repository submission status (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        submission = GitHubRepositorySubmission.objects.get(submission_id=submission_id)
        
        new_status = request.data.get('status')
        admin_notes = request.data.get('admin_notes', '')

        if new_status not in ['PENDING', 'APPROVED', 'REJECTED', 'INTEGRATED']:
            return Response(
                {'error': 'Invalid status'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        submission.status = new_status
        submission.admin_notes = admin_notes
        submission.reviewed_by = request.user
        submission.reviewed_at = timezone.now()
        submission.save()

        return Response({
            'message': f'Submission status updated to {new_status}',
            'submission_id': str(submission.submission_id),
            'status': submission.status
        }, status=status.HTTP_200_OK)

    except GitHubRepositorySubmission.DoesNotExist:
        return Response(
            {'error': 'Submission not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def delete_github_submission(request, submission_id):
    """
    Delete GitHub repository submission (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        submission = GitHubRepositorySubmission.objects.get(submission_id=submission_id)
        repository_name = f"{submission.repository_owner}/{submission.repository_name}"
        
        submission.delete()

        return Response({
            'message': f'Submission {repository_name} deleted successfully',
            'submission_id': str(submission_id)
        }, status=status.HTTP_200_OK)

    except GitHubRepositorySubmission.DoesNotExist:
        return Response(
            {'error': 'Submission not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_all_users(request):
    """
    Get all users (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from users_ops.models import User
        users = User.objects.all().order_by('-created_at')
        
        users_data = []
        for user in users:
            # Calculate actual stats dynamically
            total_memes = user.get_total_memes_created()
            total_likes = user.get_total_likes_received()
            
            users_data.append({
                'user_id': str(user.user_id),
                'username': user.username,
                'email': user.email,
                'is_active': user.is_active,
                'is_staff': user.is_staff,
                'is_superuser': user.is_superuser,
                'is_verified': user.is_verified,
                'total_memes_created': total_memes,
                'total_likes_received': total_likes,
                'created_at': user.created_at.isoformat(),
                'last_login': user.last_login.isoformat() if user.last_login else None,
            })

        return Response(users_data, status=status.HTTP_200_OK)

    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def delete_user(request, user_id):
    """
    Deactivate a user (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from users_ops.models import User
        user = User.objects.get(user_id=user_id)
        
        # Prevent admin from deactivating themselves
        if user == request.user:
            return Response(
                {'error': 'Cannot deactivate your own account'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        username = user.username
        # Deactivate the user to avoid foreign key issues
        user.is_active = False
        user.save()

        return Response({
            'message': f'User {username} deactivated successfully'
        }, status=status.HTTP_200_OK)

    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_user_status(request, user_id):
    """
    Update user status (active/inactive, verified, staff) (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from users_ops.models import User
        user = User.objects.get(user_id=user_id)
        
        # Prevent admin from deactivating themselves
        if user == request.user and request.data.get('is_active') == False:
            return Response(
                {'error': 'Cannot deactivate your own account'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Update fields
        if 'is_active' in request.data:
            user.is_active = request.data['is_active']
        if 'is_verified' in request.data:
            user.is_verified = request.data['is_verified']
        if 'is_staff' in request.data:
            user.is_staff = request.data['is_staff']
        
        user.save()

        return Response({
            'message': f'User {user.username} updated successfully',
            'user_id': str(user.user_id),
            'is_active': user.is_active,
            'is_verified': user.is_verified,
            'is_staff': user.is_staff,
        }, status=status.HTTP_200_OK)

    except User.DoesNotExist:
        return Response(
            {'error': 'User not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_all_memes(request):
    """
    Get all memes (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from memes_ops.models import Meme
        memes = Meme.objects.all().order_by('-created_at')
        
        memes_data = []
        for meme in memes:
            try:
                memes_data.append({
                    'meme_id': str(meme.meme_id),
                    'title': meme.title or '',
                    'description': meme.description or '',
                    'image_url': meme.image.url if meme.image else None,
                    'status': meme.status or 'DRAFT',
                    'is_approved': meme.is_approved,
                    'is_featured': meme.is_featured,
                    'like_count': meme.likes,
                    'view_count': meme.views,
                    'created_by_username': meme.created_by.username if meme.created_by else 'Unknown',
                    'created_at': meme.created_at.isoformat() if meme.created_at else None,
                    'updated_at': meme.updated_at.isoformat() if meme.updated_at else None,
                })
            except Exception as meme_error:
                # Log the error but continue with other memes
                print(f"Error processing meme {meme.meme_id}: {meme_error}")
                continue

        return Response(memes_data, status=status.HTTP_200_OK)

    except Exception as e:
        print(f"Error in get_all_memes: {e}")
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['DELETE'])
@permission_classes([permissions.IsAuthenticated])
def delete_meme(request, meme_id):
    """
    Delete a meme (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from memes_ops.models import Meme
        meme = Meme.objects.get(meme_id=meme_id)
        
        title = meme.title
        meme.delete()

        return Response({
            'message': f'Meme "{title}" deleted successfully'
        }, status=status.HTTP_200_OK)

    except Meme.DoesNotExist:
        return Response(
            {'error': 'Meme not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['PATCH'])
@permission_classes([permissions.IsAuthenticated])
def update_meme_status(request, meme_id):
    """
    Update meme status (approved, featured) (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from memes_ops.models import Meme
        meme = Meme.objects.get(meme_id=meme_id)
        
        # Update fields
        if 'is_approved' in request.data:
            meme.is_approved = request.data['is_approved']
        if 'is_featured' in request.data:
            meme.is_featured = request.data['is_featured']
        if 'status' in request.data:
            meme.status = request.data['status']
        
        meme.save()

        return Response({
            'message': f'Meme "{meme.title}" updated successfully',
            'meme_id': str(meme.meme_id),
            'is_approved': meme.is_approved,
            'is_featured': meme.is_featured,
            'status': meme.status,
        }, status=status.HTTP_200_OK)

    except Meme.DoesNotExist:
        return Response(
            {'error': 'Meme not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def debug_memes(request):
    """Debug endpoint to see what memes exist in the database"""
    from memes_ops.models import Meme
    
    total_memes = Meme.objects.count()
    approved_memes = Meme.objects.filter(is_approved=True, status='PUBLISHED').count()
    
    # Get a few sample memes
    sample_memes = Meme.objects.all()[:5]
    meme_data = []
    
    for meme in sample_memes:
        meme_data.append({
            'id': str(meme.meme_id),
            'title': meme.title,
            'description': meme.description,
            'is_approved': meme.is_approved,
            'status': meme.status,
            'category': meme.category,
            'tags': meme.tags,
            'created_by': meme.created_by.username if meme.created_by else 'Unknown'
        })
    
    return Response({
        'total_memes': total_memes,
        'approved_published_memes': approved_memes,
        'sample_memes': meme_data
    })


@api_view(['GET'])
@permission_classes([permissions.AllowAny])
def get_public_stats(request):
    """
    Get public platform statistics (accessible to everyone)
    """
    try:
        from users_ops.models import User
        from memes_ops.models import Meme, MemeLike, AnonymousMemeLike, GitHubMemeLike
        from django.db import models
        
        # Calculate local meme stats - count ALL memes (not just published/approved)
        total_local_memes = Meme.objects.count()
        total_local_likes = MemeLike.objects.count() + AnonymousMemeLike.objects.count()
        total_local_views = Meme.objects.aggregate(
            total=models.Sum('views')
        )['total'] or 0
        
        # Calculate GitHub meme stats
        total_github_likes = GitHubMemeLike.objects.count()
        
        # Get GitHub memes count using the same logic as the frontend
        # This replicates the getMixedMemes logic to get the actual count
        try:
            import requests
            
            # GitHub API configuration (same as frontend)
            github_api_base = "https://api.github.com"
            github_repo_owner = "richarddushime"
            github_repo_name = "TheBigMemesStore"
            
            # Get main repository memes (same as frontend getGitHubMemes)
            response = requests.get(
                f"{github_api_base}/repos/{github_repo_owner}/{github_repo_name}/contents",
                headers={
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': 'MemesWebApp/1.0',
                },
                timeout=10
            )
            
            main_repo_count = 0
            if response.status_code == 200:
                contents = response.json()
                # Filter for image files only (same logic as frontend)
                image_files = [item for item in contents if item.get('type') == 'file' and 
                             item.get('name', '').lower().split('.')[-1] in ['jpg', 'jpeg', 'png', 'gif', 'webp']]
                main_repo_count = len(image_files)
            
            # Get approved submissions count (same as frontend)
            approved_repos_count = 0
            try:
                from core.models import GitHubRepositorySubmission
                approved_repos = GitHubRepositorySubmission.objects.filter(status='APPROVED')
                
                for repo in approved_repos:
                    try:
                        # Make API call to get repository contents
                        repo_response = requests.get(
                            f"{github_api_base}/repos/{repo.repository_owner}/{repo.repository_name}/contents/{repo.repository_path or ''}",
                            headers={
                                'Accept': 'application/vnd.github.v3+json',
                                'User-Agent': 'MemesWebApp/1.0',
                            },
                            timeout=10
                        )
                        
                        if repo_response.status_code == 200:
                            repo_contents = repo_response.json()
                            # Filter for image files only
                            repo_image_files = [item for item in repo_contents if item.get('type') == 'file' and 
                                             item.get('name', '').lower().split('.')[-1] in ['jpg', 'jpeg', 'png', 'gif', 'webp']]
                            approved_repos_count += len(repo_image_files)
                    except Exception as repo_error:
                        print(f"Failed to fetch memes from {repo.repository_owner}/{repo.repository_name}: {repo_error}")
                        continue
                        
            except Exception as approved_error:
                print(f"Failed to fetch approved repositories: {approved_error}")
            
            total_github_memes = main_repo_count + approved_repos_count
            
        except Exception as e:
            print(f"Failed to fetch GitHub memes count: {e}")
            total_github_memes = 0
        
        # Calculate user stats
        total_active_users = User.objects.filter(is_active=True).count()
        total_users = User.objects.count()
        
        # Calculate total likes given (both local and GitHub)
        total_likes_given = total_local_likes + total_github_likes
        
        # Calculate total views (local memes only, GitHub memes don't have view tracking)
        total_views = total_local_views
        
        # Calculate total memes created (local + GitHub memes)
        total_memes_created = total_local_memes + total_github_memes
        
        stats = {
            'total_memes_created': total_memes_created,
            'total_likes_given': total_likes_given,
            'total_active_users': total_active_users,
            'total_users': total_users,
            'total_views': total_views,
            'breakdown': {
                'local_memes': total_local_memes,
                'github_memes': total_github_memes,
                'local_likes': total_local_likes,
                'github_likes': total_github_likes,
                'local_views': total_local_views,
            }
        }
        return Response(stats, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_comprehensive_stats(request):
    """
    Get comprehensive platform statistics (admin only)
    """
    if not request.user.is_staff and not request.user.is_superuser:
        return Response(
            {'error': 'Admin access required'}, 
            status=status.HTTP_403_FORBIDDEN
        )

    try:
        from users_ops.models import User
        from memes_ops.models import Meme, MemeLike, AnonymousMemeLike, GitHubMemeLike
        from django.db import models
        
        # Calculate local meme stats - count ALL memes (not just published/approved)
        total_local_memes = Meme.objects.count()
        total_local_likes = MemeLike.objects.count() + AnonymousMemeLike.objects.count()
        total_local_views = Meme.objects.aggregate(
            total=models.Sum('views')
        )['total'] or 0
        
        # Calculate GitHub meme stats
        total_github_likes = GitHubMemeLike.objects.count()
        
        # Get GitHub memes count using the same logic as the frontend
        # This replicates the getMixedMemes logic to get the actual count
        try:
            import requests
            
            # GitHub API configuration (same as frontend)
            github_api_base = "https://api.github.com"
            github_repo_owner = "richarddushime"
            github_repo_name = "TheBigMemesStore"
            
            # Get main repository memes (same as frontend getGitHubMemes)
            response = requests.get(
                f"{github_api_base}/repos/{github_repo_owner}/{github_repo_name}/contents",
                headers={
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': 'MemesWebApp/1.0',
                },
                timeout=10
            )
            
            main_repo_count = 0
            if response.status_code == 200:
                contents = response.json()
                # Filter for image files only (same logic as frontend)
                image_files = [item for item in contents if item.get('type') == 'file' and 
                             item.get('name', '').lower().split('.')[-1] in ['jpg', 'jpeg', 'png', 'gif', 'webp']]
                main_repo_count = len(image_files)
            
            # Get approved submissions count (same as frontend)
            approved_repos_count = 0
            try:
                from core.models import GitHubRepositorySubmission
                approved_repos = GitHubRepositorySubmission.objects.filter(status='APPROVED')
                
                for repo in approved_repos:
                    try:
                        # Make API call to get repository contents
                        repo_response = requests.get(
                            f"{github_api_base}/repos/{repo.repository_owner}/{repo.repository_name}/contents/{repo.repository_path or ''}",
                            headers={
                                'Accept': 'application/vnd.github.v3+json',
                                'User-Agent': 'MemesWebApp/1.0',
                            },
                            timeout=10
                        )
                        
                        if repo_response.status_code == 200:
                            repo_contents = repo_response.json()
                            # Filter for image files only
                            repo_image_files = [item for item in repo_contents if item.get('type') == 'file' and 
                                             item.get('name', '').lower().split('.')[-1] in ['jpg', 'jpeg', 'png', 'gif', 'webp']]
                            approved_repos_count += len(repo_image_files)
                    except Exception as repo_error:
                        print(f"Failed to fetch memes from {repo.repository_owner}/{repo.repository_name}: {repo_error}")
                        continue
                        
            except Exception as approved_error:
                print(f"Failed to fetch approved repositories: {approved_error}")
            
            total_github_memes = main_repo_count + approved_repos_count
            
        except Exception as e:
            print(f"Failed to fetch GitHub memes count: {e}")
            total_github_memes = 0
        
        # Calculate user stats
        total_active_users = User.objects.filter(is_active=True).count()
        total_users = User.objects.count()
        
        # Calculate total likes given (both local and GitHub)
        total_likes_given = total_local_likes + total_github_likes
        
        # Calculate total views (local memes only, GitHub memes don't have view tracking)
        total_views = total_local_views
        
        # Calculate total memes created (local + GitHub memes)
        total_memes_created = total_local_memes + total_github_memes
        
        stats = {
            'total_memes_created': total_memes_created,
            'total_likes_given': total_likes_given,
            'total_active_users': total_active_users,
            'total_users': total_users,
            'total_views': total_views,
            'breakdown': {
                'local_memes': total_local_memes,
                'github_memes': total_github_memes,
                'local_likes': total_local_likes,
                'github_likes': total_github_likes,
                'local_views': total_local_views,
            }
        }

        return Response(stats, status=status.HTTP_200_OK)

    except Exception as e:
        return Response(
            {'error': str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def seed_initial_data(request):
    """
    Seed the database with initial data using the existing management command
    """
    try:
        from django.core.management import call_command
        from io import StringIO
        import sys

        # Capture the output
        output = StringIO()
        old_stdout = sys.stdout
        sys.stdout = output

        try:
            # Call the existing seed_data management command
            call_command('seed_data')
            result = output.getvalue()

            return Response({
                'message': 'Initial data seeded successfully!',
                'output': result
            }, status=status.HTTP_201_CREATED)

        finally:
            sys.stdout = old_stdout

    except Exception as e:
        return Response({
            'error': 'Failed to seed data',
            'details': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([permissions.AllowAny])
def run_migration(request):
    """
    Run Django migrations
    """
    try:
        from django.core.management import call_command
        from io import StringIO
        import sys

        # Capture the output
        output = StringIO()
        old_stdout = sys.stdout
        sys.stdout = output

        try:
            # Run migrations
            call_command('migrate', verbosity=2)
            result = output.getvalue()

            return Response({
                'message': 'Migrations completed successfully!',
                'output': result
            }, status=status.HTTP_200_OK)

        finally:
            sys.stdout = old_stdout

    except Exception as e:
        return Response({
            'error': 'Failed to run migrations',
            'details': str(e)
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


