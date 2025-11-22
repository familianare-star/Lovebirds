# Docker Deployment Guide

This guide covers running Lovebirds with Docker for local development and production deployment.

## Quick Start (Local Development)

### Prerequisites
- Docker Desktop installed
- Docker Compose installed (included with Docker Desktop)

### Run with Docker Compose

1. **Clone the repository**
```bash
git clone <your-repo>
cd lovebirds
```

2. **Create environment file**
```bash
cp .env.example .env
# Edit .env with your credentials
```

3. **Start all services**
```bash
docker-compose up -d
```

This starts:
- PostgreSQL database on port 5432
- Application on port 5000

4. **Run database migrations**
```bash
docker-compose exec app npm run db:push
```

5. **View logs**
```bash
docker-compose logs -f app
```

6. **Access the app**
- Open http://localhost:5000

7. **Stop services**
```bash
docker-compose down
```

---

## Development Workflow

### Hot Reload Development

The `docker-compose.yml` mounts your source code, enabling hot reload:

```bash
# Start in development mode
docker-compose up

# Make changes to code
# Server automatically restarts
```

### Run Database Commands

```bash
# Access PostgreSQL
docker-compose exec postgres psql -U lovebirds -d lovebirds_dev

# Run migrations
docker-compose exec app npm run db:push

# Open Drizzle Studio
docker-compose exec app npm run db:studio
```

### Rebuild After Package Changes

```bash
# Rebuild and restart
docker-compose up --build

# Or rebuild specific service
docker-compose build app
docker-compose up app
```

### Clean Slate

```bash
# Stop and remove containers + volumes
docker-compose down -v

# Remove images too
docker-compose down -v --rmi all
```

---

## Production Deployment

### Option 1: Docker Hub / GitHub Container Registry

1. **Build production image**
```bash
docker build -t lovebirds:latest .
```

2. **Tag for registry**
```bash
# Docker Hub
docker tag lovebirds:latest yourusername/lovebirds:latest

# GitHub Container Registry
docker tag lovebirds:latest ghcr.io/yourusername/lovebirds:latest
```

3. **Push to registry**
```bash
# Docker Hub
docker push yourusername/lovebirds:latest

# GitHub Container Registry (requires GitHub token)
echo $GITHUB_TOKEN | docker login ghcr.io -u yourusername --password-stdin
docker push ghcr.io/yourusername/lovebirds:latest
```

4. **Deploy on server**
```bash
# Pull image
docker pull yourusername/lovebirds:latest

# Run container
docker run -d \
  --name lovebirds \
  -p 5000:5000 \
  -e DATABASE_URL="postgresql://..." \
  -e SESSION_SECRET="..." \
  -e STRIPE_SECRET_KEY="..." \
  --restart unless-stopped \
  yourusername/lovebirds:latest
```

### Option 2: Docker Compose (Production)

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  app:
    image: yourusername/lovebirds:latest
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL}
      SESSION_SECRET: ${SESSION_SECRET}
      # ... other env vars
    restart: unless-stopped
    depends_on:
      - postgres

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - app
    restart: unless-stopped

volumes:
  postgres_data:
```

Deploy:
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Option 3: Fly.io with Docker

1. **Install flyctl**
```bash
brew install flyctl  # macOS
```

2. **Login**
```bash
fly auth login
```

3. **Launch app** (uses Dockerfile)
```bash
fly launch
```

4. **Set secrets**
```bash
fly secrets set DATABASE_URL="postgresql://..."
fly secrets set SESSION_SECRET="..."
# ... other secrets
```

5. **Deploy**
```bash
fly deploy
```

Fly.io automatically detects your Dockerfile and builds/deploys!

---

## Environment Variables

### Required in Docker

```bash
# .env file for docker-compose
DATABASE_URL=postgresql://lovebirds:password@postgres:5432/lovebirds_dev
SESSION_SECRET=your-secret-here
NODE_ENV=development

