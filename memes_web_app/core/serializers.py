from rest_framework import serializers
from .models import Template, TemplateCategory, Contribution, AppSettings, ContactForm
from users_ops.serializers import UserSerializer


class TemplateCategorySerializer(serializers.ModelSerializer):
    """
    Serializer for template categories
    """
    template_count = serializers.SerializerMethodField()
    
    class Meta:
        model = TemplateCategory
        fields = (
            'id', 'name', 'slug', 'description', 'icon',
            'is_active', 'order', 'template_count'
        )
    
    def get_template_count(self, obj):
        return obj.template_set.filter(is_active=True).count()


class TemplateSerializer(serializers.ModelSerializer):
    """
    Serializer for meme templates
    """
    submitted_by = UserSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Template
        fields = (
            'template_id', 'template_name', 'description', 'image_url',
            'category', 'category_name', 'tags', 'width', 'height',
            'text_boxes', 'submitted_by', 'usage_count', 'is_active',
            'is_featured', 'created_at', 'updated_at'
        )
        read_only_fields = (
            'template_id', 'submitted_by', 'usage_count', 
            'created_at', 'updated_at'
        )
    
    def get_image_url(self, obj):
        return obj.get_image_url()
    
    def get_category_name(self, obj):
        try:
            category = TemplateCategory.objects.get(slug=obj.category)
            return category.name
        except TemplateCategory.DoesNotExist:
            return obj.category


class TemplateCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating templates
    """
    class Meta:
        model = Template
        fields = (
            'template_name', 'template_image', 'template_image_url',
            'description', 'category', 'tags', 'width', 'height',
            'text_boxes'
        )
    
    def validate(self, attrs):
        if not attrs.get('template_image') and not attrs.get('template_image_url'):
            raise serializers.ValidationError(
                "Either template_image or template_image_url is required."
            )
        return attrs
    
    def create(self, validated_data):
        validated_data['submitted_by'] = self.context['request'].user
        return super().create(validated_data)


class TemplateListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for template lists
    """
    image_url = serializers.SerializerMethodField()
    name = serializers.CharField(source='template_name', read_only=True)
    submitted_by_username = serializers.CharField(source='submitted_by.username', read_only=True)
    
    class Meta:
        model = Template
        fields = (
            'template_id', 'name', 'image_url', 'category',
            'usage_count', 'is_featured', 'submitted_by_username', 'created_at'
        )
    
    def get_image_url(self, obj):
        return obj.get_image_url()


class ContributionSerializer(serializers.ModelSerializer):
    """
    Serializer for contributions/comments
    """
    user = UserSerializer(read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    replies = serializers.SerializerMethodField()
    
    class Meta:
        model = Contribution
        fields = (
            'contribution_id', 'user', 'username', 'content_type',
            'object_id', 'contribution_type', 'comment_text',
            'is_approved', 'is_flagged', 'likes', 'parent',
            'replies', 'created_at', 'updated_at'
        )
        read_only_fields = (
            'contribution_id', 'user', 'is_approved', 'is_flagged',
            'likes', 'created_at', 'updated_at'
        )
    
    def get_replies(self, obj):
        if obj.replies.exists():
            return ContributionSerializer(
                obj.replies.filter(is_approved=True), 
                many=True, 
                context=self.context
            ).data
        return []
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class ContributionCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating contributions
    """
    class Meta:
        model = Contribution
        fields = (
            'content_type', 'object_id', 'contribution_type',
            'comment_text', 'parent'
        )
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class AppSettingsSerializer(serializers.ModelSerializer):
    """
    Serializer for app settings
    """
    class Meta:
        model = AppSettings
        fields = ['key', 'value', 'description', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['created_at', 'updated_at']


class ContactFormSerializer(serializers.ModelSerializer):
    """
    Serializer for contact form submissions
    """
    class Meta:
        model = ContactForm
        fields = ['name', 'email', 'subject', 'message']
    
    def validate_email(self, value):
        """Validate email format"""
        if not value or '@' not in value:
            raise serializers.ValidationError("Please enter a valid email address.")
        return value
    
    def validate_message(self, value):
        """Validate message length"""
        if len(value.strip()) < 10:
            raise serializers.ValidationError("Message must be at least 10 characters long.")
        return value


class SearchResultSerializer(serializers.Serializer):
    """
    Serializer for search results
    """
    memes = serializers.ListField(child=serializers.DictField())
    templates = serializers.ListField(child=serializers.DictField())
    users = serializers.ListField(child=serializers.DictField())
    total_results = serializers.IntegerField()
    search_time = serializers.FloatField()


class AppStatsSerializer(serializers.Serializer):
    """
    Serializer for application statistics
    """
    total_users = serializers.IntegerField()
    total_memes = serializers.IntegerField()
    total_templates = serializers.IntegerField()
    total_views = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_shares = serializers.IntegerField()
    memes_created_today = serializers.IntegerField()
    new_users_today = serializers.IntegerField()
    popular_categories = serializers.ListField(child=serializers.DictField())
    trending_templates = serializers.ListField(child=serializers.DictField())


class FlaggedContentSerializer(serializers.Serializer):
    """
    Serializer for flagged content moderation
    """
    content_type = serializers.CharField()
    content_id = serializers.UUIDField()
    content_title = serializers.CharField()
    flagged_by = serializers.CharField()
    flag_reason = serializers.CharField()
    flag_count = serializers.IntegerField()
    created_at = serializers.DateTimeField()
    status = serializers.CharField()
    