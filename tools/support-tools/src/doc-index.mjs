const AREAS = {
  "user-docs": {
    prefix: "documentation/user-docs/",
    exclude: [
      "documentation/user-docs/wiki-mirror/",
      "documentation/user-docs/mockups/",
      "documentation/user-docs/assets/",
    ],
  },
  "bugs-history": {
    prefix: "documentation/bugs-history/",
    exclude: ["documentation/bugs-history/_tools/"],
  },
};

export function areaOf(path) {
  if (!path.endsWith(".md")) return null;
  for (const [area, rule] of Object.entries(AREAS)) {
    if (path.startsWith(rule.prefix) && !rule.exclude.some((x) => path.startsWith(x))) return area;
  }
  return null;
}

export function isAllowedDocPath(path) {
  return !path.split("/").some((s) => s === "" || s === "." || s === "..") && areaOf(path) !== null;
}

const SECTION_LINE = /^- \[\[(user-docs\/[^\]|]+)(?:\|[^\]]*)?\]\]\s+—\s+(.+)$/;

export function parseSectionIndex(markdown) {
  const map = new Map();
  for (const line of markdown.split(/\r?\n/)) {
    const m = line.match(SECTION_LINE);
    if (m) map.set(`documentation/${m[1]}.md`, m[2].trim());
  }
  return map;
}

const BUG_ROW = /^\|\s*\[#(\d+)\]\(([^)]+)\)\s*\|(.*)\|\s*$/;

export function parseBugIndex(markdown) {
  const map = new Map();
  for (const line of markdown.split(/\r?\n/)) {
    const m = line.match(BUG_ROW);
    if (!m) continue;
    const cells = m[3].split("|").map((c) => c.trim());
    if (cells.length < 5) continue;
    const [created, stage, features, resolution, ...symptom] = cells;
    map.set(`documentation/bugs-history/${m[2]}`, {
      id: Number(m[1]),
      created,
      stage,
      features,
      resolution,
      symptom: symptom.join(" | "),
    });
  }
  return map;
}

function baseName(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}

export function buildEntries(paths, summaries, bugs) {
  return paths
    .filter((p) => areaOf(p) && !baseName(p).startsWith("_"))
    .map((path) => {
      const area = areaOf(path);
      const bug = bugs.get(path);
      if (bug) {
        return {
          area,
          path,
          summary: `#${bug.id} ${bug.symptom}`,
          features: bug.features,
          date: bug.created,
          status: bug.resolution,
        };
      }
      return { area, path, summary: summaries.get(path) ?? "", features: "", date: null, status: null };
    });
}

function normalize(text) {
  return text.toLowerCase().replace(/[-_/]+/g, " ");
}

const MIN_WORD = 3;
const AREA_ORDER = { "user-docs": 0, "bugs-history": 1 };

function stem(word) {
  if (/[^s]s$/.test(word) && word.length - 1 >= MIN_WORD) return word.slice(0, -1);
  const s = word.replace(/(?:ing|ed|es|s|e)$/, "");
  return s.length >= 4 ? s : word;
}

const SKIP_WORDS = new Set(["the", "and", "for", "with", "not", "does", "how", "can", "what", "when", "why", "our", "you", "your", "this", "that", "from", "are", "was", "has", "have", "into", "all"]);

function keywordWords(keyword) {
  return normalize(keyword)
    .split(/\s+/)
    .filter((w) => w.length >= MIN_WORD && !SKIP_WORDS.has(w))
    .map(stem);
}

export function searchEntries(entries, keywords, { area, limit = 10 } = {}) {
  const queries = keywords.map(keywordWords).filter((words) => words.length);
  const hits = [];
  for (const entry of entries) {
    if (area && entry.area !== area) continue;
    const name = normalize(baseName(entry.path).replace(/\.md$/, ""));
    const features = normalize(entry.features);
    const summary = normalize(entry.summary);
    const all = `${name} ${features} ${summary}`;
    let score = 0;
    for (const words of queries) {
      if (!words.every((w) => all.includes(w))) continue;
      for (const w of words) {
        if (name.includes(w)) score += 3;
        if (features.includes(w)) score += 2;
        if (summary.includes(w)) score += 1;
      }
    }
    if (score > 0) hits.push({ ...entry, score });
  }
  hits.sort(
    (a, b) =>
      b.score - a.score ||
      AREA_ORDER[a.area] - AREA_ORDER[b.area] ||
      (b.date ?? "").localeCompare(a.date ?? ""),
  );
  return hits.slice(0, limit);
}
