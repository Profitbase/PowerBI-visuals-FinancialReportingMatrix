import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig, DOC_SOURCE } from "../src/config.mjs";

test("loadConfig lists every missing variable", () => {
  assert.throws(
    () => loadConfig({}),
    /Missing in \.env: GITHUB_APP_ID, GITHUB_APP_INSTALLATION_ID, GITHUB_APP_PRIVATE_KEY_PATH/,
  );
});

test("loadConfig reads the key file and returns the doc source", () => {
  const env = {
    GITHUB_APP_ID: "123",
    GITHUB_APP_INSTALLATION_ID: "456",
    GITHUB_APP_PRIVATE_KEY_PATH: "C:/keys/app.pem",
  };
  const cfg = loadConfig(env, (p) => `KEY FROM ${p}`);
  assert.equal(cfg.appId, "123");
  assert.equal(cfg.installationId, 456);
  assert.equal(cfg.privateKey, "KEY FROM C:/keys/app.pem");
  assert.deepEqual(cfg.source, DOC_SOURCE);
});

test("DOC_SOURCE points at the Src repo on develop", () => {
  assert.deepEqual(DOC_SOURCE, {
    owner: "Profitbase",
    repo: "PowerBI-visuals-FinancialReportingMatrix-Src",
    branch: "develop",
  });
});

test("loadConfig rejects a non-numeric installation id", () => {
  const env = { GITHUB_APP_ID: "1", GITHUB_APP_INSTALLATION_ID: "abc", GITHUB_APP_PRIVATE_KEY_PATH: "k" };
  assert.throws(() => loadConfig(env, () => "KEY"), /GITHUB_APP_INSTALLATION_ID must be a number/);
});

test("loadConfig accepts a ready DOCS_TOKEN instead of App credentials", () => {
  const cfg = loadConfig({ DOCS_TOKEN: "ghs_abc" }, () => { throw new Error("must not read a key file"); });
  assert.equal(cfg.token, "ghs_abc");
  assert.deepEqual(cfg.source, DOC_SOURCE);
  assert.equal(cfg.privateKey, undefined);
});
