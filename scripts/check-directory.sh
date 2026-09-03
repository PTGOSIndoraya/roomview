#!/bin/bash
# Cek struktur direktori, permission, dan environment Docker di server sebelum deploy roomview
# Usage: bash check-directory.sh

echo "== Home directory =="
ls -la ~
echo ""

echo "== Lokasi docker-compose project yang udah ada =="
find / -maxdepth 4 -iname "docker-compose*.yml" 2>/dev/null
echo ""

echo "== Owner & permission folder project existing =="
ls -la ~/ticketing* 2>/dev/null
ls -la ~/formbricks* 2>/dev/null
echo ""

echo "== User & group saat ini =="
whoami
id
echo "Groups: $(groups $(whoami))"
echo ""

echo "== Docker network =="
docker network ls
echo ""

echo "== Docker volume =="
docker volume ls
echo ""

echo "== Docker image yang udah ke-pull =="
docker images
echo ""

echo "== Disk usage per folder di home =="
du -sh ~/* 2>/dev/null | sort -rh | head -10
echo ""

echo "== Config cloudflared lokal (kalau ada) =="
cat /etc/cloudflared/config.yml 2>/dev/null || echo "Gak ada config.yml lokal, murni dashboard-managed (via token)"
sudo ls -la /etc/systemd/system/cloudflared.service 2>/dev/null
echo ""

echo "== Selesai =="
