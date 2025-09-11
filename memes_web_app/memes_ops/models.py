from django.db import models
from django.db.models import Count
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
import uuid
import os

User = get_user_model()


class Meme(models.Model):
    """
    Main meme model containing all meme information
    """
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('PUBLISHED', 'Published'),
        ('PRIVATE', 'Private'),
        ('ARCHIVED', 'Archived'),
        ('FLAGGED', 'Flagged'),
    ]
    
    meme_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    # Image handling
    image = models.ImageField(upload_to='memes/')
    image_url = models.URLField(blank=True, null=True, help_text="External image URL if not uploaded")
    thumbnail = models.ImageField(upload_to='memes/thumbnails/', blank=True, null=True)
    image_hash = models.CharField(max_length=64, blank=True, null=True, help_text="SHA256 hash of image content for duplicate detection")
    
    # Text overlays stored as JSON
    text_overlays = models.JSONField(
        default=list,
        blank=True,
        help_text="Text overlays with position, font, color properties"
    )
    
    # Template relation
    template = models.ForeignKey(
        'core.Template',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='memes'
    )
    
    # User and metadata
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='memes')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PUBLISHED')
    
    # Social metrics
    likes = models.PositiveIntegerField(default=0)
    shares = models.PositiveIntegerField(default=0)
    views = models.PositiveIntegerField(default=0)
    downloads = models.PositiveIntegerField(default=0)
    
    # Categorization and discovery
    tags = models.JSONField(default=list, blank=True)
    category = models.CharField(max_length=50, blank=True)
    is_featured = models.BooleanField(default=False)
    is_trending = models.BooleanField(default=False)
    
    # Moderation
    is_approved = models.BooleanField(default=True)
    is_flagged = models.BooleanField(default=False)
    flagged_reason = models.CharField(max_length=200, blank=True)
    moderated_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='moderated_memes'
    )
    moderated_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'memes'
        verbose_name = 'Meme'
        verbose_name_plural = 'Memes'
        ordering = ['-created_at']
        unique_together = [['created_by', 'title']]
        indexes = [
            models.Index(fields=['status', 'is_approved']),
            models.Index(fields=['created_by', 'status']),
            models.Index(fields=['is_featured', 'is_trending']),
            models.Index(fields=['category']),
            models.Index(fields=['-likes', '-views']),
            models.Index(fields=['-created_at']),
            models.Index(fields=['image_hash']),
            models.Index(fields=['title']),
            models.Index(fields=['created_by', 'title']),
        ]
    
    def __str__(self):
        return f"{self.title} by {self.created_by.username}"
    
    def save(self, *args, **kwargs):
        if self.status == 'PUBLISHED' and not self.published_at:
            self.published_at = timezone.now()
        
        # Calculate image hash for duplicate detection
        if self.image and not self.image_hash:
            try:
                import hashlib
                # Read image file and calculate SHA256 hash
                # Check if file is still open/accessible
                if hasattr(self.image, 'file') and hasattr(self.image.file, 'closed') and not self.image.file.closed:
                    with self.image.open('rb') as f:
                        image_content = f.read()
                        self.image_hash = hashlib.sha256(image_content).hexdigest()
                else:
                    # If file is closed, try to reopen it
                    try:
                        with self.image.open('rb') as f:
                            image_content = f.read()
                            self.image_hash = hashlib.sha256(image_content).hexdigest()
                    except (ValueError, OSError):
                        # If we can't read the file, skip hash calculation
                        print(f"Could not read image file for hash calculation")
            except Exception as e:
                # If hash calculation fails, continue without it
                print(f"Failed to calculate image hash: {e}")
        
        super().save(*args, **kwargs)
    
    def get_image_url(self):
        """Return the appropriate image URL"""
        if self.image:
            from django.conf import settings
            if settings.DEBUG:
                # Use relative URL for development to work with any frontend port
                return self.image.url
            else:
                # In production, return absolute URL
                # Use the Railway public domain for media files
                domain = os.environ.get('RAILWAY_PUBLIC_DOMAIN', 'https://laugh-it-out-memes.up.railway.app')
                return f"{domain}{self.image.url}"
        return self.image_url or ''
    
    def increment_views(self):
        """Increment view count"""
        self.views += 1
        self.save(update_fields=['views'])
    
    def increment_likes(self):
        """Increment like count"""
        self.likes += 1
        self.save(update_fields=['likes'])
    
    def decrement_likes(self):
        """Decrement like count"""
        if self.likes > 0:
            self.likes -= 1
            self.save(update_fields=['likes'])
    
    def increment_shares(self):
        """Increment share count"""
        self.shares += 1
        self.save(update_fields=['shares'])

    def get_performance_score(self):
        """Calculate engagement score"""
        return self.likes * 0.5 + self.shares * 0.3 + self.views * 0.2

    def get_growth_rate(self):
        """Calculate daily growth rate (simplified)"""
        days_since_creation = (timezone.now() - self.created_at).days or 1
        return (self.views + self.likes * 5 + self.shares * 10) / days_since_creation

    @classmethod
    def find_duplicates(cls, title=None, description=None, image_hash=None, user=None):
        """
        Find potential duplicate memes based on various criteria
        
        Args:
            title: Meme title to check
            description: Meme description to check
            image_hash: Image hash to check
            user: User who is uploading (to exclude their own memes)
        
        Returns:
            QuerySet of potential duplicate memes
        """
        queryset = cls.objects.all()
        
        if user:
            queryset = queryset.exclude(created_by=user)
        
        duplicates = []
        
        # Check for title duplicates
        if title:
            title_duplicates = queryset.filter(title__iexact=title.strip())
            if title_duplicates.exists():
                duplicates.extend(title_duplicates)
        
        # Check for description duplicates (if both title and description provided)
        if title and description:
            desc_duplicates = queryset.filter(
                title__iexact=title.strip(),
                description__iexact=description.strip()
            )
            if desc_duplicates.exists():
                duplicates.extend(desc_duplicates)
        
        # Check for image hash duplicates
        if image_hash:
            hash_duplicates = queryset.filter(image_hash=image_hash)
            if hash_duplicates.exists():
                duplicates.extend(hash_duplicates)
        
        # Remove duplicates and return unique results
        seen_ids = set()
        unique_duplicates = []
        for meme in duplicates:
            if meme.meme_id not in seen_ids:
                seen_ids.add(meme.meme_id)
                unique_duplicates.append(meme)
        
        return unique_duplicates


