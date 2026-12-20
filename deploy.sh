#!/bin/bash
# Déploiement complet sur o2switch : CMS puis site Astro.
# Usage : bash ~/repositories/alexis-vuadelle-portfolio-cms/deploy.sh
set -euo pipefail

CMS_DIR=/home/fongkhan/repositories/alexis-vuadelle-portfolio-cms
FRONT_DIR=/home/fongkhan/repositories/alexis-vuadelle-portfolio-frontend
# Même Node que Passenger (le Node 20 du système ne suffit pas)
export PATH="/opt/alt/alt-nodejs22/root/usr/bin:$PATH"
echo "Node $(node -v)"

echo "== [1/5] CMS : récupération du code"
cd "$CMS_DIR"
git pull --ff-only
npm install --no-audit --no-fund

echo "== [2/5] CMS : base de données"
npm run migrate
if grep -q '^DEEPL_API_KEY=.\+' .env 2>/dev/null; then npm run translate:all; fi

echo "== [3/5] CMS : build"
npm run build

echo "== [4/5] CMS : redémarrage"
mkdir -p tmp && touch tmp/restart.txt
pkill -f "$CMS_DIR/server.js" || true
# Le prochain appel relance le CMS (Passenger) ; on l'attend avant de builder le site
CMS_URL=$(grep '^PAYLOAD_PUBLIC_SERVER_URL=' "$CMS_DIR/.env" | cut -d= -f2- || true)
for i in $(seq 1 30); do
  curl -fsS -o /dev/null "${CMS_URL:-https://cms.alexis-vuadelle.com}/api/globals/profile" && break
  sleep 2
done

echo "== [5/5] Site : récupération du code et build"
cd "$FRONT_DIR"
git pull --ff-only
cp build_astro.sh /home/fongkhan/build_astro.sh
bash /home/fongkhan/build_astro.sh

echo "✅ Déploiement terminé"
