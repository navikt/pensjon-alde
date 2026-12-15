#!/usr/bin/env bash
# Kjøres hver gang codespacet starter (postStartCommand).
# Henter siste versjon av branchen og legger lokale endringer oppå (rebase).
# Feiler aldri oppstarten: ved konflikt hoppes oppdateringen over og lokale endringer beholdes.
set -u
cd "$(dirname "$0")/.."

say() { echo "🔄 $*"; }

upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null) || {
  say "Branchen har ingen upstream – hopper over oppdatering."
  exit 0
}

git fetch --quiet origin || { say "Fikk ikke hentet fra GitHub – fortsetter uten oppdatering."; exit 0; }

if [ "$(git rev-list --count "HEAD..$upstream")" = "0" ]; then
  say "Allerede oppdatert."
  exit 0
fi

# Hopp over hvis oppdateringen rører de samme filene som ucommittede lokale endringer
local_files=$( { git diff --name-only HEAD; git ls-files --others --exclude-standard; } | sort -u)
incoming_files=$(git diff --name-only "HEAD...$upstream" | sort -u)
overlap=$(comm -12 <(echo "$local_files") <(echo "$incoming_files"))
if [ -n "$overlap" ]; then
  say "Oppdateringer finnes, men kolliderer med dine endringer i:"
  echo "$overlap" | sed 's/^/     /'
  say "Hopper over – dine endringer er beholdt."
  exit 0
fi

lock_before=$(git rev-parse HEAD:pnpm-lock.yaml 2>/dev/null)

if ! git -c user.name="${GITHUB_USER:-codespace}" -c user.email="${GITHUB_USER:-codespace}@users.noreply.github.com" \
  pull --rebase --autostash --quiet >/dev/null 2>&1; then
  git rebase --abort 2>/dev/null
  say "Kunne ikke legge dine endringer oppå siste versjon – hopper over, ingenting er endret."
  exit 0
fi

say "Oppdatert til siste versjon av $upstream."

if [ "$lock_before" != "$(git rev-parse HEAD:pnpm-lock.yaml 2>/dev/null)" ]; then
  say "Avhengigheter er endret – kjører pnpm install."
  pnpm install --frozen-lockfile
fi
