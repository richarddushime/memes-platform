from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import EmailValidator
import uuid


class User(AbstractUser):
    """
    Custom User model extending Django's AbstractUser
    """
    user_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(validators=[EmailValidator()], unique=True)
    
    # Override first_name and last_name to make them optional
    first_name = models.CharField(max_length=150, blank=True, null=True)
    last_name = models.CharField(max_length=150, blank=True, null=True)
    profile_image = models.ImageField(
        upload_to='profile_images/', 
        null=True, 
        blank=True,
        help_text="Optional profile image"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    is_verified = models.BooleanField(default=False, help_text="Verified user status")
    total_memes_created = models.PositiveIntegerField(default=0)
    total_likes_received = models.PositiveIntegerField(default=0)
    
    USERNAME_FIELD = 'email'  # Use email as the login field
    REQUIRED_FIELDS = ['username']  # Required fields besides email and password
    
    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.username} ({self.email})"
        
    def get_profile_image_url(self):
        """Return profile image URL or default"""
        if self.profile_image:
            # Return full URL for development
            from django.conf import settings
            if settings.DEBUG:
                return f"http://localhost:8000{self.profile_image.url}"
            return self.profile_image.url
        return None  # Return None to indicate no profile image


class UserProfile(models.Model):
    """
    Extended user profile information
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    website = models.URLField(blank=True)
    social_media_links = models.JSONField(default=dict, blank=True)
    preferences = models.JSONField(default=dict, blank=True)
    
    class Meta:
        db_table = 'user_profiles'
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'
    
    def __str__(self):
        return f"Profile of {self.user.username}"


class UserActivity(models.Model):
    """
    Track user activities and engagement
    """
    ACTIVITY_TYPES = [
        ('MEME_CREATED', 'Meme Created'),
        ('MEME_LIKED', 'Meme Liked'),
        ('MEME_SHARED', 'Meme Shared'),
        ('TEMPLATE_SUBMITTED', 'Template Submitted'),
        ('COMMENT_POSTED', 'Comment Posted'),
        ('PROFILE_UPDATED', 'Profile Updated'),
        ('LOGIN', 'User Login'),
        ('LOGOUT', 'User Logout'),
        ('USER_REGISTERED', 'User Registered'),
    ]
    
    activity_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='activities')
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES)
    object_id = models.UUIDField(null=True, blank=True)  # ID of the related object
    activity_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'user_activities'
        verbose_name = 'User Activity'
        verbose_name_plural = 'User Activities'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.username} - {self.activity_type}"
    