#!/bin/bash
# Jalankan di server target (Linux) buat cek kesiapan sebelum deploy roomview
# Usage: bash check-server.sh

echo "== Cek OS & resource =="
lsb_release -a 2>/dev/null || cat /etc/os-release
echo "RAM:"; free -h
echo "Disk:"; df -h /
echo ""

echo "== Cek Docker =="
if command -v docker &> /dev/null; then
    docker --version
    if command -v docker compose &> /dev/null; then
        docker compose version
    elif command -v docker-compose &> /dev/null; then
        docker-compose --version
    else
        echo "docker compose plugin BELUM ada"
    fi
    echo "Docker service status:"
    systemctl is-active docker 2>/dev/null || service docker status
else
    echo "Docker BELUM ke-install."
    echo "Install: curl -fsSL https://get.docker.com | sh"
fi
echo ""

echo "== Cek koneksi keluar ke Microsoft Graph & Login endpoint (wajib buat app ini) =="
for host in "login.microsoftonline.com" "graph.microsoft.com"; do
    if curl -s -o /dev/null -w "%{http_code}" --max-time 5 "https://$host" | grep -qE "^[0-9]+$"; then
        code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "https://$host")
        echo "$host -> reachable (HTTP $code)"
    else
        echo "$host -> TIDAK BISA DIAKSES (cek firewall/proxy outbound)"
    fi
done
echo ""

echo "== Cek port yang mau dipakai (default 8080) bentrok atau enggak =="
PORT=${1:-8080}
if command -v ss &> /dev/null; then
    ss -tulpn | grep ":$PORT " && echo "Port $PORT SUDAH DIPAKAI proses lain" || echo "Port $PORT kosong, aman dipakai"
else
    netstat -tulpn 2>/dev/null | grep ":$PORT " && echo "Port $PORT SUDAH DIPAKAI proses lain" || echo "Port $PORT kosong, aman dipakai"
fi
echo ""

echo "== Cek reverse proxy / web server yang sudah jalan =="
for svc in apache2 nginx; do
    if systemctl is-active --quiet "$svc" 2>/dev/null; then
        echo "$svc sedang aktif di server ini"
    fi
done

echo ""
echo "== Selesai. Kirim hasil output ini kalau ada yang mau dicek lebih lanjut. =="
