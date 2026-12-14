#!/usr/bin/env bash
# One-time setup: create a private GitHub repo for StackScout and push it.
# Do NOT run this if the project is already a Git repository with a
# remote -- it refuses to run in that case. Use plain `git push` instead.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

echo "This creates a private StackScout repo on your signed-in GitHub account."

command -v git >/dev/null 2>&1 || { echo "Install Git: winget install --id Git.Git -e"; exit 1; }
command -v gh >/dev/null 2>&1 || { echo "Install GitHub CLI: winget install --id GitHub.cli -e"; exit 1; }

gh auth status >/dev/null 2>&1 || gh auth login --hostname github.com --web --git-protocol https
gh api user --jq .login || { echo "Could not read the signed-in GitHub account."; exit 1; }

if [ -d .git ]; then
 echo "Existing Git checkout detected. Check 'git remote -v' and 'git status' before retrying."
 echo "This script is only for creating a brand-new repository."
 exit 1
fi

read -r -p "Create and push the private repo on this account? [y/N] " confirm
case "$confirm" in
 y|Y) ;;
 *) exit 0 ;;
esac

git init -b main
git add README.md index.html server.js package.json test.js calc.js app.js style.css railway.json \
 about.html faq.html methodology.html disclosure.html privacy.html 404.html favicon.svg \
 .gitignore .env.example publish.sh monitor.sh
git -c user.name=StackScout -c user.email=stackscout@example.invalid commit -m "Launch NAS drive calculator"
gh repo create StackScout --private --source=. --remote=origin --push

echo "Open https://railway.com/new and choose 'Deploy from GitHub repo', then select StackScout."
