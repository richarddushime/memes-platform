from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import EmailValidator
import uuid
from django.utils import timezone
import os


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
            from django.conf import settings
            if settings.DEBUG:
                # Use relative URL for development to work with any frontend port
                return self.profile_image.url
            else:
                # In production, return absolute URL
                from django.contrib.sites.shortcuts import get_current_site
                try:
                    # Try to get the current site domain
                    current_site = get_current_site(None)
                    domain = current_site.domain
                    if not domain.startswith('http'):
                        domain = f"https://{domain}"
                    return f"{domain}{self.profile_image.url}"
                except:
                    # Fallback to environment variable or default
                    domain = os.environ.get('RAILWAY_PUBLIC_DOMAIN', 'https://laugh-it-out-memes.up.railway.app')
                    return f"{domain}{self.profile_image.url}"
        return None  # Return None to indicate no profile image
    
    def get_total_memes_created(self):
        """
        Calculate total memes created by this user
        """
        from memes_ops.models import Meme
        return Meme.objects.filter(created_by=self, status='PUBLISHED', is_approved=True).count()
    
    def get_total_likes_received(self):
        """
        Calculate total likes received by this user's memes
        """
        from memes_ops.models import Meme
        from django.db.models import Sum
        result = Meme.objects.filter(
            created_by=self, 
            status='PUBLISHED', 
            is_approved=True
        ).aggregate(total=Sum('likes'))['total']
        return result or 0
    
    def get_total_views_received(self):
        """
        Calculate total views received by this user's memes
        """
        from memes_ops.models import Meme
        from django.db.models import Sum
        result = Meme.objects.filter(
            created_by=self, 
            status='PUBLISHED', 
            is_approved=True
        ).aggregate(total=Sum('views'))['total']
        return result or 0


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
    """User activity tracking model"""
    ACTIVITY_TYPES = [
        ('LOGIN', 'Login'),
        ('LOGOUT', 'Logout'),
        ('USER_REGISTERED', 'User Registered'),
        ('PROFILE_UPDATED', 'Profile Updated'),
        ('MEME_CREATED', 'Meme Created'),
        ('MEME_LIKED', 'Meme Liked'),
        ('MEME_SHARED', 'Meme Shared'),
        ('PASSWORD_CHANGED', 'Password Changed'),
        ('PASSWORD_RESET_REQUESTED', 'Password Reset Requested'),
        ('PASSWORD_RESET_COMPLETED', 'Password Reset Completed'),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='activities')
    activity_type = models.CharField(max_length=50, choices=ACTIVITY_TYPES)
    activity_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = 'User Activity'
        verbose_name_plural = 'User Activities'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.username} - {self.activity_type}"


class PasswordResetToken(models.Model):
    """Password reset token model"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_reset_tokens')
    token = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    
    class Meta:
        verbose_name = 'Password Reset Token'
        verbose_name_plural = 'Password Reset Tokens'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Reset token for {self.user.username}"
    
    @property
    def is_expired(self):
        """Check if the token has expired"""
        return timezone.now() > self.expires_at
    
    @property
    def is_valid(self):
        """Check if the token is valid and not used"""
        return not self.is_used and not self.is_expired 