class MemeLike(models.Model):
    """
    Track individual user likes on memes
    """
    meme = models.ForeignKey(Meme, on_delete=models.CASCADE, related_name='user_likes')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='liked_memes')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'meme_likes'
        unique_together = ['meme', 'user']
        verbose_name = 'Meme Like'
        verbose_name_plural = 'Meme Likes'
        indexes = [
            models.Index(fields=['meme', 'user']),
            models.Index(fields=['user', '-created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.username} likes {self.meme.title}"

class AnonymousMemeLike(models.Model):
    """
    Track anonymous likes on memes (no authentication required)
    """
    meme = models.ForeignKey(Meme, on_delete=models.CASCADE, related_name='anonymous_likes')
    anonymous_id = models.CharField(max_length=100, help_text="Anonymous identifier based on IP and user agent")
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'anonymous_meme_likes'
        unique_together = ['meme', 'anonymous_id']
        verbose_name = 'Anonymous Meme Like'
        verbose_name_plural = 'Anonymous Meme Likes'
        indexes = [
            models.Index(fields=['meme', 'anonymous_id']),
        ]
    
    def __str__(self):
        return f"Anonymous user {self.anonymous_id} likes {self.meme.title}"

class GitHubMemeLike(models.Model):
    """
    Track likes for GitHub memes (no local meme database entry)
    """
    github_meme_id = models.CharField(max_length=100, help_text="GitHub meme identifier (e.g., github-sha123)")
    github_meme_title = models.CharField(max_length=200, help_text="GitHub meme title")
    github_meme_url = models.URLField(help_text="GitHub meme URL")
    repository_owner = models.CharField(max_length=100, blank=True, help_text="GitHub repository owner username")
    anonymous_id = models.CharField(max_length=100, help_text="Anonymous identifier based on IP and user agent")
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'github_meme_likes'
        unique_together = ['github_meme_id', 'anonymous_id']
        verbose_name = 'GitHub Meme Like'
        verbose_name_plural = 'GitHub Meme Likes'
        indexes = [
            models.Index(fields=['github_meme_id', 'anonymous_id']),
            models.Index(fields=['-created_at']),
        ]
    
    def __str__(self):
        return f"Anonymous user {self.anonymous_id} likes GitHub meme {self.github_meme_title}"


class MemeShare(models.Model):
    """
    Track meme sharing activities
    """
    SHARE_PLATFORMS = [
        ('FACEBOOK', 'Facebook'),
        ('TWITTER', 'Twitter'),
        ('INSTAGRAM', 'Instagram'),
        ('WHATSAPP', 'WhatsApp'),
        ('TELEGRAM', 'Telegram'),
        ('REDDIT', 'Reddit'),
        ('EMAIL', 'Email'),
        ('DIRECT_LINK', 'Direct Link'),
        ('DOWNLOAD', 'Download'),
    ]
    
    share_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    meme = models.ForeignKey(Meme, on_delete=models.CASCADE, related_name='share_actions')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='shared_memes')
    platform = models.CharField(max_length=20, choices=SHARE_PLATFORMS)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    referrer = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'meme_shares'
        verbose_name = 'Meme Share'
        verbose_name_plural = 'Meme Shares'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['meme', 'platform']),
            models.Index(fields=['user', '-created_at']),
            models.Index(fields=['platform', '-created_at']),
        ]

    def __str__(self):
        return f"{self.user.username} shared {self.meme.title} on {self.platform}"

    @classmethod
    def get_top_platforms(cls, meme):
        """Get top sharing platforms for a meme"""
        platforms = cls.objects.filter(meme=meme).values('platform').annotate(
            count=Count('platform')
        ).order_by('-count')[:3]
        return [{"platform": p['platform'], "count": p['count']} for p in platforms]
    

