# Register your models here.
from django.contrib import admin
from django.utils import timezone
from .models import Template, TemplateCategory, Contribution, AppSettings, ContactForm, GitHubRepositorySubmission


@admin.register(AppSettings)
class AppSettingsAdmin(admin.ModelAdmin):
    list_display = ['key', 'value', 'is_active', 'created_at', 'updated_at']
    search_fields = ['key', 'value']
    list_filter = ['is_active']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(ContactForm)
class ContactFormAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'subject', 'submitted_at', 'is_read']
    list_filter = ['is_read', 'submitted_at']
    search_fields = ['name', 'email', 'subject', 'message']
    readonly_fields = ['submitted_at']
    list_editable = ['is_read']
    date_hierarchy = 'submitted_at'
    
    def mark_as_read(self, request, queryset):
        queryset.update(is_read=True)
    mark_as_read.short_description = "Mark selected submissions as read"
    
    actions = ['mark_as_read']


@admin.register(GitHubRepositorySubmission)
class GitHubRepositorySubmissionAdmin(admin.ModelAdmin):
    list_display = [
        'repository_owner', 
        'repository_name', 
        'status', 
        'submitted_at', 
        'reviewed_at',
        'contact_email'
    ]
    list_filter = ['status', 'submitted_at', 'reviewed_at']
    search_fields = [
        'repository_owner', 
        'repository_name', 
        'description', 
        'contact_email',
        'repository_url'
    ]
    readonly_fields = [
        'submission_id', 
        'submitted_at', 
        'updated_at',
        'repository_owner',
        'repository_name'
    ]
    fieldsets = (
        ('Repository Information', {
            'fields': ('repository_url', 'description', 'contact_email')
        }),
        ('Admin Review', {
            'fields': ('status', 'admin_notes', 'reviewed_by', 'reviewed_at')
        }),
        ('Repository Metadata', {
            'fields': ('repository_owner', 'repository_name', 'repository_description', 'repository_stars', 'repository_language'),
            'classes': ('collapse',)
        }),
        ('System Information', {
            'fields': ('submission_id', 'submitted_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    date_hierarchy = 'submitted_at'
    
    def save_model(self, request, obj, form, change):
        if change and 'status' in form.changed_data:
            obj.reviewed_at = timezone.now()
            obj.reviewed_by = request.user
        super().save_model(request, obj, form, change)
    
    def approve_submissions(self, request, queryset):
        queryset.update(
            status='APPROVED',
            reviewed_at=timezone.now(),
            reviewed_by=request.user
        )
    approve_submissions.short_description = "Approve selected submissions"
    
    def reject_submissions(self, request, queryset):
        queryset.update(
            status='REJECTED',
            reviewed_at=timezone.now(),
            reviewed_by=request.user
        )
    reject_submissions.short_description = "Reject selected submissions"
    
    def mark_integrated(self, request, queryset):
        queryset.update(
            status='INTEGRATED',
            reviewed_at=timezone.now(),
            reviewed_by=request.user
        )
    mark_integrated.short_description = "Mark selected submissions as integrated"
    
    actions = ['approve_submissions', 'reject_submissions', 'mark_integrated']
