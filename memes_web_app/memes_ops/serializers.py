from rest_framework import serializers
from .models import Meme, MemeLike, MemeShare, MemeView, MemeCollection, MemeCollectionItem, AnonymousMemeLike
from users_ops.serializers import UserSerializer
from core.serializers import TemplateListSerializer


class MemeSerializer(serializers.ModelSerializer):
    """
    Full serializer for meme objects
    """
    created_by = UserSerializer(read_only=True)
    template = TemplateListSerializer(read_only=True)
    image_url = serializers.SerializerMethodField()
    is_liked_by_user = serializers.SerializerMethodField()
    like_count = serializers.IntegerField(source='likes', read_only=True)
    share_count = serializers.IntegerField(source='shares', read_only=True)
    view_count = serializers.IntegerField(source='views', read_only=True)
    
    class Meta:
        model = Meme
        fields = (
            'meme_id', 'title', 'description', 'image_url', 'text_overlays',
            'template', 'created_by', 'status', 'like_count', 'share_count',
            'view_count', 'downloads', 'tags', 'category', 'is_featured',
            'is_trending', 'is_approved', 'is_liked_by_user', 'created_at',
            'updated_at', 'published_at'
        )
        read_only_fields = (
            'meme_id', 'created_by', 'like_count', 'share_count',
            'view_count', 'downloads', 'is_featured', 'is_trending',
            'is_approved', 'created_at', 'updated_at', 'published_at'
        )
    
    def get_image_url(self, obj):
        return obj.get_image_url()
    
    def get_is_liked_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # Check for authenticated user likes
            return MemeLike.objects.filter(meme=obj, user=request.user).exists()
        else:
            # Check for anonymous likes
            client_ip = request.META.get('REMOTE_ADDR', '') if request else ''
            user_agent = request.META.get('HTTP_USER_AGENT', '') if request else ''
            anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
            
            return AnonymousMemeLike.objects.filter(
                meme=obj,
                anonymous_id__startswith=anonymous_id
            ).exists()


class MemeCreateSerializer(serializers.ModelSerializer):
    """
    Serializer for creating memes
    """
    template_id = serializers.UUIDField(write_only=True, required=False)
    
    class Meta:
        model = Meme
        fields = (
            'title', 'description', 'image', 'image_url', 'text_overlays',
            'template_id', 'status', 'tags', 'category'
        )
    
    def validate(self, attrs):
        if not attrs.get('image') and not attrs.get('image_url'):
            raise serializers.ValidationError(
                "Either image file or image_url is required."
            )
        
        # Check for duplicate memes
        user = self.context['request'].user
        title = attrs.get('title', '').strip()
        description = attrs.get('description', '').strip()
        
        # Check for title duplicates first (most important)
        if title:
            # Check for exact title match by the same user
            user_title_duplicate = Meme.objects.filter(
                created_by=user,
                title__iexact=title
            ).first()
            
            if user_title_duplicate:
                raise serializers.ValidationError(
                    f"You have already uploaded a meme with the title '{title}'. "
                    "Please use a different title."
                )
            
            # Check for exact title match by any user (global duplicate)
            global_title_duplicate = Meme.objects.filter(
                title__iexact=title
            ).exclude(created_by=user).first()
            
            if global_title_duplicate:
                raise serializers.ValidationError(
                    f"A meme with the title '{title}' already exists on the platform by {global_title_duplicate.created_by.username}. "
                    "Please use a different title."
                )
            
            # Check for similar titles (fuzzy matching)
            similar_titles = Meme.objects.filter(
                title__icontains=title
            ).exclude(created_by=user)[:3]
            
            if similar_titles.exists():
                similar_list = [f"'{t.title}' by {t.created_by.username}" for t in similar_titles]
                raise serializers.ValidationError(
                    f"The title '{title}' is similar to existing memes: {', '.join(similar_list)}. "
                    "Please use a more unique title."
                )
        
        # Check for description duplicates if both title and description provided
        if title and description:
            exact_duplicate = Meme.objects.filter(
                created_by=user,
                title__iexact=title,
                description__iexact=description
            ).first()
            
            if exact_duplicate:
                raise serializers.ValidationError(
                    f"You have already uploaded a meme with the title '{title}' and description '{description}'. "
                    "Please use a different title or description."
                )
        
        return attrs
    
    def create(self, validated_data):
        template_id = validated_data.pop('template_id', None)
        validated_data['created_by'] = self.context['request'].user
        
        if template_id:
            try:
                from core.models import Template
                template = Template.objects.get(template_id=template_id)
                validated_data['template'] = template
                template.increment_usage()  # Increment template usage
            except Template.DoesNotExist:
                pass
        
        # Create the meme first
        meme = super().create(validated_data)
        
        # Check for image hash duplicates after creation
        if meme.image_hash:
            duplicate_meme = Meme.objects.filter(
                image_hash=meme.image_hash
            ).exclude(meme_id=meme.meme_id).first()
            
            if duplicate_meme:
                # Delete the duplicate and raise error
                meme.delete()
                raise serializers.ValidationError(
                    f"This image appears to be a duplicate of '{duplicate_meme.title}' by {duplicate_meme.created_by.username}. "
                    "Please upload a different image."
                )
        
        return meme


class MemeListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for meme lists
    """
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    created_by_profile_image = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    like_count = serializers.IntegerField(source='likes', read_only=True)
    is_liked_by_user = serializers.SerializerMethodField()
    
    class Meta:
        model = Meme
        fields = (
            'meme_id', 'title', 'image_url', 'created_by_username',
            'created_by_profile_image', 'like_count', 'views', 'shares',
            'is_featured', 'is_trending', 'is_liked_by_user', 'created_at'
        )
    
    def get_image_url(self, obj):
        return obj.get_image_url()
    
    def get_created_by_profile_image(self, obj):
        return obj.created_by.get_profile_image_url()
    
    def get_is_liked_by_user(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            # Check for authenticated user likes
            return MemeLike.objects.filter(meme=obj, user=request.user).exists()
        else:
            # Check for anonymous likes
            client_ip = request.META.get('REMOTE_ADDR', '') if request else ''
            user_agent = request.META.get('HTTP_USER_AGENT', '') if request else ''
            anonymous_id = f"{client_ip}_{hash(user_agent) % 10000}"
            
            return AnonymousMemeLike.objects.filter(
                meme=obj,
                anonymous_id__startswith=anonymous_id
            ).exists()


class MemeLikeSerializer(serializers.ModelSerializer):
    """
    Serializer for meme likes
    """
    username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = MemeLike
        fields = ('meme', 'username', 'created_at')
        read_only_fields = ('created_at',)


class MemeShareSerializer(serializers.ModelSerializer):
    """
    Serializer for meme shares
    """
    username = serializers.CharField(source='user.username', read_only=True)
    
    class Meta:
        model = MemeShare
        fields = (
            'share_id', 'meme', 'username', 'platform',
            'created_at'
        )
        read_only_fields = ('share_id', 'created_at')
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        
        # Get additional data from request
        request = self.context.get('request')
        if request:
            validated_data['ip_address'] = self.get_client_ip(request)
            validated_data['user_agent'] = request.META.get('HTTP_USER_AGENT', '')
            validated_data['referrer'] = request.META.get('HTTP_REFERER', '')
        
        # Increment meme share count
        meme = validated_data['meme']
        meme.increment_shares()
        
        return super().create(validated_data)
    
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class MemeAnalyticsSerializer(serializers.Serializer):
    """
    Serializer for meme analytics data
    """
    total_views = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_shares = serializers.IntegerField()
    total_downloads = serializers.IntegerField()
    daily_views = serializers.ListField(child=serializers.DictField())
    top_share_platforms = serializers.ListField(child=serializers.DictField())
    viewer_demographics = serializers.DictField()
    performance_score = serializers.FloatField()


class MemeCollectionSerializer(serializers.ModelSerializer):
    """
    Serializer for meme collections
    """
    user = UserSerializer(read_only=True)
    meme_count = serializers.SerializerMethodField()
    preview_memes = serializers.SerializerMethodField()
    
    class Meta:
        model = MemeCollection
        fields = (
            'collection_id', 'name', 'description', 'user',
            'is_public', 'cover_image', 'meme_count',
            'preview_memes', 'created_at', 'updated_at'
        )
        read_only_fields = ('collection_id', 'user', 'created_at', 'updated_at')
    
    def get_meme_count(self, obj):
        return obj.memes.count()
    
    def get_preview_memes(self, obj):
        # Return first 4 memes as preview
        preview_memes = obj.memes.filter(status='PUBLISHED', is_approved=True)[:4]
        return MemeListSerializer(preview_memes, many=True, context=self.context).data
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class MemeCollectionItemSerializer(serializers.ModelSerializer):
    """
    Serializer for collection items
    """
    meme = MemeListSerializer(read_only=True)
    
    class Meta:
        model = MemeCollectionItem
        fields = ('collection', 'meme', 'order', 'added_at')
        read_only_fields = ('added_at',)


class TrendingMemeSerializer(serializers.Serializer):
    """
    Serializer for trending memes data
    """
    meme = MemeListSerializer()
    trend_score = serializers.FloatField()
    growth_rate = serializers.FloatField()
    time_period = serializers.CharField()


class MemeStatsSerializer(serializers.Serializer):
    """
    Serializer for meme statistics
    """
    total_memes = serializers.IntegerField()
    published_memes = serializers.IntegerField()
    draft_memes = serializers.IntegerField()
    featured_memes = serializers.IntegerField()
    trending_memes = serializers.IntegerField()
    total_views = serializers.IntegerField()
    total_likes = serializers.IntegerField()
    total_shares = serializers.IntegerField()
    avg_engagement_rate = serializers.FloatField()
    top_categories = serializers.ListField(child=serializers.DictField())


class MemeUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating meme information
    """
    class Meta:
        model = Meme
        fields = (
            'title', 'description', 'text_overlays', 'status',
            'tags', 'category'
        )
    
    def validate_status(self, value):
        # Only allow certain status transitions
        if self.instance:
            current_status = self.instance.status
            if current_status == 'FLAGGED' and value != 'FLAGGED':
                # Only moderators can change from FLAGGED status
                request = self.context.get('request')
                if not (request and request.user.is_staff):
                    raise serializers.ValidationError(
                        "Only moderators can change flagged content status."
                    )
        return value
    