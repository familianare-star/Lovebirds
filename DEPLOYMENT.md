# Deployment Guide

This guide covers deploying Lovebirds to various platforms.

## Prerequisites

Before deploying, ensure you have:
- ✅ All environment variables configured
- ✅ Database schema pushed (`npm run db:push`)
- ✅ Authentication provider set up (if migrated from Replit Auth)
- ✅ Stripe account configured with Connect
- ✅ Google Cloud Storage bucket created
- ✅ OpenAI API key

## Railway (Recommended) ⭐

**Why Railway**: Best for Node.js full-stack apps, managed PostgreSQL, simple setup.

### Setup Steps

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign in with GitHub

2. **Create New Project**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your Lovebirds repository

3. **Add PostgreSQL**
   - Click "New" → "Database" → "PostgreSQL"
   - Railway will automatically provision a database
   - Copy the `DATABASE_URL` from the database service

4. **Configure Environment Variables**
   - Click on your web service
   - Go to "Variables" tab
   - Add all variables from `.env.example`
   - Railway auto-injects `DATABASE_URL` from the database service

5. **Configure Build Settings**
   - Build Command: `npm run build`
   - Start Command: `npm run start`
   - Port: 5000 (auto-detected)

6. **Deploy**
   - Click "Deploy"
   - Railway will build and deploy automatically
   - Get your URL from the deployment

### Railway CLI (Optional)

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Link to project
railway link

# Set environment variables
railway variables set KEY=value

# Deploy
railway up
```

### Cost
- Free tier: $5 credit/month
- Pro: $20/month + usage
- Typical cost: ~$10-20/month

---

## Render

**Why Render**: Reliable, good free tier, managed database included.

### Setup Steps

1. **Create Render Account**
   - Go to [render.com](https://render.com)
   - Sign in with GitHub

2. **Create Web Service**
   - Dashboard → "New" → "Web Service"
   - Connect your GitHub repository
   - Select branch: `main`

3. **Configure Service**
   - **Name**: lovebirds
   - **Environment**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Plan**: Free or Starter ($7/mo)

4. **Add PostgreSQL**
   - Dashboard → "New" → "PostgreSQL"
   - Select region
   - Copy the **Internal Database URL**

5. **Set Environment Variables**
   - Go to web service → "Environment"
   - Add all variables from `.env.example`
   - Set `DATABASE_URL` to your PostgreSQL internal URL
   - Set `NODE_ENV=production`

6. **Deploy**
   - Click "Create Web Service"
   - Render will build and deploy
   - Get your URL: `https://lovebirds.onrender.com`

### Auto-Deploy
- Render auto-deploys on push to `main` branch
- Disable: Settings → Auto-Deploy → Off

### Cost
- Free tier: Available (with limitations)
- Starter: $7/month + $7/month database
- Typical cost: ~$14-25/month

---

## Fly.io

**Why Fly.io**: Edge deployment, global performance, more control.

### Setup Steps

1. **Install Fly CLI**
```bash
# macOS
brew install flyctl

# Linux
curl -L https://fly.io/install.sh | sh

# Windows
iwr https://fly.io/install.ps1 -useb | iex
```

2. **Login**
```bash
fly auth login
```

3. **Create App**
```bash
fly launch
# Answer prompts:
# - App name: lovebirds
# - Region: Choose closest to users
# - PostgreSQL: Yes (creates database)
# - Redis: No
```

4. **Configure Database**
```bash
# Create PostgreSQL cluster
fly postgres create

# Attach to app
fly postgres attach <postgres-app-name>
```

5. **Set Secrets**
```bash
fly secrets set SESSION_SECRET=your-secret
fly secrets set STRIPE_SECRET_KEY=sk_test_...
fly secrets set OPENAI_API_KEY=sk-...
fly secrets set GCS_PROJECT_ID=your-project
# ... add all other secrets
```

6. **Create Dockerfile** (if not exists)
```dockerfile
FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 5000

CMD ["npm", "run", "start"]
```

7. **Deploy**
```bash
fly deploy
```

8. **Open App**
```bash
fly open
```

### Fly.io Configuration (`fly.toml`)

```toml
app = "lovebirds"
primary_region = "sjc"

[build]
  dockerfile = "Dockerfile"

[env]
  PORT = "5000"
  NODE_ENV = "production"

[http_service]
  internal_port = 5000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 1

[[services]]
  protocol = "tcp"
  internal_port = 5000

  [[services.ports]]
    port = 80
    handlers = ["http"]

  [[services.ports]]
    port = 443
    handlers = ["tls", "http"]
```

