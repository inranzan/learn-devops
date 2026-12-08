# Commit Message Conventions & Pull Request Checklist

Using a consistent commit format makes `git log` readable, generates automatic changelogs, and helps CI/CD tools decide whether to bump a major, minor, or patch version.

---

## 1. Conventional Commits Format

```text
<type>(<optional-scope>): <short imperative description>

[optional body explaining WHY the change was made]

[optional footer: BREAKING CHANGE: ... or Closes #42]
```

### Common Types

| Type | When to use it | Version impact (SemVer) | Example |
| :--- | :--- | :--- | :--- |
| `feat` | Adding a new feature | Minor (`1.0.0` -> `1.1.0`) | `feat(api): add PATCH /tasks/:id/toggle endpoint` |
| `fix` | Fixing a bug | Patch (`1.0.0` -> `1.0.1`) | `fix(store): reject whitespace-only task titles` |
| `docs` | Documentation only | None | `docs(git): add merge conflict resolution guide` |
| `ci` | CI/CD workflow changes | None | `ci(actions): add Docker healthcheck smoke test` |
| `build` | Dockerfile, Compose, dependencies | None / Patch | `build(docker): switch runner stage to non-root user` |
| `refactor` | Code cleanup (no behavior change) | None | `refactor(server): extract readJsonBody helper` |
| `test` | Adding or fixing tests | None | `test(api): verify 404 response on unknown route` |
| `chore` | Maintenance tasks (`.gitignore`, etc.) | None | `chore(git): ignore local coverage directory` |

### Good vs Bad Commit Messages

- Bad: `fixed stuff` / `wip` / `update`
- Good: `fix(api): handle malformed JSON body with 400 status`

---

## 2. Pull Request (PR) Checklist

Before opening a PR to merge into `main`:

1. **Branch is up to date**: `git fetch origin && git rebase origin/main` (or `git merge origin/main`).
2. **Tests pass locally**: `cd app && npm test`.
3. **No secrets or temp files staged**: Check `git status` and `git diff --staged`.
4. **Small, focused PR**: One feature or one bugfix per PR so teammates can review quickly.
5. **CI checks are green**: Wait for `.github/workflows/ci.yml` to pass before clicking **Merge**.
