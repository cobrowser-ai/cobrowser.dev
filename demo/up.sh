#!/bin/bash
# Starts what the recording needs: Cobrowser's released image, unchanged, and
# the made-up library. The network has the documentation range 203.0.113.0/24,
# because Cobrowser opens public addresses only. `down` takes it all away.
set -euo pipefail
cd "$(dirname "$0")"
IMAGE="${IMAGE:-ghcr.io/cobrowser-ai/cobrowser:latest}" HOST=brookfield-library.example W=.work
docker rm -f cobrowser-demo cobrowser-demo-library > /dev/null 2>&1 || true
docker volume rm cobrowser-demo-data > /dev/null 2>&1 || true
docker network rm cobrowser-demo > /dev/null 2>&1 || true
rm -rf "$W"
[ "${1:-}" = down ] && exit 0
mkdir -p "$W/certs"
openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj '/CN=Cobrowser demo CA' -keyout "$W/ca.key" -out "$W/ca.crt" 2> /dev/null
openssl req -newkey rsa:2048 -nodes -subj "/CN=$HOST" -keyout "$W/certs/site.key" -out "$W/site.csr" 2> /dev/null
openssl x509 -req -in "$W/site.csr" -CA "$W/ca.crt" -CAkey "$W/ca.key" -CAcreateserial -days 30 -out "$W/certs/site.crt" \
  -extfile <(echo "subjectAltName=DNS:$HOST") 2> /dev/null
printf '{"CACertificates":["%s"]}\n' "$(openssl x509 -in "$W/ca.crt" -outform der | base64 -w0)" > "$W/ca.json"
chmod 644 "$W/ca.json" "$W/certs/"*
cat > "$W/env" <<ENV
MCP_TOKEN=$(openssl rand -hex 32)
PAGE_PASSWORD=$(openssl rand -hex 12)
VNC_PASSWORD_OWN=$(openssl rand -hex 4)
LIBRARY_PASSWORD=$(openssl rand -hex 5)
ENV
chmod 600 "$W/env"
docker network create --subnet 203.0.113.0/24 cobrowser-demo > /dev/null
docker run -d --name cobrowser-demo-library --network cobrowser-demo --network-alias "$HOST" --env-file "$W/env" \
  -v "$PWD/library:/app:ro" -v "$PWD/$W/certs:/certs:ro" --entrypoint node "$IMAGE" /app/server.mjs > /dev/null
docker run -d --name cobrowser-demo --network cobrowser-demo --shm-size 512m --cap-add NET_ADMIN --security-opt seccomp=unconfined \
  --env-file "$W/env" -e PUBLIC_URL=http://localhost:18930 -e BROWSER_TIMEZONE=Europe/London -e BROWSER_LANGUAGES=en-GB,en \
  -v cobrowser-demo-data:/data -v "$PWD/$W/ca.json:/etc/opt/chrome/policies/managed/demo-ca.json:ro" \
  -p 127.0.0.1:18930:8930 "$IMAGE" > /dev/null
for _ in $(seq 60); do
  curl -fs http://localhost:18930/healthz > /dev/null 2>&1 && docker logs cobrowser-demo 2>&1 | grep -q 'CDP ready' && exec echo ready
  sleep 2
done
echo 'not ready' >&2; exit 1
