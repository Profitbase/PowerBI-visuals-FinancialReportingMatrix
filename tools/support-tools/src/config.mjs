import { readFileSync } from "node:fs";

export const DOC_SOURCE = {
  owner: "Profitbase",
  repo: "PowerBI-visuals-FinancialReportingMatrix-Src",
  branch: "develop",
};

const REQUIRED = ["GITHUB_APP_ID", "GITHUB_APP_INSTALLATION_ID", "GITHUB_APP_PRIVATE_KEY_PATH"];

export function loadConfig(env = process.env, readFile = (p) => readFileSync(p, "utf8")) {
  if (env.DOCS_TOKEN) return { token: env.DOCS_TOKEN, source: DOC_SOURCE };
  const missing = REQUIRED.filter((k) => !env[k]);
  if (missing.length) throw new Error(`Missing in .env: ${missing.join(", ")}`);
  if (!/^[1-9]\d*$/.test(env.GITHUB_APP_INSTALLATION_ID)) {
    throw new Error("GITHUB_APP_INSTALLATION_ID must be a number");
  }
  return {
    appId: env.GITHUB_APP_ID,
    installationId: Number(env.GITHUB_APP_INSTALLATION_ID),
    privateKey: readFile(env.GITHUB_APP_PRIVATE_KEY_PATH),
    source: DOC_SOURCE,
  };
}
