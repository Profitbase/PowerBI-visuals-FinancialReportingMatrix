import { buildEntries, isAllowedDocPath, parseBugIndex, parseSectionIndex, searchEntries } from "./doc-index.mjs";

const INDEX_FILES = {
  userDocs: "documentation/user-docs/_index.md",
  howTo: "documentation/user-docs/how-to/_section-index.md",
  bugs: "documentation/bugs-history/_index.md",
};

export function createDocService({ client, source }) {
  let entriesPromise;

  async function loadEntries() {
    const paths = await client.listFiles(source);
    const [userDocs, howTo, bugs] = await Promise.all([
      client.readFile(source, INDEX_FILES.userDocs),
      client.readFile(source, INDEX_FILES.howTo),
      client.readFile(source, INDEX_FILES.bugs),
    ]);
    const summaries = new Map([...parseSectionIndex(userDocs), ...parseSectionIndex(howTo)]);
    return buildEntries(paths, summaries, parseBugIndex(bugs));
  }

  return {
    async search(keywords, options) {
      entriesPromise ??= loadEntries().catch((err) => {
        entriesPromise = undefined;
        throw err;
      });
      return searchEntries(await entriesPromise, keywords, options);
    },
    async read(path) {
      if (!isAllowedDocPath(path)) throw new Error(`Not an allowed doc path: ${path}`);
      return client.readFile(source, path);
    },
  };
}
