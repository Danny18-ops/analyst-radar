#!/bin/bash
# Double-click in Finder to start Analyst Radar and open it in your browser.
cd "$(dirname "$0")/.." || exit 1
if ! command -v docker >/dev/null 2>&1; then
  echo "Docker Desktop is not installed. Get it from https://www.docker.com/products/docker-desktop/ and run this again."
  read -r -p "Press Enter to close." _; exit 1
fi
if ! docker info >/dev/null 2>&1; then
  echo "Starting Docker Desktop…"; open -a Docker
  until docker info >/dev/null 2>&1; do sleep 2; done
fi
if [ ! -f .env ]; then
  cp .env.example .env
  SECRET=$(openssl rand -hex 32)
  sed -i '' "s/^AUTH_SECRET=.*/AUTH_SECRET=\"$SECRET\"/" .env
  echo "Created .env. Set ADMIN_EMAIL and ADMIN_PASSWORD in it, then run this again."
  open -e .env
  read -r -p "Press Enter to close." _; exit 0
fi
docker compose up -d --build
echo "Waiting for the app…"
until curl -fs http://localhost:3000/api/health >/dev/null; do sleep 2; done
open http://localhost:3000
echo "Analyst Radar is running at http://localhost:3000 (it keeps running in the background and restarts with Docker)."
