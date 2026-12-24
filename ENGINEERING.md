# Develop Linkarooie

Use Node 22, pnpm 12.8.1 and the committed lockfile (`pnpm install --frozen-lockfile`). TypeScript 6.0.3, cf 1.1.0, Wrangler 4.164.0 and Prettier 3.9.10 are pinned. No Bun or GitHub Actions are required.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Check and emit readable browser/publisher assets, then run the app with its actual source identity and manifest. |
| `pnpm source:write` | Strictly check Worker and browser source; regenerate committed JavaScript and publisher declaration. |
| `pnpm check:types` | Check separate Worker and DOM environments and reject stale generated output. |
| `pnpm lint` | TypeScript unused-local/parameter checks; this scoped semantic lint is not an ESLint claim. |
| `pnpm format:check` / `pnpm format` | Check or format the explicit maintained-source/gate list in `scripts/format-source.mjs`. |
| `pnpm test` | Behavior, guarded edit/recovery, provider revocation and sharing regressions with fictional fixtures. |
| `pnpm build` | Check types and generated assets, then run a local dry run without provisioning or upload. |
| `pnpm check` | Types, generated parity, semantic lint, formatting and tests. |
| `pnpm run deploy` | Exact clean pushed main, full check/build, source recheck, upload and live source/sharing verification. |

`src/browser` owns collection search/group reconciliation, tag disclosure keyboard controls, owner login/settings, card edit/preview/reorder/recovery, achievements, tags and profile-settings review/apply. The checked `achievement-date.mts`, `profile-settings-fields.mts` and `profile-tag-fields.mts` implementations generate both their readable `public/brand/*.mjs` runtime modules and declarations consumed by the Worker. A declaration cannot silently assert a different implementation. `src/publisher.mts` likewise emits its implementation and declaration together. The two-line `profile-share.js` compatibility entry only imports the maintained shared sharing controller.

`scripts/source-map.json` explicitly maps every committed output. Checks compile in memory and never rewrite source. DOM-only declarations are not runtime assets and are discarded; shared data-helper/publisher declarations are committed and checked for drift. Edit typed source, run `pnpm source:write`, and commit reviewed source and output together.

The Worker program uses Workers globals and the browser program uses DOM globals, without combining their incompatible environments. Existing Worker SQL row/configuration `any` shapes remain a documented legacy boundary; this slice does not claim to validate every database result at runtime. New maintained browser/publisher modules use strict checking. The small pre-paint theme bootstrap remains a nonce-bearing server-rendered literal. DOM contracts are app-owned markup, with field helpers enforcing expected native control types. Response data enters through unknown/record checks before use; existing guarded revisions and conflict recovery remain in place. Shared launcher/sharing/performance code and the licensed web-vitals bundle retain their explicit upstream maintenance/provenance boundary. Each app commits and releases its own assets; no Composer runtime dependency or automatic update is added.

The deployment script captures the reviewed SHA/config/source before checking and building, then rechecks main/HEAD/origin-main, clean status, config and all tracked file bytes/types immediately before upload, including assume-unchanged/skip-worktree edits. It passes the reviewed account and SHA to the bundler and disables automatic provisioning. Local browser and build evidence does not establish production, physical-device or platform-unfurl acceptance.

Linkarooie owns its D1 profile configuration, authored cards, independent card presentation, tags and achievements. It consumes Guestbook's contract-1 `/api/items` and `/api/items/:id` through its reviewed provider binding/origin. Guestbook owns contribution records, private media and approval/revocation: featuring a moment here never grants permission to upload, approve or retain a private source item. Each public request rechecks linked items; unavailable/private items stay hidden. No resource identifiers, binding targets, provider schemas or Composer source pins change in this source-maintenance slice.

`src/card-view.ts` owns the browser-safe linked-content and mounted-destination
view decisions shared by the Worker resolver/collection and reviewed consumers.
It accepts only an already validated current provider item. A reviewed consumer
may copy this MIT source at an exact application revision with its own isolated
transport; no app record, account, credential or remote dependency is copied.

Profile-card adoption is authored in `src/share-card.ts`; `src/browser/share-card-studio.ts` extends the existing owner mutation lock and draft protection. Shared bounded raster inspection and complete PNG validation are authored in `src/browser/share-image.mts`, generating the browser/Worker/Node-readable module and declaration. Source emission processes these shared declarations before Worker checking. `scripts/prepare-share-card.mjs` stages only inspected encoded output for the existing committed-assets release route; it has no deployment or owner activation authority. The public fictional example is authored in `src/launch-kit-example.ts` with reproducible recipe and exact image facts in `docs/examples/`.

## Check the independent Worker

`cloudflare.config.ts` reads the reviewed `wrangler.jsonc` inventory. `wrangler.config.ts` supplies the public asset directory, manifest and source SHA. The original target has one production mode and no preview environment. Missing or unknown modes fail before binding storage.

- `pnpm dev` applies migrations to local D1 with `--local` and runs cf dev with the production binding names. Check the local binding summary. The provider is unavailable until a local Guestbook is running.
- `pnpm exec cf build --mode production` creates the bundle and generated types. Compare `.cloudflare/output/v1/workers/default/worker.config.json` with the target inventory. Preserve the `ITEM_PROVIDER` service for `creator-hub-guestbook`, the independent profile database, the custom domain and the JSON boolean for the postcard link.
- `pnpm build` includes `cf deploy --mode production --no-provision --dry-run`. Test the two Guestbook links, featured picks, theme persistence and withdrawal of a fictional approved item in isolated storage.

The release uses the profile database ID and `--dir migrations`. cf defaults to remote data operations. Keep remote migrations inside the guard. If a rollback is needed, restore the reviewed code with the existing bindings and preserve all database contents, history and credentials. Composer records reference revisions separately.

## Routine releases

Keep the original first edit timestamp in UTC through review, integration and any retry. Set `FIRST_EDIT_UTC` to that ISO timestamp for `pnpm run deploy`. The final log line separates check, bundle, migration, upload, exact identity and sharing times in milliseconds. An absent or future timestamp leaves elapsed time unknown. After the guard, exercise the changed journey on the reference host. Include that action in the 120 seconds and report any overrun on the owning issue under [Composer #624](https://github.com/loftwah/app-composer/issues/624).

The guard runs the same production dry run as `pnpm build` after `pnpm check` verifies the types and generated files. The source comparison between those steps prevents reuse after a change. Standalone builds still run their own type check.
