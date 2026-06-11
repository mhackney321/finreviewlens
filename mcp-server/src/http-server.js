#!/usr/bin/env node
/**
 * FinReviewLens MCP server — Streamable HTTP transport.
 *
 * Endpoints:
 *   POST /mcp        - JSON-RPC requests (initialize, tools/list, tools/call, ...)
 *   GET  /mcp        - SSE channel for server-initiated notifications (optional)
 *   DELETE /mcp      - Tear-down (no-op in stateless mode)
 *   GET  /health     - Liveness probe
 *
 * Optional bearer-token gate via `MCP_TOKEN` env var: when set, every /mcp
 * request must include `Authorization: Bearer <token>`.
 *
 * Stateless mode: each request creates a fresh server + transport. This is the
 * simplest pattern for serverless / tunneled deployments and is what ChatGPT
 * custom connectors and most remote MCP clients expect.
 */

import http from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { buildServer } from "./build-server.js";

const PORT = Number(process.env.MCP_HTTP_PORT || 4100);
const HOST = process.env.MCP_HTTP_HOST || "0.0.0.0";
const TOKEN = process.env.MCP_TOKEN || null;

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, mcp-session-id, mcp-protocol-version"
  );
  res.setHeader("Access-Control-Expose-Headers", "mcp-session-id, mcp-protocol-version");
}

function authorized(req) {
  if (!TOKEN) return true;
  const header = req.headers["authorization"] || "";
  return header === `Bearer ${TOKEN}`;
}

async function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve(undefined);
      try { resolve(JSON.parse(raw)); }
      catch (e) { reject(new Error("Invalid JSON body")); }
    });
    req.on("error", reject);
  });
}

const httpServer = http.createServer(async (req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  // Liveness probe
  if (req.method === "GET" && (req.url === "/health" || req.url === "/")) {
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({
      status: "ok",
      service: "finreviewlens-mcp",
      transport: "streamable-http",
      auth: TOKEN ? "bearer" : "none",
      endpoint: "/mcp",
    }));
  }

  if (!req.url?.startsWith("/mcp")) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ error: "Not found. POST or GET /mcp." }));
  }

  if (!authorized(req)) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("WWW-Authenticate", 'Bearer realm="finreviewlens-mcp"');
    return res.end(JSON.stringify({ error: "Missing or invalid bearer token." }));
  }

  // Per-request server + transport (stateless)
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  res.on("close", () => {
    transport.close().catch(() => {});
    server.close().catch(() => {});
  });

  try {
    await server.connect(transport);
    let body;
    if (req.method === "POST") {
      body = await readBody(req);
    }
    await transport.handleRequest(req, res, body);
  } catch (err) {
    console.error("[finreviewlens-mcp] request error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      }));
    }
  }
});

httpServer.listen(PORT, HOST, () => {
  console.log(`[finreviewlens-mcp] streamable HTTP listening on http://${HOST}:${PORT}/mcp`);
  if (TOKEN) console.log(`[finreviewlens-mcp] bearer token required`);
});
