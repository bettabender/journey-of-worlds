#!/usr/bin/env bash
# =====================================================================
#  Journey of Worlds — настройка сервера Ubuntu 22.04 / 24.04
#
#  Запуск (обычно его делает upload.ps1 сам):
#     sudo bash setup-server.sh mygame.ru
#
#  Что делает:
#   1. ставит Node.js 22, Caddy (HTTPS), ufw (файрвол)
#   2. копирует игру в /opt/journey (папку data/ на сервере НЕ трогает)
#   3. запускает игру как службу systemd — сама поднимается после
#      сбоев и перезагрузки
#   4. настраивает домен с бесплатным HTTPS
#   5. каждую ночь делает копию data/ в /var/backups/journey (14 дней)
#
#  Повторный запуск = обновление игры: файлы заменятся, а профили,
#  постройки и миры игроков останутся.
# =====================================================================
set -euo pipefail

DOMAIN="${1:-}"
APP=/opt/journey
PORT=3017
SVC=journey
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="$HERE/../world"

say() { echo -e "\n\033[1;35m==> $*\033[0m"; }
die() { echo -e "\033[1;31mОшибка: $*\033[0m" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "запусти от root: sudo bash $0 mygame.ru"
[ -n "$DOMAIN" ] || die "укажи домен: sudo bash $0 mygame.ru"
[ -f "$SRC/server.js" ] || die "не нашёл игру в $SRC (рядом со скриптом должна лежать папка world)"
. /etc/os-release
[ "${ID:-}" = ubuntu ] || echo "Внимание: это не Ubuntu ($PRETTY_NAME). Пробую всё равно."

say "Обновляю систему и ставлю нужные пакеты"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y curl ca-certificates gnupg rsync ufw debian-keyring debian-archive-keyring apt-transport-https

say "Node.js"
NODE_MAJOR=0
command -v node >/dev/null && NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
echo "Node $(node -v)"

say "Caddy (сам получает HTTPS-сертификат)"
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

say "Пользователь для игры"
id -u journey >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin journey

say "Копирую игру в $APP"
mkdir -p "$APP"
FIRST=0; [ -d "$APP/data" ] || FIRST=1
rsync -a --delete --exclude 'data/' --exclude 'node_modules/' "$SRC"/ "$APP"/
if [ "$FIRST" = 1 ]; then
  if [ -d "$SRC/data" ]; then echo "Первая установка: беру мир и профили из архива"; cp -a "$SRC/data" "$APP/data"
  else mkdir -p "$APP/data"; echo "Первая установка: будет новый мир"; fi
else
  echo "data/ на сервере уже есть — не трогаю (профили и постройки сохранены)"
fi
chown -R journey:journey "$APP"

say "Ставлю зависимости игры"
cd "$APP"
if [ -f package-lock.json ]; then sudo -u journey npm ci --omit=dev --no-audit --no-fund
else sudo -u journey npm install --omit=dev --no-audit --no-fund; fi

say "Служба systemd: $SVC"
cat > /etc/systemd/system/$SVC.service <<EOF
[Unit]
Description=Journey of Worlds game server
After=network-online.target
Wants=network-online.target

[Service]
User=journey
WorkingDirectory=$APP
Environment=PORT=$PORT
Environment=NODE_ENV=production
ExecStart=$(command -v node) server.js
Restart=always
RestartSec=3
# корректно сохранить мир при остановке
KillSignal=SIGINT
TimeoutStopSec=15
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
ReadWritePaths=$APP/data
MemoryMax=1500M

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable "$SVC" >/dev/null
systemctl restart "$SVC"

say "Домен $DOMAIN → игра (HTTPS)"
[ -f /etc/caddy/Caddyfile ] && [ ! -f /etc/caddy/Caddyfile.orig ] && cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.orig
cat > /etc/caddy/Caddyfile <<EOF
$DOMAIN, www.$DOMAIN {
	encode gzip
	header {
		Strict-Transport-Security "max-age=31536000"
		X-Content-Type-Options nosniff
		Referrer-Policy strict-origin-when-cross-origin
		-Server
	}
	reverse_proxy 127.0.0.1:$PORT
}
EOF
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
systemctl enable caddy >/dev/null
systemctl reload caddy || systemctl restart caddy

say "Файрвол: открыты только SSH, 80 и 443"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null
ufw status | sed -n '1,10p'

say "Защита: fail2ban, автообновления безопасности, swap, SSH только по ключу"
apt-get install -y fail2ban unattended-upgrades
printf '[DEFAULT]\nbantime = 1h\nfindtime = 10m\nmaxretry = 5\n[sshd]\nenabled = true\n' > /etc/fail2ban/jail.local
systemctl enable fail2ban >/dev/null; systemctl restart fail2ban
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' > /etc/apt/apt.conf.d/20auto-upgrades
if ! swapon --show | grep -q .; then fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab; echo "swap 1G включён"; fi
if [ -s /root/.ssh/authorized_keys ]; then
  mkdir -p /etc/ssh/sshd_config.d
  printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\nPermitRootLogin prohibit-password\nMaxAuthTries 4\nX11Forwarding no\n' > /etc/ssh/sshd_config.d/10-journey-hardening.conf
  sshd -t && (systemctl reload ssh 2>/dev/null || systemctl reload sshd)
  echo "SSH: вход по паролю выключен, только по ключу"
else
  echo "ВНИМАНИЕ: нет ключа в /root/.ssh/authorized_keys — вход по паролю оставлен"
fi

say "Ночные копии data/"
cat > /etc/cron.daily/journey-backup <<'EOF'
#!/bin/sh
mkdir -p /var/backups/journey
tar -czf /var/backups/journey/data-$(date +%F).tgz -C /opt/journey data
find /var/backups/journey -name 'data-*.tgz' -mtime +14 -delete
EOF
chmod +x /etc/cron.daily/journey-backup

say "Проверка"
sleep 2
if systemctl is-active --quiet "$SVC" && curl -fsS "http://127.0.0.1:$PORT/" >/dev/null; then
  echo "Игра запущена ✔"
else
  echo "Игра не отвечает. Посмотри журнал: journalctl -u $SVC -n 50"
fi
IP="$(hostname -I | awk '{print $1}')"
echo
echo "Готово! Если в DNS домена $DOMAIN есть A-запись на $IP,"
echo "через минуту игра откроется: https://$DOMAIN"
echo
echo "Полезное:"
echo "  журнал игры:      journalctl -u $SVC -f"
echo "  перезапуск:       systemctl restart $SVC"
echo "  копии мира:       ls /var/backups/journey"
