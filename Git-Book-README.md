# The Git Book
### A practical command reference for everyday development

> A beginner-friendly Git handbook covering repositories, branches, checkout, reset, remove, history, commits, remotes, push, pull, and recovery.

---

## Table of Contents

1. [What is Git?](#1-what-is-git)
2. [Install and configure Git](#2-install-and-configure-git)
3. [Create and clone repositories](#3-create-and-clone-repositories)
4. [Check status and inspect changes](#4-check-status-and-inspect-changes)
5. [Stage and commit changes](#5-stage-and-commit-changes)
6. [Branches: create, list, switch, rename, delete](#6-branches-create-list-switch-rename-delete)
7. [Restore, reset, and undo](#7-restore-reset-and-undo)
8. [Remove files and clean folders](#8-remove-files-and-clean-folders)
9. [Remote repositories](#9-remote-repositories)
10. [Push, pull, and fetch](#10-push-pull-and-fetch)
11. [Merge, rebase, and cherry-pick](#11-merge-rebase-and-cherry-pick)
12. [Stash and tags](#12-stash-and-tags)
13. [Useful history and comparison commands](#13-useful-history-and-comparison-commands)
14. [Common workflows](#14-common-workflows)
15. [Troubleshooting](#15-troubleshooting)
16. [Command quick reference](#16-command-quick-reference)
17. [Safety notes](#17-safety-notes)

---

## 1. What is Git?

Git is a version control system. It records changes to files so you can review history, work on separate features, collaborate with others, and restore earlier versions.

### Important terms

| Term | Meaning |
|---|---|
| Repository (repo) | A project tracked by Git |
| Working tree | The files currently in your project folder |
| Staging area / index | Changes selected for the next commit |
| Commit | A saved snapshot in project history |
| Branch | An independent line of development |
| Remote | A repository hosted elsewhere, such as GitHub |
| `origin` | The conventional name for the primary remote |
| `HEAD` | The current commit / checkout position |
| Merge | Combines histories from branches |
| Rebase | Replays commits on top of another base |

### The basic Git cycle

```text
Edit files
   |
   v
git add
   |
   v
Staging area
   |
   v
git commit
   |
   v
Local repository
   |
   v
git push
   |
   v
Remote repository (for example, GitHub)
```

---

## 2. Install and configure Git

Check whether Git is installed:

```bash
git --version
```

Set your author name and email (usually once per computer):

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

View configuration:

```bash
git config --list
git config user.name
git config user.email
```

Set the default initial branch name:

```bash
git config --global init.defaultBranch main
```

Set a default editor (example: VS Code):

```bash
git config --global core.editor "code --wait"
```

---

## 3. Create and clone repositories

### Start tracking an existing folder

```bash
cd path/to/project
git init
```

### Clone an existing remote repository

```bash
git clone https://github.com/USERNAME/REPOSITORY.git
cd REPOSITORY
```

Clone into a folder with a different name:

```bash
git clone https://github.com/USERNAME/REPOSITORY.git my-folder
```

### Create a README and first commit

```bash
echo "# My Project" > README.md
git add README.md
git commit -m "docs: add README"
```

---

## 4. Check status and inspect changes

| Purpose | Command |
|---|---|
| Full working-tree status | `git status` |
| Short status | `git status --short` |
| Current branch | `git branch --show-current` |
| Unstaged differences | `git diff` |
| Staged differences | `git diff --staged` |
| Differences between branches | `git diff main..feature` |
| Show a commit | `git show COMMIT_HASH` |
| List tracked files | `git ls-files` |
| Show ignored files | `git status --ignored` |

A short status uses symbols such as `M` (modified), `A` (added), and `??` (untracked).

---

## 5. Stage and commit changes

Staging chooses which changes go into the next commit.

```bash
git add file.txt       # Stage one file
git add src/           # Stage a folder
git add .              # Stage changes under current folder
git add -A             # Stage all changes, including deletions
```

Review what is staged:

```bash
git status
git diff --staged
```

Create a commit:

```bash
git commit -m "feat: add login page"
```

Commit tracked-file modifications and deletions without separately running `git add`:

```bash
git commit -am "fix: update validation"
```

This does **not** include new untracked files.

Change the most recent commit message:

```bash
git commit --amend -m "docs: update setup guide"
```

Add staged changes to the most recent commit:

```bash
git add .
git commit --amend --no-edit
```

Be careful when amending a commit that has already been pushed, especially if other people use that branch.

### Good commit message examples

```text
feat: add user profile page
fix: handle invalid login credentials
docs: update installation instructions
refactor: simplify API service
test: add authentication tests
chore: update dependencies
```

---

## 6. Branches: create, list, switch, rename, delete

Branches let you work on features or fixes without directly changing the main line of development.

### List branches

```bash
git branch                 # Local branches
git branch -r              # Remote branches
git branch -a              # Local and remote-tracking branches
git branch --show-current  # Current branch
```

### Create branches

```bash
git branch feature/login       # Create, stay on current branch
git switch -c feature/login    # Create and switch
```

Older equivalent:

```bash
git checkout -b feature/login
```

### Switch branches

```bash
git switch main
git switch develop
git switch feature/login
```

Older equivalent:

```bash
git checkout main
```

Return to the previous branch:

```bash
git switch -
```

### Rename branches

```bash
git branch -m new-name                 # Rename current branch
git branch -m old-name new-name        # Rename another local branch
```

### Delete branches

```bash
git branch -d feature/login            # Delete merged local branch
git branch -D feature/login            # Force-delete local branch
git push origin --delete feature/login # Delete remote branch
```

Git normally will not delete the branch you are currently on. Switch to another branch first.

---

## 7. Restore, reset, and undo

These commands have different purposes. Check `git status` before undoing anything.

### Unstage a file but keep its edits

```bash
git restore --staged file.txt
```

Unstage everything:

```bash
git reset
```

### Discard edits in a tracked file

```bash
git restore file.txt
```

This discards unstaged changes in that file. It does not normally remove untracked files.

### Reset the current branch to an earlier commit

```bash
git reset --soft HEAD~1
```

Moves the branch back one commit and keeps the changes staged.

```bash
git reset --mixed HEAD~1
```

Moves the branch back one commit and keeps the changes in the working tree, unstaged. This is the default reset mode.

```bash
git reset --hard HEAD~1
```

Moves the branch back one commit and discards tracked working-tree and staging changes.

Reset to a particular commit:

```bash
git reset --hard COMMIT_HASH
```

Reset to match the remote main branch:

```bash
git fetch origin
git reset --hard origin/main
```

**Warning:** `--hard` can permanently discard uncommitted work. Make a backup or stash changes first if you might need them.

### Safer alternative for undoing a published commit

```bash
git revert COMMIT_HASH
```

`git revert` creates a new commit that reverses the selected commit. It is usually safer than rewriting shared history.

---

## 8. Remove files and clean folders

### Remove a tracked file from Git and the working folder

```bash
git rm file.txt
```

### Remove a tracked folder

```bash
git rm -r folder/
```

### Stop tracking a file but keep it on your computer

```bash
git rm --cached file.txt
```

### Stop tracking a folder but keep its local files

```bash
git rm -r --cached folder/
```

### Rebuild the Git index while keeping working files

```bash
git rm -r --cached .
git add .
```

Use this carefully; review `.gitignore` first.

### Remove untracked files and folders

Preview first:

```bash
git clean -n
git clean -nd
```

Delete untracked files:

```bash
git clean -f
```

Delete untracked files and directories:

```bash
git clean -fd
```

Also remove ignored files (very destructive; preview first):

```bash
git clean -ndx
git clean -fdx
```

`git clean` does not remove tracked files. Its force options can permanently delete untracked work.

---

## 9. Remote repositories

A remote is another copy of your repository, often hosted on GitHub, GitLab, or Bitbucket.

### List remote connections

```bash
git remote
git remote -v
```

### Add a remote

```bash
git remote add origin https://github.com/USERNAME/REPOSITORY.git
```

### Change the remote URL

```bash
git remote set-url origin https://github.com/USERNAME/NEW-REPOSITORY.git
```

### Show a remote URL

```bash
git remote get-url origin
```

### Rename or remove a remote

```bash
git remote rename origin upstream
git remote remove origin
```

Removing a remote only removes the local connection name; it does not delete the hosted repository.

---

## 10. Push, pull, and fetch

### Push a branch to the remote

```bash
git push origin main
git push origin develop
```

Set the upstream on the first push:

```bash
git push -u origin feature/login
```

After setting upstream, you can often use:

```bash
git push
```

### Fetch remote changes

```bash
git fetch
git fetch origin
git fetch --all
git fetch --all --prune
```

Fetch downloads remote updates but does not merge them into your current branch.

### Pull remote changes

```bash
git pull
git pull origin main
```

Pull fetches and then integrates changes into the current branch.

### Force push

Prefer the safer form:

```bash
git push --force-with-lease
```

Avoid `git push --force` unless you understand the impact. Force pushing can overwrite commits on a shared remote branch.

---

## 11. Merge, rebase, and cherry-pick

### Merge another branch into the current branch

```bash
git switch main
git merge feature/login
```

### Abort a merge in progress

```bash
git merge --abort
```

### Rebase a feature branch onto main

```bash
git switch feature/login
git fetch origin
git rebase origin/main
```

Abort a rebase:

```bash
git rebase --abort
```

Continue after resolving conflicts:

```bash
git add .
git rebase --continue
```

### Copy one commit onto the current branch

```bash
git cherry-pick COMMIT_HASH
```

Abort a cherry-pick:

```bash
git cherry-pick --abort
```

Do not rebase commits that other people already depend on unless your team has agreed to rewrite that history.

---

## 12. Stash and tags

### Temporarily save work

```bash
git stash
git stash push -m "work in progress"
git stash list
git stash show -p
git stash apply
git stash pop
git stash drop
```

- `apply` restores a stash but keeps it in the stash list.
- `pop` restores it and removes it if successful.
- `drop` deletes a stash entry.

### Tags

```bash
git tag                         # List tags
git tag v1.0.0                  # Create a lightweight tag
git tag -a v1.0.0 -m "Release 1.0.0"
git show v1.0.0                 # Inspect a tag
git push origin v1.0.0          # Push one tag
git push origin --tags          # Push all tags
git tag -d v1.0.0               # Delete local tag
git push origin --delete v1.0.0 # Delete remote tag
```

---

## 13. Useful history and comparison commands

```bash
git log
git log --oneline
git log --oneline --graph --all
git log -5
git log --author="Your Name"
git log -- file.txt
git show HEAD
git show HEAD~1
git diff main..feature/login
git diff --stat
git blame file.txt
git reflog
```

`git reflog` is especially useful for finding recent branch movements and commits after an accidental reset. Recovery is not guaranteed forever; reflog entries can expire and unreachable objects can be cleaned up.

---

## 14. Common workflows

### A. Start a new feature

```bash
git switch main
git pull origin main
git switch -c feature/user-profile

# Make your changes
git status
git add .
git commit -m "feat: add user profile"
git push -u origin feature/user-profile
```

### B. Update your existing branch

```bash
git switch develop
git pull origin develop

# Make your changes
git add .
git commit -m "fix: resolve profile issue"
git push origin develop
```

### C. Create a branch and publish it

```bash
git switch -c feature/new-dashboard
git add .
git commit -m "feat: add dashboard"
git push -u origin feature/new-dashboard
```

### D. Undo the latest local commit but keep your work

```bash
git reset --soft HEAD~1
```

### E. Undo a commit that has already been shared

```bash
git revert COMMIT_HASH
git push
```

### F. Make your local main match remote main

```bash
git fetch origin
git switch main
git reset --hard origin/main
```

This discards local tracked changes and local commits that are not on `origin/main`. Back up anything important first.

---

## 15. Troubleshooting

### Error: `src refspec main does not match any`

Check your current branch and whether you have made a commit:

```bash
git branch --show-current
git status
git log --oneline -1
```

If the repository has no commit yet:

```bash
git add .
git commit -m "initial commit"
```

Push the branch that actually exists:

```bash
git push -u origin main
```

If your branch is named `master` or `develop`, use that name instead, or rename it intentionally.

### Error: `fatal: remote origin already exists`

```bash
git remote -v
git remote set-url origin https://github.com/USERNAME/REPOSITORY.git
```

### Error: `nothing to commit, working tree clean`

There are no detected changes to commit. Check:

```bash
git status
git log --oneline -5
```

### Error: push rejected / non-fast-forward

Fetch and integrate remote changes first:

```bash
git fetch origin
git pull --rebase origin main
git push origin main
```

Use the correct branch name. Resolve any conflicts before continuing.

### See what Git will ignore

```bash
git check-ignore -v path/to/file
```

---

## 16. Command quick reference

| Task | Command |
|---|---|
| Initialize repository | `git init` |
| Clone repository | `git clone URL` |
| Check status | `git status` |
| List local branches | `git branch` |
| List all branches | `git branch -a` |
| Create and switch branch | `git switch -c NAME` |
| Switch branch | `git switch NAME` |
| Rename current branch | `git branch -m NAME` |
| Delete merged branch | `git branch -d NAME` |
| Force-delete branch | `git branch -D NAME` |
| Stage all changes | `git add -A` |
| Commit | `git commit -m "MESSAGE"` |
| View history | `git log --oneline --graph --all` |
| Unstage file | `git restore --staged FILE` |
| Discard file edits | `git restore FILE` |
| Undo last commit, keep staged | `git reset --soft HEAD~1` |
| Revert a commit safely | `git revert HASH` |
| Remove tracked file | `git rm FILE` |
| Stop tracking, keep local file | `git rm --cached FILE` |
| List remotes | `git remote -v` |
| Add remote | `git remote add origin URL` |
| Fetch updates | `git fetch --all` |
| Pull changes | `git pull` |
| Push branch | `git push origin BRANCH` |
| Push and set upstream | `git push -u origin BRANCH` |
| Delete remote branch | `git push origin --delete NAME` |
| Save work temporarily | `git stash` |
| Restore stash | `git stash pop` |
| Inspect recent HEAD movements | `git reflog` |

---

## 17. Safety notes

1. **Check before deleting:** use `git status` and inspect the target branch or files.
2. **Be careful with `git reset --hard`:** it discards tracked uncommitted changes.
3. **Preview `git clean`:** run `git clean -n` or `git clean -nd` before deleting untracked content.
4. **Prefer `git revert` for shared commits:** it preserves existing history and adds an undo commit.
5. **Avoid force-pushing shared branches:** if necessary, prefer `--force-with-lease` and coordinate with your team.
6. **Commit meaningful units of work:** small, clear commits are easier to review and undo.
7. **Never commit secrets:** keep passwords, API keys, private keys, and `.env` files out of Git. Use `.gitignore` and rotate a secret if it was already pushed.

### Example `.gitignore`

```gitignore
node_modules/
dist/
build/
.env
.env.*
!.env.example
.DS_Store
```

---

**End of The Git Book**

Keep this guide nearby, but always check `git status` before destructive commands. For the complete official reference, see [Git Documentation](https://git-scm.com/doc).
