# 🚨 Production Troubleshooting Guide

## **"Server error. Please try again later." - Quick Diagnosis**

This error indicates a **500 Internal Server Error** from your backend API. Here's how to diagnose and fix it:

### **🔍 Step 1: Use the Debug Panel**

1. **Open the Debug Panel**: Click the red bug icon (🐛) in the bottom-left corner of the memes page
2. **Run Diagnostic Tests**: Click "Run Tests" to check:
   - API Health Check
   - GitHub API connectivity
   - Environment configuration
3. **Check Debug Logs**: Review the detailed error logs

### **🔧 Step 2: Common Issues & Solutions**

#### **Issue 1: Backend API is Down**
**Symptoms:**
- 500 status code
- "Server error" message
- API Health Check fails

**Solutions:**
1. **Check Railway Deployment**:
   ```bash
   # Check if your Railway app is running
   # Go to: https://railway.app/dashboard
   # Look for your "laugh-it-out-memes" project
   ```

2. **Check Railway Logs**:
   - Go to your Railway project dashboard
   - Click on "Deployments" tab
   - Check the latest deployment logs for errors

3. **Restart the Service**:
   - In Railway dashboard, click "Redeploy"
   - Or restart the service if it's stuck

#### **Issue 2: Database Connection Problems**
**Symptoms:**
- 500 errors on all API calls
- Database-related error messages

**Solutions:**
1. **Check Database Status**:
   - In Railway dashboard, check if PostgreSQL service is running
   - Verify database connection string

2. **Run Database Migrations**:
   ```bash
   # In Railway console or locally
   python manage.py migrate
   ```

3. **Check Environment Variables**:
   - Verify `DATABASE_URL` is set correctly in Railway
   - Check if database credentials are valid

#### **Issue 3: CORS Configuration Issues**
**Symptoms:**
- 500 errors from frontend
- CORS-related error messages in browser console

**Solutions:**
1. **Check CORS Settings** in `memes_web_app/settings.py`:
   ```python
   CORS_ALLOWED_ORIGINS = [
       'http://localhost:3000',
       'http://127.0.0.1:3000',
       'https://laugh-it-out-memes.vercel.app',
       'https://laugh-it-out-memes-y583n9r5g-richarddushimes-projects.vercel.app',
   ]
   ```

2. **Add Your Production Domain**:
   - Add your Vercel domain to `CORS_ALLOWED_ORIGINS`
   - Or set `CORS_ALLOWED_ORIGINS` environment variable in Railway

#### **Issue 4: Missing Environment Variables**
**Symptoms:**
- 500 errors on startup
- Configuration-related errors

**Solutions:**
1. **Check Required Environment Variables** in Railway:
   - `SECRET_KEY`
   - `DATABASE_URL`
   - `DEBUG=False`

2. **Verify GitHub Token** (if using GitHub features):
   - `NEXT_PUBLIC_GITHUB_TOKEN` in Vercel environment variables

### **🔧 Step 3: Backend-Specific Debugging**

#### **Check Django Logs**
1. **Enable Debug Logging** (temporarily):
   ```python
   # In settings.py, add:
   LOGGING = {
       'version': 1,
       'disable_existing_loggers': False,
       'handlers': {
           'console': {
               'class': 'logging.StreamHandler',
           },
       },
       'loggers': {
           'django': {
               'handlers': ['console'],
               'level': 'DEBUG',
           },
       },
   }
   ```

2. **Check Railway Logs**:
   - Go to Railway dashboard
   - Click on your service
   - Check "Logs" tab for error messages

#### **Test API Endpoints Directly**
1. **Health Check**:
   ```bash
   curl https://laugh-it-out-memes.up.railway.app/api/health/
   ```

2. **Test Memes Endpoint**:
   ```bash
   curl https://laugh-it-out-memes.up.railway.app/api/memes/
   ```

### **🔧 Step 4: Frontend-Specific Debugging**

#### **Check Browser Console**
1. **Open Developer Tools** (F12)
2. **Check Console Tab** for:
   - CORS errors
   - Network errors
   - JavaScript errors

3. **Check Network Tab** for:
   - Failed API requests
   - Response status codes
   - Response headers

#### **Check Environment Variables**
1. **Verify API URL**:
   ```javascript
   console.log('API URL:', process.env.NEXT_PUBLIC_API_URL);
   ```

2. **Check GitHub Token**:
   ```javascript
   console.log('GitHub Token:', !!process.env.NEXT_PUBLIC_GITHUB_TOKEN);
   ```

### **🔧 Step 5: Quick Fixes**

#### **Immediate Actions**
1. **Restart Railway Service**:
   - Go to Railway dashboard
   - Click "Redeploy" on your service

2. **Clear Browser Cache**:
   - Hard refresh (Ctrl+Shift+R)
   - Clear localStorage and sessionStorage

3. **Check Service Status**:
   - Verify Railway service is running
   - Check if database is accessible

#### **Environment Variable Fixes**
1. **Railway Environment Variables**:
   ```
   SECRET_KEY=your-secret-key-here
   DEBUG=False
   DATABASE_URL=postgresql://...
   ```

2. **Vercel Environment Variables**:
   ```
   NEXT_PUBLIC_API_URL=https://laugh-it-out-memes.up.railway.app/api
   NEXT_PUBLIC_GITHUB_TOKEN=your-github-token-here
   ```

### **🔧 Step 6: Advanced Debugging**

#### **Enable Detailed Logging**
1. **Add to Django settings.py**:
   ```python
   if not DEBUG:
       LOGGING = {
           'version': 1,
           'disable_existing_loggers': False,
           'handlers': {
               'console': {
                   'class': 'logging.StreamHandler',
               },
           },
           'loggers': {
               'django': {
                   'handlers': ['console'],
                   'level': 'INFO',
               },
               'memes_ops': {
                   'handlers': ['console'],
                   'level': 'DEBUG',
               },
           },
       }
   ```

#### **Database Debugging**
1. **Check Database Connection**:
   ```python
   # In Django shell
   from django.db import connection
   connection.ensure_connection()
   ```

2. **Check Migrations**:
   ```python
   # In Django shell
   from django.db import migrations
   print(migrations.get_migration_status())
   ```

### **📞 Getting Help**

If the issue persists:

1. **Collect Debug Information**:
   - Use the Debug Panel to collect logs
   - Copy the debug logs and environment info
   - Take screenshots of error messages

2. **Check Railway Status**:
   - Visit: https://status.railway.app/
   - Check if there are any service outages

3. **Check Vercel Status**:
   - Visit: https://vercel-status.com/
   - Check if there are any deployment issues

### **🚀 Prevention**

To prevent future issues:

1. **Monitor Service Health**:
   - Set up Railway monitoring
   - Use the debug panel regularly

2. **Environment Management**:
   - Keep environment variables organized
   - Use different tokens for different environments

3. **Regular Maintenance**:
   - Update dependencies regularly
   - Monitor error logs
   - Test deployments before going live

---

**Remember**: The Debug Panel is your best friend for diagnosing production issues! 🐛
