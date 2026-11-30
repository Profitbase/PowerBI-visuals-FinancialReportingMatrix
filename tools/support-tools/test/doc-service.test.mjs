import { test } from "node:test";
import assert from "node:assert/strict";
import { createDocService } from "../src/doc-service.mjs";

const SOURCE = { owner: "o", repo: "r", branch: "develop" };
const FILES = {
  "documentation/user-docs/_index.md": "- [[user-docs/how-to/hide-row]] — hide one row",
  "documentation/user-docs/how-to/_section-index.md": "- [[user-docs/how-to/export-to-excel]] — export to Excel",
  "documentation/bugs-history/_index.md":
    "| [#146](0146-export-to-excel-with-json-format.md) | 2021-01-01 | export | export-excel | fixed | Excel export drops JSON formats |",
  "documentation/user-docs/how-to/export-to-excel.md": "# Export to Excel",
};

function fakeClient() {
  const calls = { listFiles: 0, readFile: [] };
  return {
    calls,
    async listFiles(source) {
      assert.deepEqual(source, SOURCE);
      calls.listFiles += 1;
      return [
        "documentation/user-docs/how-to/hide-row.md",
        "documentation/user-docs/how-to/export-to-excel.md",
        "documentation/bugs-history/0146-export-to-excel-with-json-format.md",
      ];
    },
    async readFile(source, path) {
      calls.readFile.push(path);
      if (!(path in FILES)) throw new Error(`no file ${path}`);
      return FILES[path];
    },
  };
}

test("search loads the index once per session", async () => {
  const client = fakeClient();
  const docs = createDocService({ client, source: SOURCE });
  const first = await docs.search(["excel"]);
  await docs.search(["row"]);
  assert.equal(client.calls.listFiles, 1);
  assert.equal(client.calls.readFile.length, 3);
  // the bug scores higher: "excel" is in its name, features and symptom
  assert.deepEqual(first.map((h) => h.path), [
    "documentation/bugs-history/0146-export-to-excel-with-json-format.md",
    "documentation/user-docs/how-to/export-to-excel.md",
  ]);
});

test("search retries the load after a failure", async () => {
  const client = fakeClient();
  let fail = true;
  const flaky = { ...client, listFiles: async (s) => { if (fail) { fail = false; throw new Error("down"); } return client.listFiles(s); } };
  const docs = createDocService({ client: flaky, source: SOURCE });
  await assert.rejects(docs.search(["excel"]), /down/);
  assert.equal((await docs.search(["excel"])).length, 2);
});

test("read returns allowed pages and refuses everything else", async () => {
  const client = fakeClient();
  const docs = createDocService({ client, source: SOURCE });
  assert.equal(await docs.read("documentation/user-docs/how-to/export-to-excel.md"), "# Export to Excel");
  await assert.rejects(docs.read("documentation/code-docs/App.md"), /Not an allowed doc path/);
  await assert.rejects(docs.read("src/index.ts"), /Not an allowed doc path/);
});
