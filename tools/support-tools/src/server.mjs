#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadConfig } from "./config.mjs";
import { createGitHubClient, tokenProviderFor } from "./github.mjs";
import { createDocService } from "./doc-service.mjs";

const config = loadConfig();
const client = createGitHubClient({ getToken: tokenProviderFor(config) });
const docs = createDocService({ client, source: config.source });

const server = new McpServer({ name: "support-tools", version: "0.1.0" });

const asText = (value) => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

server.registerTool(
  "search_docs",
  {
    description:
      "Search the FRM product wiki (private Src repo, branch develop). area 'user-docs' = how-to guides and handbook; " +
      "'bugs-history' = past GitHub issues with created date, resolution (fixed/workaround/by-design/unresolved) and symptom. " +
      "Each keyword is a short English phrase; all its words must match (words under 3 letters and common words are ignored). " +
      "Separate keywords are alternatives — pass several (e.g. ['license', 'watermark']). Returns paths to open with read_doc.",
    inputSchema: {
      keywords: z.array(z.string().min(1)).min(1).max(20),
      area: z.enum(["user-docs", "bugs-history"]).optional(),
      limit: z.number().int().min(1).max(25).optional(),
    },
  },
  async ({ keywords, area, limit }) => asText(await docs.search(keywords, { area, limit })),
);

server.registerTool(
  "read_doc",
  {
    description: "Read one page returned by search_docs. Only documentation/user-docs/ and documentation/bugs-history/ pages are allowed.",
    inputSchema: { path: z.string().min(1) },
  },
  async ({ path }) => asText(await docs.read(path)),
);

await server.connect(new StdioServerTransport());
