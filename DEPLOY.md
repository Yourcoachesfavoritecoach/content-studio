# Deploy — Single Droplet

The Coaching Dept. Content Studio. Next.js + Redis on one DigitalOcean Droplet, no extra services.

## What this deploys

- Next.js 16 app (the studio) on port 3000
- Redis 7 (data persisted to a Docker volume)
- HTTP Basic Auth gate via Next.js proxy

## Prereqs

- DigitalOcean Droplet, Ubuntu 22.04 or 24.04, 2 GB RAM minimum
- Docker + Compose installed (one-liner below)
- Anthropic API key
- A password for Heather

## Droplet setup (first time only)

SSH into the Droplet, then:

```bash
# Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Pull the studio
git clone <your repo url> content-studio
cd content-studio
```

## Environment

Create `.env` next to `docker-compose.yml`:

```bash
cat > .env <<'EOF'
ANTHROPIC_API_KEY=sk-ant-...
STUDIO_USER=heather
STUDIO_PASSWORD=<pick a strong password>
EOF
chmod 600 .env
```

`KV_DRIVER` and `REDIS_URL` are already set inside `docker-compose.yml`. You don't need to add them.

## Run it

```bash
docker compose up -d --build
docker compose logs -f app
```

App is now on `http://<droplet-ip>:3000`. Browser will prompt for the basic-auth login.

## Update + redeploy

```bash
cd content-studio
git pull
docker compose up -d --build
```

Redis data sticks in the `redis-data` volume across rebuilds.

## Reverse proxy + TLS (optional but recommended)

Don't expose port 3000 raw long-term. Put Caddy in front:

```bash
sudo apt install caddy
```

`/etc/caddy/Caddyfile`:

```
studio.thecoachingdept.com {
  reverse_proxy localhost:3000
}
```

```bash
sudo systemctl reload caddy
```

Caddy auto-issues a Let's Encrypt cert. Now point an A record at the Droplet IP and Heather logs in at `https://studio.thecoachingdept.com`.

## Sanity checks

```bash
# App health
curl -u heather:<pass> http://localhost:3000/api/brands

# Redis is alive
docker compose exec redis redis-cli ping

# Confirm KV is hitting Redis (not memory)
docker compose exec redis redis-cli keys "studio:*"
```

## Troubleshooting

- 401 on every request → `STUDIO_PASSWORD` is unset in `.env`, or you're typing the wrong password
- Redis connection errors in logs → `docker compose restart app` after Redis comes up
- Build fails on Anthropic SDK → check Node version is 20+ inside the container (it is, by default)
- "Cannot find module 'server.js'" → `output: "standalone"` in `next.config.ts` is required; rebuild with `--build`

## Backups

Snapshot the Droplet weekly via DigitalOcean's snapshot feature. The Redis volume rides along.

For just the data, dump it manually:

```bash
docker compose exec redis redis-cli save
docker cp $(docker compose ps -q redis):/data/dump.rdb ./redis-backup-$(date +%F).rdb
```
