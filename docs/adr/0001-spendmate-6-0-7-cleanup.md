# ADR-0001: SpendMate 6.0.7 cleanup — spending-only, no upstream server, local-file backup

**Date**: 2026-12-12
**Status**: accepted
**Deciders**: NB (boss), Luffy

## Context

SpendMate is a fork of the open-source 6pm app (Odd Eggs Studio, Apache-2.0), rebranded and
reshaped into a personal expense tracker. A full audit at `4655548e` (6.0.6) found roughly
25,000–32,000 lines of dead code, several features whose UI was removed while their code stayed,
and three medium security findings: the shipped IPA still pointed at the upstream dev server
(`dev.at6pm.app`), anonymous funnel analytics were on by default, and forced update had no
signature or grace period. The 6.0.7 update fixes the whole audit list in staged commits.

## Decision

1. **Spending-only, completely.** Income entry, income plans and work/takings are removed from
   every live path. Old schema, migrations and backup fields stay so existing data and old
   backups still read correctly; nothing new can write income.
2. **No upstream server.** The release build uses a `spendmate` variant with `apiBase: null`
   and no upstream associated domains. The `e2e-test` variant the build workflow sets resolves
   to the same safe configuration, so the IPA cannot reach `dev.at6pm.app` or `at6pm.app`.
   Funnel analytics default to off and are not mounted. Upstream Sentry/RevenueCat keys are
   removed from `eas.json`; the Max framework stays, to be wired to the owner's own keys later.
3. **Backup is a local file.** Export/import and fresh-install restore use an encrypted file via
   Files/share sheet, reusing the existing backup engine and schema. Server backup is dropped
   together with the upstream server.
4. **Removed features**: owed/split, together (shared pots), travel/FX, inbox, and the old
   looks/themes/fonts. Receiving-account/QR of the owner stays. Schema for removed features
   stays for old data.
5. **Kept**: all 10 languages (only dead i18n keys of removed features are cut), the Max
   framework, `apps/api`, `apps/web` and Android code (a future APK build is planned), and
   store/design/plans/docs as reference material.

## Alternatives Considered

### Keep the upstream server for backup/together/FX
- **Pros**: no feature loss; encrypted backup already works.
- **Cons**: metadata and identity tokens leave the phone to infrastructure the owner does not
  control; a dev server can be reset or deleted at any time.
- **Why not**: the app's promise is on-device data; the owner chose local-file backup instead.

### Run a self-hosted API
- **Pros**: server backup and shared pots could return under the owner's control.
- **Cons**: hosting, auth, abuse and maintenance burden for a personal app.
- **Why not**: out of scope for 6.0.7; `apps/api` stays in the repo if this is revisited.

### Delete old schema together with removed features
- **Pros**: smaller codebase, no legacy fields.
- **Cons**: old backups and downgrading to 6.0.6 would break; data loss risk.
- **Why not**: schema is cheap to keep and expensive to lose.

## Consequences

### Positive
- The IPA sends nothing to upstream infrastructure; the on-device claim becomes true by default.
- An estimated 45,000–55,000 lines are cut across the staged cleanup, shrinking build and
  review surface.
- Backup/restore works without any server, including on a fresh install.

### Negative
- Server backup, shared pots, FX refresh and funnel counts stop working until/unless the owner
  runs his own backend.
- Anyone relying on income entry loses it; historical income rows remain readable only.

### Risks
- Large deletions can break references: mitigated by one commit per stage, reference removal
  before file deletion, and a local gate (typecheck + tests) before every push. Baseline at
  `4655548e`: typecheck green across packages; domain vitest 2,781 green
  (`TZ=Asia/Ho_Chi_Minh`); i18n green; mobile jest 1,374/1,375 with one pre-existing red
  (`report-v2-model.test.ts`) — the per-stage gate is no new reds.
- Swift/native code cannot compile locally: stages touching native targets rely on the CI tag
  build, with an optional `workflow_dispatch` test build mid-way.
- Rollback is reverting the stage commit; no tag or release until the final 6.0.7 stage.
