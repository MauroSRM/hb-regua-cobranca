#!/bin/bash
# Gera o build da régua de cobrança (worktree hb-digital-ux-regua, branch feature/regua-cobranca), junta tudo num HTML só,
# cifra com a senha e publica no GitHub Pages (MauroSRM/hb-regua-cobranca). A senha fica fora do repositório:
# ../hb-regua-pages-SENHA.txt
# Uso: bash publicar.sh "mensagem do commit"
set -e
AQUI="$(cd "$(dirname "$0")" && pwd)"
REPO=/Users/luiz.oliveira/Documents/GitHub/hb-digital-ux-regua
BASE=/hb-regua-cobranca/
SENHA="$(tr -d '\n' < "$AQUI/../hb-regua-pages-SENHA.txt")"
TMP="$(mktemp -d)"
(cd "$REPO" && npx vite build --config apps/web/vite.config.mts --base=$BASE --outDir "$TMP" --emptyOutDir --assetsInlineLimit 100000000 >/dev/null)
SENHA="$SENHA" BASE="$BASE" node "$AQUI/cifrar.mjs" "$TMP" "$AQUI"
rm -rf "$TMP"
cd "$AQUI" && git add -A && git commit -m "${1:-Atualiza a régua}" && git push
