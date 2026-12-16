#!/bin/sh
set -eu

APP="merchant-cabinet-web"
FOLDER="mp/${APP}"

mkdir -p ~/.ssh && chmod 700 ~/.ssh
printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > ~/.ssh/known_hosts
eval "$(ssh-agent -s)"
printf '%s\n' "$DEPLOY_SSH_KEY" | ssh-add -

ssh "$DEPLOY_USER@$DEPLOY_HOST" "mkdir -p $FOLDER"
scp docker-compose.yml "$DEPLOY_USER@$DEPLOY_HOST:$FOLDER/docker-compose.yml"

REMOTE="export IMAGE='$IMAGE';"
REMOTE="$REMOTE printf %s '$CI_REGISTRY_PASSWORD' | docker login '$CI_REGISTRY' -u '$CI_REGISTRY_USER' --password-stdin;"
REMOTE="$REMOTE cd $FOLDER && docker compose pull && docker compose up -d && docker image prune -f;"

ssh "$DEPLOY_USER@$DEPLOY_HOST" "$REMOTE"
echo "deploy: $APP -> $DEPLOY_HOST ($IMAGE)"