# Optional (for features)
STRIPE_SECRET_KEY=sk_test_...
VITE_STRIPE_PUBLIC_KEY=pk_test_...
OPENAI_API_KEY=sk-...
GCS_PROJECT_ID=your-project
GCS_CLIENT_EMAIL=...
GCS_PRIVATE_KEY=...
GCS_BUCKET_NAME=...
```

### Passing Environment Variables

**docker-compose.yml**:
```yaml
services:
  app:
    environment:
      DATABASE_URL: ${DATABASE_URL}
    env_file:
      - .env
```

**docker run**:
```bash
docker run -e DATABASE_URL="..." -e SESSION_SECRET="..." lovebirds
```

**From file**:
```bash
docker run --env-file .env lovebirds
```

---

## Networking

### Access PostgreSQL from Host

```bash
# PostgreSQL exposed on localhost:5432
psql postgresql://lovebirds:lovebirds_dev_password@localhost:5432/lovebirds_dev
```

### Service Communication

Within Docker Compose network, services use service names:
- App → Database: `postgres:5432`
- App → Redis: `redis:6379`

---

## Volumes & Data Persistence

### Database Data

```bash
# Backup database
docker-compose exec postgres pg_dump -U lovebirds lovebirds_dev > backup.sql

# Restore database
cat backup.sql | docker-compose exec -T postgres psql -U lovebirds lovebirds_dev

# Inspect volume
docker volume inspect lovebirds_postgres_data
```

### Upload Files

If storing uploads in container (not recommended - use S3/GCS):

```yaml
services:
  app:
    volumes:
      - uploads:/app/uploads

volumes:
  uploads:
```

---

## Health Checks

### Application Health Endpoint

Add to `server/routes.ts`:

```typescript
router.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});
```

### Docker Health Check

Already configured in Dockerfile:

```dockerfile
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1
```

Check health:
```bash
docker ps  # Shows health status
docker inspect lovebirds-app | grep Health
```

---

## Troubleshooting

### Container won't start

```bash
# View logs
docker-compose logs app

# Check container status
docker-compose ps

# Inspect container
docker inspect lovebirds-app
```

### Database connection issues

```bash
# Test database connection
docker-compose exec app node -e "
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  pool.query('SELECT NOW()').then(res => console.log(res.rows)).catch(console.error);
"

# Check database is running
docker-compose exec postgres pg_isready
```

### Port already in use

```bash
# Find what's using port 5000
lsof -i :5000

# Use different port
docker-compose -f docker-compose.yml up -p 3000:5000
```

### Out of disk space

```bash
# Clean up
docker system prune -a --volumes

# Remove specific volumes
docker volume rm lovebirds_postgres_data
```

---

## CI/CD with Docker

### GitHub Actions (see `.github/workflows/docker.yml`)

Automatically:
- Builds Docker image on push
- Pushes to GitHub Container Registry
- Tags with version/branch/SHA

### Using in Production

```bash
# Pull latest image
docker pull ghcr.io/yourusername/lovebirds:main

# Run
docker run -d ghcr.io/yourusername/lovebirds:main
```

---

## Multi-Stage Build Benefits

Our Dockerfile uses multi-stage builds:

1. **Builder stage**: Installs all dependencies, builds app
2. **Production stage**: Only copies production dependencies + built files

**Benefits**:
- Smaller final image (~200MB vs ~800MB)
- Faster deployments
- More secure (no dev dependencies)

---

## Best Practices

1. **Never commit `.env` files** - Use `.env.example` as template
2. **Use secrets management** - For production, use Docker secrets or external vault
3. **Run as non-root** - Already configured in Dockerfile
4. **Keep images updated** - Regularly update base images
5. **Use health checks** - Already configured
6. **Monitor resource usage** - Set memory/CPU limits in production

```yaml
services:
  app:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 512M
```

---

## Additional Tools

### Portainer (Docker Management UI)

```bash
docker run -d -p 9000:9000 \
  -v /var/run/docker.sock:/var/run/docker.sock \
  portainer/portainer-ce
```

Access: http://localhost:9000

### Watchtower (Auto-update containers)

```bash
docker run -d \
  --name watchtower \
  -v /var/run/docker.sock:/var/run/docker.sock \
  containrrr/watchtower
```

---

## Support

- Docker Docs: https://docs.docker.com
- Docker Compose: https://docs.docker.com/compose
- Community: https://forums.docker.com
