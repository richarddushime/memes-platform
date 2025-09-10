from rest_framework import serializers
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import User, UserProfile, UserActivity
from .models import PasswordResetToken


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration
    """
    password = serializers.CharField(write_only=True, validators=[validate_password])
    password_confirm = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = (
            'username', 'email', 'password', 'password_confirm',
            'profile_image'
        )
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("Passwords don't match.")
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        # Create user profile
        UserProfile.objects.create(user=user)
        return user


class UserLoginSerializer(serializers.Serializer):
    """
    Serializer for user login
    """
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    
    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        
        if email and password:
            user = authenticate(email=email, password=password)
            if not user:
                raise serializers.ValidationError('Invalid credentials.')
            if not user.is_active:
                raise serializers.ValidationError('User account is disabled.')
            attrs['user'] = user
        else:
            raise serializers.ValidationError('Both email and password are required.')
        
        return attrs


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for user profile information
    """
    user_id = serializers.UUIDField(source='user.user_id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    profile_image_url = serializers.SerializerMethodField()
    
    class Meta:
        model = UserProfile
        fields = (
            'user_id', 'username', 'email',
            'website', 'social_media_links',
            'preferences', 'profile_image_url'
        )
    
    def get_profile_image_url(self, obj):
        return obj.user.get_profile_image_url()
    

class UserSerializer(serializers.ModelSerializer):
    """
    Serializer for user information
    """
    profile_image_url = serializers.SerializerMethodField()
    meme_count = serializers.SerializerMethodField()
    is_admin = serializers.SerializerMethodField()
    total_memes_created = serializers.SerializerMethodField()
    total_likes_received = serializers.SerializerMethodField()
    total_views_received = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = (
            'user_id', 'username', 'email',
            'profile_image_url', 'is_verified',
            'total_memes_created', 'total_likes_received', 'total_views_received', 'meme_count',
            'created_at', 'last_login', 'is_admin'
        )
        read_only_fields = ('user_id', 'created_at', 'last_login', 'is_admin')
    
    def get_profile_image_url(self, obj):
        return obj.get_profile_image_url()
    
    def get_meme_count(self, obj):
        return obj.memes.count()
    
    def get_is_admin(self, obj):
        return obj.is_staff or obj.is_superuser
    
    def get_total_memes_created(self, obj):
        return obj.get_total_memes_created()
    
    def get_total_likes_received(self, obj):
        return obj.get_total_likes_received()
    
    def get_total_views_received(self, obj):
        return obj.get_total_views_received()


class UserStatsSerializer(serializers.Serializer):
    """
    Serializer for user statistics
    """
    total_memes = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_shares = serializers.IntegerField()
    total_views = serializers.IntegerField()
    total_collections = serializers.IntegerField()
    total_templates_submitted = serializers.IntegerField()
    most_liked_meme = serializers.DictField()
    most_viewed_meme = serializers.DictField()
    recent_activity_count = serializers.IntegerField()
    join_date = serializers.DateTimeField()


class UserActivitySerializer(serializers.ModelSerializer):
    """
    Serializer for user activity tracking
    """
    username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = UserActivity
        fields = (
            'id', 'username', 'activity_type',
            'activity_data', 'created_at'
        )
        read_only_fields = ('id', 'created_at')


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()
    
    def validate_email(self, value):
        """Validate that the email exists in the system"""
        if not User.objects.filter(email=value, is_active=True).exists():
            raise serializers.ValidationError("No user found with this email address.")
        return value


class PasswordResetTokenSerializer(serializers.Serializer):
    token = serializers.CharField()
    
    def validate_token(self, value):
        """Validate that the token exists and is valid"""
        try:
            reset_token = PasswordResetToken.objects.get(token=value)
            if not reset_token.is_valid:
                raise serializers.ValidationError("This password reset link has expired or has already been used.")
        except PasswordResetToken.DoesNotExist:
            raise serializers.ValidationError("Invalid password reset token.")
        return value


class PasswordResetSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(min_length=8, write_only=True)
    confirm_password = serializers.CharField(write_only=True)
    
    def validate(self, attrs):
        """Validate that passwords match and token is valid"""
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError("Passwords do not match.")
        
        try:
            reset_token = PasswordResetToken.objects.get(token=attrs['token'])
            if not reset_token.is_valid:
                raise serializers.ValidationError("This password reset link has expired or has already been used.")
        except PasswordResetToken.DoesNotExist:
            raise serializers.ValidationError("Invalid password reset token.")
        
        return attrs


class UserUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating user information
    """
    class Meta:
        model = User
        fields = (
            'profile_image'
        )
    
    def validate_profile_image(self, value):
        if value:
            # Validate image size (max 5MB)
            if value.size > 5 * 1024 * 1024:
                raise serializers.ValidationError("Image size should be less than 5MB.")
        return value


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating user profile
    """
    class Meta:
        model = UserProfile
        fields = (
            'website', 
            'social_media_links', 'preferences'
        )
    
    def validate_website(self, value):
        if value and not value.startswith(('http://', 'https://')):
            raise serializers.ValidationError("Website URL must start with http:// or https://")
        return value


class PasswordChangeSerializer(serializers.Serializer):
    """
    Serializer for password change
    """
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])
    new_password_confirm = serializers.CharField(write_only=True)
    
    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is incorrect.")
        return value
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['new_password_confirm']:
            raise serializers.ValidationError("New passwords don't match.")
        return attrs
    
    def save(self):
        user = self.context['request'].user
        user.set_password(self.validated_data['new_password'])
        user.save()
        return user
    