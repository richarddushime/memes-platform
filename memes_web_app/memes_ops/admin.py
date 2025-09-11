from django.contrib import admin
from django import forms
from .models import Meme, MemeLike, AnonymousMemeLike, GitHubMemeLike, MemeShare, MemeView, MemeCollection, MemeCollectionItem
from django.utils import timezone

class MemeAdminForm(forms.ModelForm):
    class Meta:
        model = Meme
        fields = '__all__'
    
    def clean(self):
        cleaned_data = super().clean()
        
        # Ensure at least one image source is provided
        image = cleaned_data.get('image')
        image_url = cleaned_data.get('image_url')
        
        if not image and not image_url:
            raise forms.ValidationError("Either an image file or image URL must be provided.")
        
        return cleaned_data

@admin.register(Meme)
class MemeAdmin(admin.ModelAdmin):
    form = MemeAdminForm
    list_display = ['title', 'created_by', 'status', 'is_approved', 'is_featured', 'is_trending', 'likes', 'views', 'created_at']
    list_filter = ['status', 'is_approved', 'is_featured', 'is_trending', 'category', 'created_at']
    search_fields = ['title', 'description', 'created_by__username', 'tags']
    readonly_fields = ['meme_id', 'created_at', 'updated_at', 'published_at']
    list_editable = ['status', 'is_approved', 'is_featured', 'is_trending']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('title', 'description', 'category', 'tags')
        }),
        ('Image', {
            'fields': ('image', 'image_url', 'thumbnail', 'text_overlays')
        }),
        ('Template', {
            'fields': ('template',)
        }),
        ('User & Status', {
            'fields': ('created_by', 'status', 'is_approved', 'is_featured', 'is_trending')
        }),
        ('Social Metrics', {
            'fields': ('likes', 'shares', 'views', 'downloads')
        }),
        ('Moderation', {
            'fields': ('is_flagged', 'flagged_reason', 'moderated_by', 'moderated_at')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at', 'published_at')
        }),
    )
    
    def save_model(self, request, obj, form, change):
        try:
            if change and 'status' in form.changed_data:
                obj.moderated_by = request.user
                obj.moderated_at = timezone.now()
            
            # Handle file upload issues
            try:
                super().save_model(request, obj, form, change)
            except ValueError as e:
                if "I/O operation on closed file" in str(e):
                    # If file is closed, try to reopen it or skip file processing
                    if hasattr(obj, 'image') and obj.image:
                        # Reset the file field to avoid the closed file issue
                        obj.image = None
                    super().save_model(request, obj, form, change)
                else:
                    raise e
        except Exception as e:
            # Log the error for debugging
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error saving meme in admin: {str(e)}")
            logger.error(f"Form data: {form.cleaned_data}")
            logger.error(f"Object data: {obj.__dict__}")
            raise e
    
    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        return form
    
    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "created_by":
            kwargs["queryset"] = db_field.related_model.objects.filter(is_active=True)
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

@admin.register(MemeLike)
class MemeLikeAdmin(admin.ModelAdmin):
    list_display = ['user', 'meme', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'meme__title']
    readonly_fields = ['created_at']
    date_hierarchy = 'created_at'

@admin.register(AnonymousMemeLike)
class AnonymousMemeLikeAdmin(admin.ModelAdmin):
    list_display = ['anonymous_id', 'meme', 'created_at']
    list_filter = ['created_at']
    search_fields = ['anonymous_id', 'meme__title']
    readonly_fields = ['created_at']
    date_hierarchy = 'created_at'

@admin.register(GitHubMemeLike)
class GitHubMemeLikeAdmin(admin.ModelAdmin):
    list_display = ['anonymous_id', 'github_meme_title', 'github_meme_id', 'created_at']
    list_filter = ['created_at']
    search_fields = ['anonymous_id', 'github_meme_title', 'github_meme_id']
    readonly_fields = ['created_at']
    date_hierarchy = 'created_at'

@admin.register(MemeShare)
class MemeShareAdmin(admin.ModelAdmin):
    list_display = ['user', 'meme', 'platform', 'created_at']
    list_filter = ['platform', 'created_at']
    search_fields = ['user__username', 'meme__title', 'platform']
    readonly_fields = ['share_id', 'created_at']
    date_hierarchy = 'created_at'

@admin.register(MemeView)
class MemeViewAdmin(admin.ModelAdmin):
    list_display = ['user', 'meme', 'ip_address', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'meme__title', 'ip_address']
    readonly_fields = ['created_at']
    date_hierarchy = 'created_at'

@admin.register(MemeCollection)
class MemeCollectionAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'is_public', 'created_at']
    list_filter = ['is_public', 'created_at']
    search_fields = ['name', 'description', 'user__username']
    list_editable = ['is_public']
    readonly_fields = ['collection_id', 'created_at', 'updated_at']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Collection Info', {
            'fields': ('name', 'description', 'user', 'is_public', 'cover_image')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )

@admin.register(MemeCollectionItem)
class MemeCollectionItemAdmin(admin.ModelAdmin):
    list_display = ['collection', 'meme', 'order', 'added_at']
    list_filter = ['added_at', 'collection']
    search_fields = ['collection__name', 'meme__title']
    readonly_fields = ['added_at']
    date_hierarchy = 'added_at'
