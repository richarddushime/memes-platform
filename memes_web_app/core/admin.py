from django.contrib import admin
from django.utils import timezone
from .models import Template, TemplateCategory, Contribution, AppSettings, ContactForm, GitHubRepositorySubmission

@admin.register(Template)
class TemplateAdmin(admin.ModelAdmin):
    list_display = ['template_name', 'category', 'submitted_by', 'usage_count', 'is_active', 'is_featured', 'created_at']
    list_filter = ['category', 'is_active', 'is_featured', 'created_at']
    search_fields = ['template_name', 'description', 'submitted_by__username']
    readonly_fields = ['template_id', 'created_at', 'updated_at', 'usage_count']
    list_editable = ['is_active', 'is_featured']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('template_name', 'description', 'category', 'tags')
        }),
        ('Image', {
            'fields': ('template_image', 'template_image_url', 'width', 'height')
        }),
        ('Properties', {
            'fields': ('text_boxes', 'usage_count', 'is_active', 'is_featured')
        }),
        ('User & Timestamps', {
            'fields': ('submitted_by', 'created_at', 'updated_at')
        }),
    )

@admin.register(TemplateCategory)
class TemplateCategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'is_active', 'order']
    list_filter = ['is_active']
    search_fields = ['name', 'description']
    list_editable = ['is_active', 'order']
    prepopulated_fields = {'slug': ('name',)}

@admin.register(Contribution)
class ContributionAdmin(admin.ModelAdmin):
    list_display = ['user', 'contribution_type', 'content_type', 'is_approved', 'is_flagged', 'likes', 'created_at']
    list_filter = ['contribution_type', 'is_approved', 'is_flagged', 'created_at']
    search_fields = ['user__username', 'comment_text', 'flagged_reason']
    readonly_fields = ['contribution_id', 'created_at', 'updated_at']
    list_editable = ['is_approved', 'is_flagged']
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Content', {
            'fields': ('user', 'contribution_type', 'content_type', 'object_id', 'comment_text', 'parent')
        }),
        ('Moderation', {
            'fields': ('is_approved', 'is_flagged', 'flagged_reason')
        }),
        ('Interaction', {
            'fields': ('likes',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )

@admin.register(AppSettings)
class AppSettingsAdmin(admin.ModelAdmin):
    list_display = ['key', 'value', 'is_active', 'created_at', 'updated_at']
    list_filter = ['is_active', 'created_at']
    search_fields = ['key', 'value', 'description']
    list_editable = ['is_active']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Setting', {
            'fields': ('key', 'value', 'description', 'is_active')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at')
        }),
    )

@admin.register(ContactForm)
class ContactFormAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subject', 'is_read', 'submitted_at']
    list_filter = ['is_read', 'submitted_at']
    search_fields = ['name', 'email', 'subject', 'message']
    list_editable = ['is_read']
    readonly_fields = ['submitted_at']
    date_hierarchy = 'submitted_at'
    
    fieldsets = (
        ('Contact Information', {
            'fields': ('name', 'email', 'subject')
        }),
        ('Message', {
            'fields': ('message',)
        }),
        ('Status', {
            'fields': ('is_read', 'submitted_at')
        }),
    )

@admin.register(GitHubRepositorySubmission)
class GitHubRepositorySubmissionAdmin(admin.ModelAdmin):
    list_display = ['repository_name', 'repository_owner', 'status', 'contact_email', 'submitted_at', 'reviewed_by']
    list_filter = ['status', 'submitted_at', 'reviewed_at']
    search_fields = ['repository_name', 'repository_owner', 'description', 'contact_email']
    readonly_fields = ['submission_id', 'submitted_at', 'updated_at']
    list_editable = ['status']
    date_hierarchy = 'submitted_at'
    
    fieldsets = (
        ('Repository Information', {
            'fields': ('repository_url', 'repository_name', 'repository_owner', 'repository_path', 'repository_description')
        }),
        ('Submission Details', {
            'fields': ('description', 'contact_email', 'repository_stars', 'repository_language')
        }),
        ('Review', {
            'fields': ('status', 'admin_notes', 'reviewed_by', 'reviewed_at')
        }),
        ('Timestamps', {
            'fields': ('submitted_at', 'updated_at')
        }),
    )
    
    def save_model(self, request, obj, form, change):
        if change and 'status' in form.changed_data:
            obj.reviewed_by = request.user
            obj.reviewed_at = timezone.now()
        super().save_model(request, obj, form, change)
