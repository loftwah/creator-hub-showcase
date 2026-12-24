import { verifySharing } from "./verify-sharing.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
const started = performance.now();
const offset = Date.now() - Date.parse(process.env.FIRST_EDIT_UTC ?? "");
const stages = {};
let step = "preflight",
  last = started;
function stage(name) {
  const now = performance.now();
  stages[step] = Math.round(now - last);
  last = now;
  step = name;
}
const git = (args) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (git(["status", "--porcelain"]))
  throw new Error("Commit reviewed source before release");
if (
  git(["branch", "--show-current"]) !== "main" ||
  git(["rev-parse", "HEAD"]) !== git(["rev-parse", "origin/main"])
)
  throw new Error("Production requires exact reviewed pushed main");
// Bind verification and upload to this candidate, never a newly read post-build SHA.
const sha = git(["rev-parse", "HEAD"]);
process.on("exit", (code) => {
  const phase = step;
  stage("exit");
  const guardMs = Math.round(last - started);
  const elapsedMs =
    Number.isFinite(offset) && offset >= 0 ? offset + guardMs : null;
  console.error(
    JSON.stringify({
      sha,
      phase,
      stages,
      guardMs,
      elapsedMs,
      verified: code === 0 && phase === "verified",
      withinBudget: elapsedMs === null ? null : elapsedMs <= 120000,
    }),
  );
});
const root = realpathSync(".");
const remote = git(["remote", "get-url", "origin"]);
const targetConfig = readFileSync("wrangler.jsonc");
// An independent deployment verifies its own origin, not the operator's.
const publicOrigin = JSON.parse(targetConfig).vars?.PUBLIC_ORIGIN ?? "";
const { account_id: accountId, d1_databases: databases } =
  JSON.parse(targetConfig);
const [db] = databases;
if (
  databases.length !== 1 ||
  db.binding !== "DB" ||
  db.database_name !== "creator-hub-showcase" ||
  !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(db.database_id) ||
  db.migrations_dir !== "migrations" ||
  !/^[a-f0-9]{32}$/.test(accountId) ||
  (process.env.CLOUDFLARE_ACCOUNT_ID &&
    process.env.CLOUDFLARE_ACCOUNT_ID !== accountId)
)
  throw Error("Check the reviewed Showcase account and D1 target.");
const objectFormat = git(["rev-parse", "--show-object-format"]);
const files = git(["ls-tree", "-r", "-z", sha])
  .split("\0")
  .filter(Boolean)
  .map((entry) => {
    const match = /^(100644|100755) blob ([a-f0-9]+)\t([\s\S]+)$/.exec(entry);
    if (!match)
      throw new Error("Release source must contain regular tracked files");
    return { mode: match[1], hash: match[2], path: resolve(root, match[3]) };
  });
// Compare actual bytes with the captured Git tree, including assume-unchanged and
// skip-worktree files that status alone can miss. Config is also pinned explicitly.
const unchanged = () => {
  try {
    if (
      git(["status", "--porcelain"]) ||
      git(["branch", "--show-current"]) !== "main" ||
      git(["rev-parse", "HEAD"]) !== sha ||
      git(["rev-parse", "refs/remotes/origin/main"]) !== sha ||
      git(["remote", "get-url", "origin"]) !== remote ||
      !readFileSync("wrangler.jsonc").equals(targetConfig)
    )
      throw new Error("Source or target identity changed");
    for (const file of files) {
      const stat = lstatSync(file.path);
      if (
        !stat.isFile() ||
        realpathSync(file.path) !== file.path ||
        Boolean(stat.mode & 0o111) !== (file.mode === "100755")
      )
        throw new Error("Tracked file type changed");
      const bytes = readFileSync(file.path);
      const hash = createHash(objectFormat)
        .update(`blob ${bytes.length}\0`)
        .update(bytes)
        .digest("hex");
      if (hash !== file.hash) throw new Error("Tracked source bytes changed");
    }
  } catch (cause) {
    throw new Error(
      "The reviewed workspace changed during release verification.",
      { cause },
    );
  }
};
const run = (args) =>
  execFileSync("pnpm", args, {
    stdio: "inherit",
    env: {
      ...process.env,
      CLOUDFLARE_ACCOUNT_ID: accountId,
      SHOWCASE_REVIEWED_SHA: sha,
    },
  });
unchanged();
stage("checks");
run(["check"]);
unchanged();
// check just verified types and the emitted files against this exact tree.
stage("bundle");
run(["cf", "deploy", "--mode", "production", "--no-provision", "--dry-run"]);
unchanged();
// cf uses the D1 ID and defaults to remote access. Apply forward migrations
// only to this reference Worker’s reviewed database, after the dry run.
stage("migrations");
run([
  "cf",
  "d1",
  "migrations",
  "apply",
  db.database_id,
  "--dir",
  db.migrations_dir,
  "--mode",
  "production",
]);
unchanged();
stage("upload");
run(["cf", "deploy", "--no-provision", "--mode", "production"]);

stage("identity");
let verified = false;
for (let attempt = 0; attempt < 12; attempt++) {
  try {
    if (!publicOrigin)
      throw new Error("wrangler.jsonc must declare vars.PUBLIC_ORIGIN");
    const response = await fetch(publicOrigin + "/build.json", {
      headers: { "User-Agent": "Mozilla/5.0 (AppComposer verification)" },
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok && (await response.json()).revision === sha) {
      verified = true;
      break;
    }
  } catch {}
  await new Promise((resolve) => setTimeout(resolve, 1500));
}
if (!verified) throw new Error("Live source identity did not converge");
// Assets can briefly 404 while a new deployment propagates to the edge. Retry the
// sharing probe so a slow asset upload cannot look like a broken social card.
stage("sharing");
let sharingVerified = false;
for (let attempt = 0; attempt < 8; attempt++) {
  try {
    await verifySharing(publicOrigin);
    sharingVerified = true;
    break;
  } catch (error) {
    if (attempt === 7) throw error;
  }
  await new Promise((resolve) => setTimeout(resolve, 2500));
}
if (!sharingVerified) throw new Error("Live sharing card did not converge");
console.log("Verified live showcase " + sha);
stage("verified");
