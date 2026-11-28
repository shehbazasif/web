#!/usr/bin/env bash
# MyVPN installer - run on a fresh Ubuntu 22.04 / 24.04 (or Debian 12) VPS:
#     sudo bash install.sh
# Safe to run again (e.g. to update the panel); keys and devices are kept.
set -euo pipefail

[ "$(id -u)" -eq 0 ] || { echo "Please run as root:  sudo bash install.sh"; exit 1; }
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f "$HERE/panel/app.py" ] || { echo "panel/app.py not found next to install.sh"; exit 1; }

echo "==> Installing packages (WireGuard, Python, QR tool)..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq wireguard wireguard-tools qrencode python3 python3-flask iptables curl >/dev/null

echo "==> Detecting network..."
WAN_IF="$(ip -4 route show default | awk '{print $5; exit}')"
PUBLIC_IP="$(curl -4 -fsS --max-time 10 https://api.ipify.org || true)"
[ -n "$PUBLIC_IP" ] || PUBLIC_IP="$(hostname -I | awk '{print $1}')"
echo "    public IP: $PUBLIC_IP   interface: $WAN_IF"

echo "==> Installing MyVPN panel..."
install -d -m 755 /opt/myvpn
install -m 755 "$HERE/panel/app.py" /opt/myvpn/app.py
ln -sf /opt/myvpn/app.py /usr/local/bin/myvpn

NEW_PASSWORD=""
if [ ! -f /etc/myvpn/settings.json ]; then
  NEW_PASSWORD="$(tr -dc 'A-Za-z0-9' </dev/urandom | head -c 14)"
  python3 /opt/myvpn/app.py init --endpoint "$PUBLIC_IP" --wan "$WAN_IF" --password "$NEW_PASSWORD"
else
  python3 /opt/myvpn/app.py init --endpoint "$PUBLIC_IP" --wan "$WAN_IF"
fi

echo "==> Enabling IP forwarding..."
echo "net.ipv4.ip_forward=1" > /etc/sysctl.d/99-myvpn.conf
sysctl -q -p /etc/sysctl.d/99-myvpn.conf

echo "==> Opening firewall port 51820/udp..."
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 51820/udp >/dev/null
  ufw allow in on wg0 to any port 5000 proto tcp >/dev/null
  ufw route allow in on wg0 out "$WAN_IF" >/dev/null
fi

echo "==> Starting VPN..."
systemctl enable -q wg-quick@wg0
systemctl restart wg-quick@wg0

cat > /etc/systemd/system/myvpn-panel.service <<'EOF'
[Unit]
Description=MyVPN web panel
After=wg-quick@wg0.service
Requires=wg-quick@wg0.service

[Service]
ExecStart=/usr/bin/python3 /opt/myvpn/app.py serve
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable -q myvpn-panel
systemctl restart myvpn-panel

if [ "$(python3 -c 'import json;print(len(json.load(open("/etc/myvpn/clients.json"))))')" = "0" ]; then
  echo
  echo "==> Creating your first device:"
  myvpn add "My Phone"
fi

echo
echo "================================================================"
echo " MyVPN is running!"
echo
echo " 1. Install the free 'WireGuard' app on your phone"
echo " 2. Tap +  ->  Scan from QR code  ->  scan the code above"
echo " 3. Turn it on. Check https://whatismyipaddress.com shows $PUBLIC_IP"
echo
echo " Control panel (only works while connected to the VPN):"
echo "     http://10.8.0.1:5000"
[ -n "$NEW_PASSWORD" ] && echo "     password: $NEW_PASSWORD     <- write this down!"
echo
echo " Terminal commands:  myvpn add \"Laptop\"  |  myvpn list  |  myvpn passwd"
echo "================================================================"
