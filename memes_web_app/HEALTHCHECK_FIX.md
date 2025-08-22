# 🔧 Fix Railway Healthcheck Failure

## 🚨 Error: 1/1 replicas never became healthy!

This means Railway's healthcheck is failing and the app can't start properly.

## 🔍 Common Causes

1. **Database connection issues** - App can't connect to PostgreSQL
2. **Port binding issues** - Gunicorn not binding to correct port
3. **Dependencies missing** - Python packages not installed
4. **Startup command failing** - Migrations or collectstatic failing

## ✅ Quick Fixes

### Fix 1: Check Railway Logs
```bash
railway logs
```
Look for specific error messages in the logs.

### Fix 2: Verify Database Connection
Make sure your PostgreSQL service is connected to your Django app in Railway dashboard.

### Fix 3: Test Locally
```bash
# Test if the app starts locally
python manage.py check
python manage.py runserver
```

### Fix 4: Simplified Startup Command
If the issue persists, try a simpler startup command in `railway.toml`:

```toml
[deploy]
startCommand = "gunicorn memes_web_app.wsgi:application --bind 0.0.0.0:$PORT"
```

## 🔧 Step-by-Step Debugging

### Step 1: Check Railway Variables
In Railway dashboard, verify these variables are set:
- `SECRET_KEY`
- `DEBUG=False`
- `DJANGO_SETTINGS_MODULE=memes_web_app.settings`
- `DATABASE_URL` (should be auto-injected if database is connected)

### Step 2: Test Health Check Endpoint
Once deployed, test the health check:
```
https://your-app.railway.app/health/
```

### Step 3: Check Database Connection
```bash
# In Railway shell
railway shell
python manage.py check --database default
```

### Step 4: Manual Startup Test
```bash
# In Railway shell
python manage.py migrate
python manage.py collectstatic --noinput
gunicorn memes_web_app.wsgi:application --bind 0.0.0.0:$PORT
```

## 🎯 Expected Health Check Response

When working, the health check should return:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00Z",
  "version": "1.0.0",
  "service": "memes-web-app-api",
  "database": "checking..."
}
```

## 🐛 Common Issues & Solutions

### Issue 1: Database Connection Refused
**Solution**: Connect PostgreSQL service to Django app in Railway dashboard

### Issue 2: Port Already in Use
**Solution**: Ensure gunicorn binds to `$PORT` environment variable

### Issue 3: Missing Dependencies
**Solution**: Check `requirements.txt` and Railway build logs

### Issue 4: Migration Failures
**Solution**: Check database permissions and connection

## 🚀 Redeploy After Fixes

```bash
# Redeploy with fixes
railway up

# Check logs
railway logs

# Monitor health check
curl https://your-app.railway.app/health/
```

## 📞 If Still Failing

1. **Check Railway status page** for any outages
2. **Review Railway documentation** for Django deployment
3. **Contact Railway support** through dashboard
4. **Try deploying to a different region** if available