### Cost
- Free tier: Available (limited)
- Pay-as-you-go: ~$5-15/month typical usage

---

## Environment Variable Checklist

Before deploying, ensure these are set:

### Required
- [ ] `DATABASE_URL`
- [ ] `SESSION_SECRET`
- [ ] `NODE_ENV=production`
- [ ] `STRIPE_SECRET_KEY`
- [ ] `VITE_STRIPE_PUBLIC_KEY`

### Authentication (Choose One)
- [ ] Replit Auth: `ISSUER_URL`, `CLIENT_ID`, `CLIENT_SECRET`
- [ ] Clerk: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
- [ ] Auth0: `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`

### Optional (Feature-Dependent)
- [ ] `OPENAI_API_KEY` (for AI features)
- [ ] `GOOGLE_PLACES_API_KEY` (for Places ingestion)
- [ ] `GCS_PROJECT_ID`, `GCS_CLIENT_EMAIL`, `GCS_PRIVATE_KEY`, `GCS_BUCKET_NAME` (for image uploads)
- [ ] `RESEND_API_KEY` (for email)
- [ ] `STRIPE_WEBHOOK_SECRET` (for webhooks)
- [ ] `VITE_APP_URL` (your production URL)

---

## Post-Deployment

### 1. Run Database Migrations
```bash
# Railway
railway run npm run db:push

# Render
# Use Shell from dashboard
npm run db:push

# Fly.io
fly ssh console
npm run db:push
```

### 2. Configure Stripe Webhooks
- Go to Stripe Dashboard → Developers → Webhooks
- Add endpoint: `https://your-domain.com/api/stripe/webhook`
- Select events: `checkout.session.completed`, `account.updated`, `payment_intent.succeeded`
- Copy webhook secret to `STRIPE_WEBHOOK_SECRET`

### 3. Test Critical Flows
- [ ] User registration/login
- [ ] Activity browsing
- [ ] Premium subscription purchase
- [ ] Partner business claim
- [ ] Admin panel access

### 4. Set Up Monitoring
- Enable platform logging (Railway/Render/Fly all provide this)
- Monitor error rates
- Set up uptime monitoring (UptimeRobot, Better Uptime)

---

## Database Management

### Access Production Database

**Railway**:
```bash
railway connect postgresql
```

**Render**:
- Dashboard → Database → Connect
- Use provided connection string with `psql`

**Fly.io**:
```bash
fly postgres connect -a <postgres-app-name>
```

### Backup Database

**Railway**: Automatic daily backups (Pro plan)

**Render**: 
- Manual: `pg_dump $DATABASE_URL > backup.sql`
- Automatic: Available on paid plans

**Fly.io**:
```bash
fly postgres backup create
```

---

## Troubleshooting

### Build Fails
- Check Node version (should be 20+)
- Verify all dependencies in `package.json`
- Check build logs for specific errors

### Database Connection Issues
- Verify `DATABASE_URL` is correct
- Check database is running
- Ensure IP allowlist includes platform IPs

### Environment Variables Not Loading
- Restart service after adding variables
- Check for typos in variable names
- Verify secrets are set (not just environment variables)

### Stripe Webhooks Failing
- Verify webhook URL is HTTPS
- Check webhook secret matches
- Review Stripe webhook logs

---

## Migration from Replit

1. **Export Replit environment variables**
   - Go to Replit → Secrets tab
   - Copy all secrets

2. **Set up new database**
   - Create PostgreSQL on new platform
   - Run `npm run db:push`

3. **Migrate data** (if needed)
   ```bash
   # Export from Replit
   pg_dump $DATABASE_URL > replit-backup.sql
   
   # Import to new platform
   psql $NEW_DATABASE_URL < replit-backup.sql
   ```

4. **Update DNS** (if using custom domain)
   - Point domain to new platform
   - Wait for DNS propagation (up to 48 hours)

5. **Test thoroughly** before switching traffic

---

## Support

If you encounter issues:
- Railway: [railway.app/help](https://railway.app/help)
- Render: [render.com/docs](https://render.com/docs)
- Fly.io: [fly.io/docs](https://fly.io/docs)

For platform-specific questions, each has active Discord communities.
