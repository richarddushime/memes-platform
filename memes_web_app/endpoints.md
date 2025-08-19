# Memes Web App API Endpoints

## **Authentication** 
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/login/` - Login with email/password
- `POST /api/auth/logout/` - Logout (blacklist refresh token)
- `POST /api/auth/refresh/` - Refresh JWT access token
- `POST /api/auth/token/` - JWT token obtain (Django REST framework)
- `POST /api/auth/token/refresh/` - JWT token refresh (Django REST framework)
- `POST /api/auth/token/verify/` - JWT token verify (Django REST framework)

## **User Management** 
- `GET /api/users/` - List users (with pagination)
- `GET /api/users/{user_id}/` - Get user profile
- `PUT /api/users/{user_id}/` - Update user
- `PATCH /api/users/{user_id}/` - Partial update user
- `DELETE /api/users/{user_id}/` - Delete user
- `GET /api/users/{user_id}/stats/` - Get user statistics
- `GET /api/users/{user_id}/activity/` - Get user activity
- `GET /api/users/{user_id}/memes/` - Get user's memes
- `GET /api/users/{user_id}/collections/` - Get user's collections
- `POST /api/users/{user_id}/follow/` - Follow user
- `POST /api/users/{user_id}/unfollow/` - Unfollow user

## **User Profiles** 
- `GET /api/profiles/` - List user profiles
- `POST /api/profiles/` - Create user profile
- `GET /api/profiles/{id}/` - Get user profile details
- `PUT /api/profiles/{id}/` - Update user profile
- `PATCH /api/profiles/{id}/` - Partial update user profile
- `DELETE /api/profiles/{id}/` - Delete user profile
- `GET /api/profile/me/` - Get current user profile
- `PUT /api/profile/update/` - Update current user profile
- `POST /api/profile/upload-image/` - Upload profile image

## **User Activities** 
- `GET /api/activities/` - List user activities
- `GET /api/activities/{activity_id}/` - Get activity details
- `GET /api/my-activity/` - Get current user's activity

## **Meme Management** 
- `GET /api/memes/` - List memes (with pagination)
- `POST /api/memes/` - Create meme
- `GET /api/memes/{meme_id}/` - Get meme details
- `PUT /api/memes/{meme_id}/` - Update meme
- `PATCH /api/memes/{meme_id}/` - Partial update meme
- `DELETE /api/memes/{meme_id}/` - Delete meme
- `POST /api/memes/{meme_id}/like/` - Like meme
- `POST /api/memes/{meme_id}/unlike/` - Unlike meme
- `POST /api/memes/{meme_id}/share/` - Share meme
- `POST /api/memes/{meme_id}/view/` - Record meme view
- `GET /api/memes/{meme_id}/analytics/` - Get meme analytics
- `GET /api/trending/` - Get trending memes
- `GET /api/popular/` - Get popular memes
- `GET /api/my-memes/` - Get current user's memes
- `GET /api/liked-memes/` - Get current user's liked memes

## **Collection Management** 
- `GET /api/collections/` - List collections
- `POST /api/collections/` - Create collection
- `GET /api/collections/{collection_id}/` - Get collection details
- `PUT /api/collections/{collection_id}/` - Update collection
- `PATCH /api/collections/{collection_id}/` - Partial update collection
- `DELETE /api/collections/{collection_id}/` - Delete collection
- `GET /api/collections/{collection_id}/memes/` - Get collection memes
- `POST /api/collections/{collection_id}/memes/{meme_id}/add/` - Add meme to collection
- `DELETE /api/collections/{collection_id}/memes/{meme_id}/remove/` - Remove meme from collection

## **Template Management** 
- `GET /api/templates/` - List templates (with pagination)
- `POST /api/templates/` - Create template
- `GET /api/templates/{template_id}/` - Get template details
- `PUT /api/templates/{template_id}/` - Update template
- `PATCH /api/templates/{template_id}/` - Partial update template
- `DELETE /api/templates/{template_id}/` - Delete template
- `GET /api/templates/featured/` - Get featured templates
- `GET /api/templates/popular/` - Get popular templates
- `POST /api/templates/{template_id}/use/` - Use template

## **Template Categories** 
- `GET /api/categories/` - List template categories
- `GET /api/categories/{slug}/` - Get category details
- `GET /api/categories/{slug}/templates/` - Get templates by category

## **Search** 
- `GET /api/search/` - Unified search (stub implementation)
- `GET /api/search/memes/` - Search memes by title, description, or tags
- `GET /api/search/templates/` - Search templates (stub implementation)
- `GET /api/search/users/` - Search users by username or name

## **Statistics & Analytics** 
- `GET /api/stats/overview/` - Application statistics
- `GET /api/stats/trending/` - Trending content statistics

## **Moderation** 
- `GET /api/moderation/flagged-content/` - Get flagged content (admin)
- `GET /api/moderation/pending-approval/` - Get content pending approval (admin)

## **Contributions** 
- `GET /api/contributions/` - List user contributions
- `POST /api/contributions/` - Create contribution
- `GET /api/contributions/{contribution_id}/` - Get contribution details
- `PUT /api/contributions/{contribution_id}/` - Update contribution
- `PATCH /api/contributions/{contribution_id}/` - Partial update contribution
- `DELETE /api/contributions/{contribution_id}/` - Delete contribution

## **Application Settings** 
- `GET /api/settings/` - List application settings (admin)
- `GET /api/settings/{key}/` - Get specific setting (admin)

## **API Documentation** 
- `GET /swagger/` - Swagger UI documentation
- `GET /swagger/?format=openapi` - OpenAPI schema
- `GET /redoc/` - ReDoc documentation

## **Notes**
- All endpoints support pagination where applicable
- Authentication is required for most endpoints (except public read operations)
- JWT tokens are used for authentication
- File uploads are supported for images
- UUIDs are used for most resource identifiers
- CORS is configured for frontend integration