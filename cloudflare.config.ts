import { bindings, defineConfig } from "cf/config";
import { readFileSync } from "node:fs";

// Preserve the reference profile's reviewed domain, storage and provider.
const root = JSON.parse(
  readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8"),
);

export default defineConfig(({ mode }) => {
  if (mode !== "production")
    throw Error("This installation only defines --mode production.");
  const [db] = root.d1_databases,
    [provider] = root.services;
  const vars = root.vars;
  const showPostcards: unknown = vars.SHOW_POSTCARD_FORM;
  if (
    root.d1_databases.length !== 1 ||
    !db?.database_id ||
    db.binding !== "DB" ||
    root.routes.length !== 1 ||
    !root.routes[0].custom_domain ||
    root.assets.binding !== "ASSETS" ||
    root.services.length !== 1 ||
    provider.binding !== "ITEM_PROVIDER" ||
    provider.service !== "creator-hub-guestbook" ||
    vars.PROVIDER_ID !== "guestbook" ||
    vars.PROVIDER_ORIGIN !== "https://creator-hub-guestbook.loftwah.com" ||
    typeof showPostcards !== "boolean"
  )
    throw Error(
      "Review the Creator Hub domain, database and paired Guestbook.",
    );
  return {
    accountId: root.account_id,
    worker: {
      name: root.name,
      entrypoint: root.main,
      compatibilityDate: root.compatibility_date,
      compatibilityFlags: root.compatibility_flags,
      workersDev: root.workers_dev,
      previewUrls: root.preview_urls,
      observability: {
        enabled: root.observability.enabled,
        headSamplingRate: root.observability.head_sampling_rate,
      },
      domains: [root.routes[0].pattern],
      assets: { runWorkerFirst: root.assets.run_worker_first },
      env: {
        PUBLIC_ORIGIN: bindings.text(vars.PUBLIC_ORIGIN),
        PROFILE_ORIGIN: bindings.text(vars.PROFILE_ORIGIN),
        PROVIDER_ORIGIN: bindings.text(vars.PROVIDER_ORIGIN),
        PROVIDER_ID: bindings.text(vars.PROVIDER_ID),
        SHOW_POSTCARD_FORM: bindings.json(showPostcards),
        PROVIDER_MOUNT: bindings.text(vars.PROVIDER_MOUNT),
        DB: bindings.d1({ name: db.database_name, id: db.database_id }),
        ITEM_PROVIDER: bindings.worker({ worker: provider.service }),
        ASSETS: bindings.assets(),
      },
    },
  };
});
