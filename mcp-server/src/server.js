#!/usr/bin/env node
/**
 * FinReviewLens MCP server — stdio transport.
 *
 * For HTTP transport (ChatGPT custom connectors, remote Claude, etc.) see
 * ./http-server.js which mounts the same tools over streamable HTTP.
 */

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { buildServer } from "./build-server.js";

const server = buildServer();
const transport = new StdioServerTransport();
await server.connect(transport);
console.error("[finreviewlens-mcp] connected over stdio");
