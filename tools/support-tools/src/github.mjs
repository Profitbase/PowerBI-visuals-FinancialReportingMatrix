import { createAppAuth } from "@octokit/auth-app";

const API = "https://api.github.com";

export function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function createGitHubClient({ getToken, fetchImpl = fetch, timeoutMs = 15000 }) {
  async function request(url, accept) {
    const token = await getToken();
    const res = await fetchImpl(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: accept,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "support-tools",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`GitHub ${res.status} for ${url.slice(API.length)}`);
    return res;
  }

  return {
    async listFiles({ owner, repo, branch }) {
      const url = `${API}/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
      const body = await (await request(url, "application/vnd.github+json")).json();
      if (body.truncated) throw new Error("GitHub tree listing was truncated");
      return body.tree.filter((e) => e.type === "blob").map((e) => e.path);
    },
    async readFile({ owner, repo, branch }, path) {
      const url = `${API}/repos/${owner}/${repo}/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`;
      return (await request(url, "application/vnd.github.raw+json")).text();
    },
  };
}

// Short-lived installation token; @octokit/auth-app caches it and renews it before it expires.
export function appTokenProvider({ appId, privateKey, installationId }) {
  const auth = createAppAuth({ appId, privateKey, installationId });
  return async () => (await auth({ type: "installation" })).token;
}

export function tokenProviderFor(config) {
  return config.token ? async () => config.token : appTokenProvider(config);
}
