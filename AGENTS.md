# Repository instructions

After every completed change, commit it on `main` and push it to `origin/main` without waiting for a separate request. Each push deploys the site to https://frazzadon.github.io/ through GitHub Actions.

1. Check `git status` before editing. Preserve unrelated work and stage only changes for the current task.
2. Review the diff and run `npm run build` for changes that affect the site.
3. Commit with a descriptive message and run `git push origin main`.
4. Confirm the push succeeded. If blocked, report the problem and what remains local. Never force-push.
