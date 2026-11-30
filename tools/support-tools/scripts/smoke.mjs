// Live check: node --env-file=.env tools/support-tools/scripts/smoke.mjs [keyword ...]
import { loadConfig } from "../src/config.mjs";
import { createGitHubClient, tokenProviderFor } from "../src/github.mjs";
import { createDocService } from "../src/doc-service.mjs";

const config = loadConfig();
const docs = createDocService({
  client: createGitHubClient({ getToken: tokenProviderFor(config) }),
  source: config.source,
});

const keywords = process.argv.slice(2).length ? process.argv.slice(2) : ["license"];
const hits = await docs.search(keywords, { limit: 5 });
console.log(`hits for ${JSON.stringify(keywords)}: ${hits.length}`);
for (const h of hits) console.log(`  ${h.score}  ${h.area}  ${h.path}`);
if (hits.length) {
  const text = await docs.read(hits[0].path);
  console.log(`read ${hits[0].path}: ${text.length} chars`);
}
