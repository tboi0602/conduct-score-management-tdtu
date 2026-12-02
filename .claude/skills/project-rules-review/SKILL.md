---
name: project-rules-review
description: Review a PR, branch, or set of files in this repo against the project rules (permission-only RBAC, no hardcoded UI text, reuse of shared components/hooks, server error messages). Use when asked to review/check a PR, "kiểm tra PR", "check rule", "còn hardcode không", or before committing client/server changes.
---

# Project rules review

Canonical rules live in `AGENTS.md`, `client/AGENTS.md`, `server/AGENTS.md`. Read them first; this
skill is the procedure for checking them. Report in Vietnamese unless the user writes in English.

## 1. Get the target

- PR number N (repo remote `origin`):
  `git fetch -f origin pull/N/head:pr-N` then `B=$(git merge-base main pr-N)`.
  `gh` may not be installed; do not depend on it.
- Local work: compare the working tree with `main`.
- List changed code files: `git diff --name-only --diff-filter=ACMR $B pr-N -- '*.ts' '*.tsx'`.
- Always state the commit you reviewed (`git log --oneline -1 pr-N`), because PRs move.

Never check out the PR over a dirty worktree. To run scripts against a PR, extract it into the
scratchpad: `git archive pr-N client/src | tar -x -C <scratch>` and copy
`client/scripts/check-design-rules.mjs` to `<scratch>/client/scripts/`.

## 2. Automated client check

```bash
node client/scripts/check-design-rules.mjs --changed main        # local work
node <scratch>/client/scripts/check-design-rules.mjs --json      # extracted PR
```

Rules: `hardcoded-text`, `locale-ternary`, `raw-button`, `raw-input`, `native-select`,
`native-title`, `native-dialog`, `inline-query-key`, `fetch-in-component`, `role-hardcode`
(errors); `debounce-delay`, `generic-error-toast`, `emoji-icon` (warnings).
Separate findings in files the PR changed from pre-existing ones in untouched files.
Spot-check a sample of each rule for false positives before reporting counts.

## 3. Role hardcoding (server + client)

Run on every changed file, then read each hit and classify it:

```bash
git grep -nE '\b(ADMIN|STUDENT_AFFAIRS|EVENT_ORGANIZER|STUDENT|LECTURER)\b|role\.code|\.code ===|roleName|ROLE_NAMES|MANAGEMENT_ROLES|r\."code"|allowedRoles|roleIds\[0\]' pr-N -- server/src client/src
```

- A (must fix): any decision, filter, or UI gate based on a role code; role-code constant lists;
  `roleName` APIs; `session.user.role` checks; client-side hardcoded role lists.
- B (will break): `id = code` fake role lists, sending role ids as `roleName`, session role taken
  from `userRoles[0]`, client and server disagreeing on protected roles.
- C (fine): seeds, migrations, tests, i18n labels, login mode `"STUDENT" | "ADMIN"`, screen mode
  `"STUDENT" | "STAFF"`, error codes such as `STAFF_ROLE_INVALID`, displaying `displayName || code`.

Also verify the permission-only invariants on the server: refresh does not check role codes;
role assignment follows the `user.assign-role` / permission-subset / `*` rules; roles holding `*`
cannot be renamed/deleted; the last
`*` holder is protected; role code format is validated.

## 4. Reuse and error-message review (manual)

For each changed component/hook, check against the table in `client/AGENTS.md`
("Shared building blocks"): Button/IconButton/Input/CustomSelect/Modal/ConfirmDialog/SheetTable,
`useApi`, `usePaginatedData`, `useUrlQueryState`, `useDebounce(…, 500)`, `queryKeys`,
`access.can`. Request logic (`useQuery`/`useMutation`) must live in hooks, not components.

For each `catch`/`onError`: the shown message must be the server message for 4xx
(`useApi` or `extractServerErrorMessage(error, t.key)`). Flag generic sentences that hide it.
Check that removed endpoints have no remaining client calls or buttons.

## 5. Report

Group by severity: blocking (security/auth/data bugs), rule violations (A items, hardcoded text,
missing reuse), minor. For each item give `path:line`, what is wrong, and the replacement the
rules prescribe. End with counts per category and say what was not verified (for example: the
app was not run, regex scan can miss text passed through variables).

Only post comments to GitHub when the user asks; show the text first if it was drafted by you.
