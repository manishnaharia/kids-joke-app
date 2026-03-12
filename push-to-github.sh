#!/usr/bin/env bash
set -e

REPO_URL="https://github.com/manishnaharia/kids-joke-app.git"
BRANCH_NAME="main"
COMMIT_MESSAGE="${1:-Update joke app}"

cd "$(dirname "$0")"

# Initialize repo if needed
if [ ! -d ".git" ]; then
  echo "Initializing git repo..."
  git init
fi

# Set default branch
git branch -M "$BRANCH_NAME" || true

# Add remote if missing
if ! git remote get-url origin >/dev/null 2>&1; then
  echo "Adding remote origin..."
  git remote add origin "$REPO_URL"
fi

# Stage and commit changes
git add .
if ! git diff --cached --quiet; then
  echo "Committing changes..."
  git commit -m "$COMMIT_MESSAGE"
else
  echo "No changes to commit."
fi

# Push to GitHub
echo "Pushing to GitHub..."
git push -u origin "$BRANCH_NAME"
echo "Done."

