# Git Mastery Guide — From Zero to Real-World Team Workflows

Git is a **distributed version control system**. Think of it as a time machine and collaboration ledger for your source code: it records snapshots (commits) of your project so you can experiment safely on branches, undo mistakes, and merge work with teammates without overwriting each other's files.

---

## 1. The 4-Zone Mental Model (Understand This First!)

Every Git command simply moves changes between four places:

```text
+-------------------+    git add     +------------------+   git commit   +--------------------+
| Working Directory | -------------> |   Staging Area   | -------------> |  Local Repository  |
|  (files on disk)  |                |  (next snapshot) |                | (.git commit graph)|
+-------------------+                +------------------+                +--------------------+
         ^                                                                         |
         |                          git pull / git fetch                           | git push
         +-------------------------------------------------------------------------+
                                                                                   v
                                                                         +--------------------+
                                                                         | Remote Repository  |
                                                                         | (GitHub / GitLab)  |
                                                                         +--------------------+
```

- **Working Directory**: The normal files you edit in VS Code.
- **Staging Area (Index)**: A loading dock where you carefully pick *which* changes belong in your next commit.
- **Local Repository (`.git/`)**: Your private, complete commit history stored on your laptop.
- **Remote Repository (`origin`)**: The shared server copy (e.g., GitHub) that triggers CI/CD pipelines.

---

## 2. Essential Git Commands (With Examples)

### A. One-Time Setup & Starting a Repo

| Command | What it does | Example |
| :--- | :--- | :--- |
| `git config --global user.name "..."` | Sets your commit author name | `git config --global user.name "Aarav Sharma"` |
| `git config --global user.email "..."` | Sets your commit author email | `git config --global user.email "aarav@example.com"` |
| `git config --global init.defaultBranch main` | Names new repos `main` instead of `master` | `git config --global init.defaultBranch main` |
| `git init` | Initializes a brand-new local Git repo | `git init` |
| `git clone <url>` | Downloads an existing repo + full history | `git clone https://github.com/org/devops.git` |

---

### B. The Daily Coding Loop (`status -> diff -> add -> commit -> log`)

| Command | What it does | Example |
| :--- | :--- | :--- |
| `git status` | Shows modified, staged, and untracked files | `git status -s` (compact view) |
| `git diff` | Shows unstaged line-by-line edits | `git diff app/src/server.js` |
| `git diff --staged` | Shows what will be committed next | `git diff --staged` |
| `git add <file>` | Stages specific file(s) | `git add app/src/server.js` |
| `git add -p` | Interactively stages specific code chunks | `git add -p` |
| `git commit -m "..."` | Creates a permanent snapshot with message | `git commit -m "feat(api): add /health endpoint"` |
| `git commit --amend` | Edits the most recent unpushed commit | `git commit --amend -m "fix(api): handle empty body"` |
| `git log --oneline --graph --all` | Visualizes branch & commit history | `git log --oneline --graph --decorate -n 10` |

---

### C. Branching, Merging & Rebasing

Never commit experimental work directly to `main`. Create a short-lived branch per feature or bugfix!

| Command | What it does | Example |
| :--- | :--- | :--- |
| `git branch` | Lists local branches (`*` = current) | `git branch -a` (includes remotes) |
| `git switch -c <name>` | Creates and switches to a new branch | `git switch -c feat/task-priority` |
| `git switch <name>` | Switches to an existing branch | `git switch main` |
| `git merge <branch>` | Combines `<branch>` into current branch | `git switch main && git merge feat/task-priority` |
| `git rebase <branch>` | Replays your commits on top of latest `<branch>` | `git switch feat/task-priority && git rebase main` |
| `git branch -d <name>` | Safely deletes a merged branch | `git branch -d feat/task-priority` |

> **Merge vs. Rebase Rule of Thumb:**
> - **Use `merge`** when combining a finished Pull Request into `main` (preserves true history).
> - **Use `rebase`** only on your *own local/private* feature branch to pull in recent updates from `main` without noisy merge commits. **Never rebase a shared `main` branch!**

---

### D. Working With Remotes (`origin`)

| Command | What it does | Example |
| :--- | :--- | :--- |
| `git remote -v` | Lists linked remote URLs | `git remote -v` |
| `git fetch origin` | Downloads remote changes *without* changing local files | `git fetch origin --prune` |
| `git pull` | Fetches + merges remote changes (`fetch` + `merge`) | `git pull origin main` |
| `git pull --rebase` | Fetches + replays local commits cleanly on top | `git pull --rebase origin main` |
| `git push -u origin <branch>` | Pushes branch and sets upstream tracking | `git push -u origin feat/task-priority` |

---

### E. Stashing & Undoing Mistakes Safely

