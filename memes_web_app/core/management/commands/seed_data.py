"""
Management command to seed the database with initial data
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from core.models import AppSettings
from memes_ops.models import Meme, AnonymousMemeLike, GitHubMemeLike
from users_ops.models import UserActivity
import json
import os

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed the database with initial data'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force seeding even if data already exists',
        )

    def handle(self, *args, **options):
        force = options['force']
        
        self.stdout.write(self.style.SUCCESS('Starting database seeding...'))
        
        with transaction.atomic():
            # Create superuser if it doesn't exist
            if not User.objects.filter(username='admin').exists() or force:
                self.stdout.write('Creating superuser...')
                User.objects.create_superuser(
                    username='admin',
                    email='admin@memesapp.com',
                    password='admin123',
                    first_name='Admin',
                    last_name='User'
                )
                self.stdout.write(self.style.SUCCESS('Superuser created'))
            else:
                self.stdout.write('Superuser already exists, skipping...')

            # Create app settings
            if not AppSettings.objects.filter(key='app_name').exists() or force:
                self.stdout.write('Creating app settings...')
                AppSettings.objects.get_or_create(
                    key='app_name',
                    defaults={'value': 'Memes Web App'}
                )
                AppSettings.objects.get_or_create(
                    key='app_description',
                    defaults={'value': 'A fun platform for sharing and discovering memes'}
                )
                AppSettings.objects.get_or_create(
                    key='max_file_size',
                    defaults={'value': '10485760'}  # 10MB
                )
                AppSettings.objects.get_or_create(
                    key='allowed_file_types',
                    defaults={'value': 'jpg,jpeg,png,gif,webp'}
                )
                self.stdout.write(self.style.SUCCESS('App settings created'))

            # Create sample memes if they don't exist
            if not Meme.objects.exists() or force:
                self.stdout.write('Creating sample memes...')
                
                # Sample meme data
                sample_memes = [
                    {
                        'title': 'Welcome to Memes App!',
                        'description': 'Your first meme on our platform',
                        'image': 'memes/1.jpg',
                        'uploaded_by': User.objects.get(username='admin'),
                        'is_approved': True,
                        'tags': 'welcome,fun,first'
                    },
                    {
                        'title': 'Dev Humor',
                        'description': 'When your code works on the first try',
                        'image': 'memes/devhumor.png',
                        'uploaded_by': User.objects.get(username='admin'),
                        'is_approved': True,
                        'tags': 'programming,humor,code'
                    },
                    {
                        'title': 'Debugging Life',
                        'description': 'The eternal struggle of debugging',
                        'image': 'memes/5.png',
                        'uploaded_by': User.objects.get(username='admin'),
                        'is_approved': True,
                        'tags': 'debugging,programming,life'
                    }
                ]
                
                for meme_data in sample_memes:
                    Meme.objects.get_or_create(
                        title=meme_data['title'],
                        defaults=meme_data
                    )
                
                self.stdout.write(self.style.SUCCESS(f'Created {len(sample_memes)} sample memes'))

            # Create some user activities
            if not UserActivity.objects.exists() or force:
                self.stdout.write('Creating user activities...')
                admin_user = User.objects.get(username='admin')
                
                activities = [
                    {
                        'user': admin_user,
                        'activity_type': 'login',
                        'description': 'User logged in'
                    },
                    {
                        'user': admin_user,
                        'activity_type': 'meme_upload',
                        'description': 'User uploaded a meme'
                    },
                    {
                        'user': admin_user,
                        'activity_type': 'meme_like',
                        'description': 'User liked a meme'
                    }
                ]
                
                for activity_data in activities:
                    UserActivity.objects.get_or_create(
                        user=activity_data['user'],
                        activity_type=activity_data['activity_type'],
                        defaults=activity_data
                    )
                
                self.stdout.write(self.style.SUCCESS(f'Created {len(activities)} user activities'))

        self.stdout.write(self.style.SUCCESS('Database seeding completed successfully!'))
