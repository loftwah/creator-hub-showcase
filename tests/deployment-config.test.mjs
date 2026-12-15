import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import cf from "../cloudflare.config.ts";
const inventory = JSON.parse(
  readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8"),
);

test("Showcase retains the independent profile, asset and database settings", () => {
  const { accountId, worker } = cf({ mode: "production" });
  assert.equal(accountId, inventory.account_id);
  assert.equal(worker.name, inventory.name);
  assert.equal(worker.entrypoint, inventory.main);
  assert.equal(worker.compatibilityDate, inventory.compatibility_date);
  assert.deepEqual(worker.compatibilityFlags, inventory.compatibility_flags);
  assert.equal(worker.workersDev, inventory.workers_dev);
  assert.equal(worker.previewUrls, false);
  assert.deepEqual(
    worker.domains,
    inventory.routes.map((route) => route.pattern),
  );
  assert.deepEqual(worker.observability, {
    enabled: inventory.observability.enabled,
    headSamplingRate: inventory.observability.head_sampling_rate,
  });
  assert.deepEqual(worker.assets, {
    runWorkerFirst: inventory.assets.run_worker_first,
  });
  const db = inventory.d1_databases[0];
  assert.deepEqual(worker.env.DB, {
    type: "d1",
    id: db.database_id,
    name: db.database_name,
  });
  assert.deepEqual(worker.env.ASSETS, { type: "assets" });
});

test("postcard links use the reference Guestbook service and a JSON boolean", () => {
  const {
    worker: { env },
  } = cf({ mode: "production" });
  assert.deepEqual(env.ITEM_PROVIDER, {
    type: "worker",
    worker: inventory.services[0].service,
  });
  assert.deepEqual(env.SHOW_POSTCARD_FORM, { type: "json", value: true });
  for (const [name, value] of Object.entries(inventory.vars)) {
    assert.deepEqual(env[name], {
      type: typeof value === "string" ? "text" : "json",
      value,
    });
  }
  assert.equal(
    env.PROVIDER_ORIGIN.value,
    "https://creator-hub-guestbook.loftwah.com",
  );
  assert.equal(env.PROVIDER_MOUNT.value, "/guestbook");
});

test("unknown and preview modes cannot inherit production storage or provider access", () => {
  for (const mode of [undefined, "preview", "prod"])
    assert.throws(() => cf({ mode }), /only defines/);
});
