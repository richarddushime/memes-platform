from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator
import uuid
import os

User = get_user_model()


class Template(models.Model):
    """
    Meme templates that users can use to create memes
    """
    template_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    template_name = models.CharField(max_length=200)
    template_image = models.ImageField(upload_to='templates/')
    template_image_url = models.URLField(blank=True, null=True, help_text="External image URL if not uploaded")
    description = models.TextField(blank=True, help_text="Description of the template")
    
    # Metadata for template usage
    category = models.CharField(max_length=50, blank=True)
    tags = models.JSONField(default=list, blank=True, help_text="Tags for template categorization")
    
    # Template properties
    width = models.PositiveIntegerField(default=500)
    height = models.PositiveIntegerField(default=500)
    text_boxes = models.JSONField(
        default=list, 
        blank=True,
        help_text="Default text box positions and properties"
    )
    
    # User and usage tracking
    submitted_by = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='submitted_templates'
    )
    usage_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'templates'
        verbose_name = 'Template'
        verbose_name_plural = 'Templates'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['category']),
            models.Index(fields=['is_active', 'is_featured']),
            models.Index(fields=['usage_count']),
        ]
    
    def __str__(self):
        return self.template_name
    
    def get_image_url(self):
        """Return the appropriate image URL"""
        if self.template_image:
            from django.conf import settings
            if settings.DEBUG:
                # Use relative URL for development to work with any frontend port
                return self.template_image.url
            else:
                # In production, return absolute URL
                from django.contrib.sites.shortcuts import get_current_site
                try:
                    # Try to get the current site domain
                    current_site = get_current_site(None)
                    domain = current_site.domain
                    if not domain.startswith('http'):
                        domain = f"https://{domain}"
                    return f"{domain}{self.template_image.url}"
                except:
                    # Fallback to environment variable or default
                    domain = os.environ.get('RAILWAY_PUBLIC_DOMAIN', 'https://laugh-it-out-memes.up.railway.app')
                    return f"{domain}{self.template_image.url}"
        return self.template_image_url or ''
    
    def increment_usage(self):
        """Increment usage count"""
        self.usage_count += 1
        self.save(update_fields=['usage_count'])


class TemplateCategory(models.Model):
    """
    Categories for organizing templates
    """
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    
    class Meta:
        db_table = 'template_categories'
        verbose_name = 'Template Category'
        verbose_name_plural = 'Template Categories'
        ordering = ['order', 'name']
    
    def __str__(self):
        return self.name


class Contribution(models.Model):
    """
    User contributions and comments on memes
    """
    CONTRIBUTION_TYPES = [
        ('COMMENT', 'Comment'),
        ('SUGGESTION', 'Suggestion'),
        ('REPORT', 'Report'),
        ('FEEDBACK', 'Feedback'),
    ]
    
    contribution_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='contributions')
    
    # This will be linked to memes via generic foreign key or direct relation
    content_type = models.CharField(max_length=20, default='MEME')
    object_id = models.UUIDField()  # ID of the meme or other object
    
    contribution_type = models.CharField(max_length=20, choices=CONTRIBUTION_TYPES, default='COMMENT')
    comment_text = models.TextField()
    
    # Moderation fields
    is_approved = models.BooleanField(default=True)
    is_flagged = models.BooleanField(default=False)
    flagged_reason = models.CharField(max_length=200, blank=True)
    
    # Interaction fields
    likes = models.PositiveIntegerField(default=0)
    parent = models.ForeignKey(
        'self', 
        null=True, 
        blank=True, 
        on_delete=models.CASCADE, 
        related_name='replies'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'contributions'
        verbose_name = 'Contribution'
        verbose_name_plural = 'Contributions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['object_id', 'content_type']),
            models.Index(fields=['is_approved', 'is_flagged']),
        ]
    
    def __str__(self):
        return f"{self.user.username} - {self.contribution_type} on {self.content_type}"


class AppSettings(models.Model):
    """Application settings model"""
    key = models.CharField(max_length=100, unique=True)
    value = models.TextField()
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'App Setting'
        verbose_name_plural = 'App Settings'

    def __str__(self):
        return f"{self.key}: {self.value}"
    
    @classmethod
    def get_setting(cls, key, default=None):
        """Get a setting value by key"""
        try:
            setting = cls.objects.get(key=key, is_active=True)
            return setting.value
        except cls.DoesNotExist:
            return default


class ContactForm(models.Model):
    """Contact form submission model"""
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200)
    message = models.TextField()
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    
    class Meta:
        verbose_name = 'Contact Form Submission'
        verbose_name_plural = 'Contact Form Submissions'
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.name} - {self.subject} ({self.submitted_at.strftime('%Y-%m-%d')})"
        