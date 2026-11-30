import { test } from "node:test";
import assert from "node:assert/strict";
import { createGitHubClient, encodePath, tokenProviderFor } from "../src/github.mjs";

const SOURCE = { owner: "o", repo: "r", branch: "develop" };

function fakeFetch(responses) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, headers: init.headers });
    const r = responses.shift();
    return {
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.body,
      text: async () => r.body,
    };
  };
  return { impl, calls };
}

test("encodePath encodes each segment but keeps slashes", () => {
  assert.equal(encodePath("a b/c#d.md"), "a%20b/c%23d.md");
});

test("listFiles returns blob paths of the branch tree", async () => {
  const f = fakeFetch([{ status: 200, body: { truncated: false, tree: [
    { path: "documentation", type: "tree" },
    { path: "documentation/a.md", type: "blob" },
  ] } }]);
  const gh = createGitHubClient({ getToken: async () => "t0k", fetchImpl: f.impl });
  assert.deepEqual(await gh.listFiles(SOURCE), ["documentation/a.md"]);
  assert.equal(f.calls[0].url, "https://api.github.com/repos/o/r/git/trees/develop?recursive=1");
  assert.equal(f.calls[0].headers.Authorization, "Bearer t0k");
});

test("listFiles refuses a truncated tree", async () => {
  const f = fakeFetch([{ status: 200, body: { truncated: true, tree: [] } }]);
  const gh = createGitHubClient({ getToken: async () => "t", fetchImpl: f.impl });
  await assert.rejects(gh.listFiles(SOURCE), /truncated/);
});

test("readFile asks for raw content of the branch", async () => {
  const f = fakeFetch([{ status: 200, body: "# FAQ" }]);
  const gh = createGitHubClient({ getToken: async () => "t", fetchImpl: f.impl });
  const text = await gh.readFile(SOURCE, "documentation/user-docs/how-to/frequently-asked-questions-(FAQ).md");
  assert.equal(text, "# FAQ");
  assert.equal(
    f.calls[0].url,
    "https://api.github.com/repos/o/r/contents/documentation/user-docs/how-to/frequently-asked-questions-(FAQ).md?ref=develop",
  );
  assert.equal(f.calls[0].headers.Accept, "application/vnd.github.raw+json");
});

test("errors name the status and the path, never the token", async () => {
  const f = fakeFetch([{ status: 404, body: "" }]);
  const gh = createGitHubClient({ getToken: async () => "secret-token", fetchImpl: f.impl });
  await assert.rejects(gh.readFile(SOURCE, "documentation/x.md"), (err) => {
    assert.match(err.message, /GitHub 404 for \/repos\/o\/r\/contents\/documentation\/x\.md/);
    assert.doesNotMatch(err.message, /secret-token/);
    return true;
  });
});

test("tokenProviderFor returns the static token when one is configured", async () => {
  const getToken = tokenProviderFor({ token: "ghs_abc" });
  assert.equal(await getToken(), "ghs_abc");
});