| Situation | Command | Safe on pushed commits? |
| :--- | :--- | :--- |
| Need to switch branches mid-edit without committing | `git stash push -m "wip: priority filter"` | Yes (local only) |
| Re-apply your latest stashed edits | `git stash pop` | Yes |
| Discard unsaved edits in working directory | `git restore app/src/server.js` | Yes (cannot recover unstaged edits!) |
| Unstage a file you accidentally `git add`ed | `git restore --staged .env` | Yes |
| Undo last local commit, keep edits staged | `git reset --soft HEAD~1` | Only before `push` |
| Undo last commit AND discard its edits | `git reset --hard HEAD~1` | Only before `push` (destructive!) |
| Safely undo a commit already pushed to `main` | `git revert <commit-hash>` | **Yes!** Creates a new inverse commit |
| Recover a branch or commit you accidentally reset/deleted | `git reflog` -> `git switch -c rescue <hash>` | Yes (Git keeps local history ~30 days) |

---

### F. Tagging Releases (Triggers CD Pipelines!)

| Command | What it does | Example |
| :--- | :--- | :--- |
| `git tag -a v1.0.0 -m "Release v1.0.0"` | Creates an annotated release tag | `git tag -a v1.0.0 -m "Initial TaskFlow release"` |
| `git push origin v1.0.0` | Pushes the tag to GitHub (triggers `.github/workflows/cd.yml`) | `git push origin v1.0.0` |

---

## 3. Real-Life Scenario: Shipping a Feature While Fixing a Production Bug

**The Situation:**
You are building a new **task priority** feature on branch `feat/task-priority` for **TaskFlow API** (`app/src/server.js`). Halfway through editing, your team alerts you: *"Production `/health` is returning the wrong service version, and customers need a fix NOW!"*

Here is the exact sequence an engineer follows:

### Step 1: Save unfinished feature work cleanly with `stash`

```bash
# Check where you are and what is modified
git status

# Stash unfinished work so your working directory is clean
git stash push -m "wip: halfway through task priority"
```

### Step 2: Create a hotfix branch from the latest `main`

```bash
git switch main
git pull origin main
git switch -c hotfix/health-version
```

### Step 3: Fix the bug, test locally, and commit

```bash
# After editing app/src/server.js and running tests:
cd app && npm test && cd ..

git add app/src/server.js
git commit -m "fix(api): read APP_VERSION dynamically in /health response"
```

### Step 4: Push hotfix, pass CI, merge, and tag a patch release

```bash
git push -u origin hotfix/health-version
# -> Open Pull Request on GitHub
# -> .github/workflows/ci.yml automatically runs tests & Docker smoke check
# -> Merge PR into main

git switch main
git pull origin main
git branch -d hotfix/health-version

# Tag v1.0.1 so .github/workflows/cd.yml builds & deploys the hotfix!
git tag -a v1.0.1 -m "Hotfix: correct APP_VERSION in /health"
git push origin v1.0.1
```

### Step 5: Resume your feature and handle a merge conflict

```bash
git switch feat/task-priority
git merge main   # Pulls the hotfix into your feature branch
git stash pop    # Restores your unfinished feature edits
```

If `git merge main` reports a **merge conflict** in `app/src/server.js`, Git marks the file like this:

```javascript
<<<<<<< HEAD
const version = "1.0.0"; // your old branch line
=======
const version = process.env.APP_VERSION ?? "1.0.1"; // incoming from main
>>>>>>> main
```

**How to resolve it:**
1. Open `app/src/server.js`, keep the correct combined code, and **delete** the `<<<<<<<`, `=======`, `>>>>>>>` markers.
2. Run `cd app && npm test` to verify nothing broke.
3. Finish the merge:

```bash
git add app/src/server.js
git commit -m "chore: resolve merge conflict with main"
```

---

## 4. Related Files in This Folder

- [`../.gitignore`](../.gitignore) — Prevents `node_modules/`, `.env` secrets, and logs from entering Git.
- [`../.gitattributes`](../.gitattributes) — Prevents Windows `CRLF` vs Linux `LF` bugs in Docker & CI scripts.
- [`commit-conventions.md`](./commit-conventions.md) — Conventional Commits (`feat:`, `fix:`, `ci:`) & PR checklist.
- [`hooks/pre-commit.sample`](./hooks/pre-commit.sample) — Sample client-side Git hook that blocks `.env` leaks and failing tests before commit.
- [`../COMMANDS_GUIDE.md`](../COMMANDS_GUIDE.md#part-3-git--github-commands) — Readable handbook covering Git remote syncing and GitHub (`gh`) CLI commands.
- [`../README.md`](../README.md) — Back to the master DevOps learning roadmap.