class MemeView(models.Model):
    """
    Track meme views for analytics
    """
    meme = models.ForeignKey(Meme, on_delete=models.CASCADE, related_name='view_records')
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        null=True, 
        blank=True, 
        related_name='viewed_memes'
    )
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField(blank=True)
    referrer = models.URLField(blank=True)
    session_key = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'meme_views'
        verbose_name = 'Meme View'
        verbose_name_plural = 'Meme Views'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['meme', '-created_at']),
            models.Index(fields=['ip_address', 'session_key']),
            models.Index(fields=['-created_at']),
        ]
    
    def __str__(self):
        user_info = self.user.username if self.user else f"Anonymous ({self.ip_address})"
        return f"{user_info} viewed {self.meme.title}"
    
    @classmethod
    def record_view(cls, meme, request):
        """Record a meme view"""
        cls.objects.create(
            meme=meme,
            ip_address=cls.get_client_ip(request),
            user_agent=request.META.get('HTTP_USER_AGENT', ''),
            referrer=request.META.get('HTTP_REFERER', '')
        )
        meme.increment_views()

    @staticmethod
    def get_client_ip(request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    @classmethod
    def get_daily_views(cls, meme):
        """Get daily views for last 7 days"""
        # Implementation would group by date
        return [{"date": "2023-01-01", "count": 10}]  # Sample

    @classmethod
    def get_demographics(cls, meme):
        """Get viewer demographics (simplified)"""
        # Actual implementation would use GeoIP and device detection
        return {
            "countries": [{"country": "US", "count": 100}],
            "devices": [{"device": "Mobile", "count": 70}]
        }


class MemeCollection(models.Model):
    """
    User collections/playlists of memes
    """
    collection_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='meme_collections')
    memes = models.ManyToManyField(Meme, through='MemeCollectionItem', related_name='collections')
    is_public = models.BooleanField(default=True)
    cover_image = models.ImageField(upload_to='collections/', blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'meme_collections'
        verbose_name = 'Meme Collection'
        verbose_name_plural = 'Meme Collections'
        ordering = ['-updated_at']
        unique_together = ['user', 'name']
    
    def __str__(self):
        return f"{self.name} by {self.user.username}"


class MemeCollectionItem(models.Model):
    """
    Items in meme collections with ordering
    """
    collection = models.ForeignKey(MemeCollection, on_delete=models.CASCADE)
    meme = models.ForeignKey(Meme, on_delete=models.CASCADE)
    order = models.PositiveIntegerField(default=0)
    added_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'meme_collection_items'
        unique_together = ['collection', 'meme']
        ordering = ['order', 'added_at']
    
    def __str__(self):
        return f"{self.meme.title} in {self.collection.name}"
    