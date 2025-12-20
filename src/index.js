#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const SERVER_NAME = "ynab-mcp";
const SERVER_VERSION = "0.1.0";
const API_BASE_URL = process.env.YNAB_API_BASE_URL || "https://api.ynab.com/v1";
const TOKEN = process.env.YNAB_ACCESS_TOKEN || process.env.YNAB_TOKEN;
const DEFAULT_BUDGET_ID = process.env.YNAB_DEFAULT_BUDGET_ID || "last-used";
const REQUEST_TIMEOUT_MS = parseTimeout(
  process.env.YNAB_REQUEST_TIMEOUT_MS,
  30_000,
);

if (!TOKEN) {
  console.error(
    "Missing YNAB access token. Set YNAB_ACCESS_TOKEN (or YNAB_TOKEN) in the environment.",
  );
  process.exit(1);
}

const server = new Server(
  {
    name: SERVER_NAME,
    version: SERVER_VERSION,
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "ynab_get_user",
        description: "Get the current authenticated user.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {},
        },
      },
      {
        name: "ynab_list_budgets",
        description:
          "List budgets. Optionally include accounts in each budget summary.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            include_accounts: {
              type: "boolean",
              description: "Whether to include accounts in each budget summary.",
            },
          },
        },
      },
      {
        name: "ynab_get_budget",
        description:
          "Get a full budget export. If omitted, budget_id defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
            last_knowledge_of_server: {
              type: "integer",
              description: "Return only entities changed since this server knowledge.",
            },
          },
        },
      },
      {
        name: "ynab_list_accounts",
        description:
          "List accounts for a budget. Defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
          },
        },
      },
      {
        name: "ynab_list_categories",
        description:
          "List categories for a budget. Defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
          },
        },
      },
      {
        name: "ynab_list_payees",
        description:
          "List payees for a budget. Defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
          },
        },
      },
      {
        name: "ynab_list_transactions",
        description:
          "List transactions for a budget. Defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
            since_date: {
              type: "string",
              description: "Only transactions on or after this date (YYYY-MM-DD).",
            },
            type: {
              type: "string",
              enum: ["uncategorized", "unapproved"],
              description: "Filter by transaction type.",
            },
            last_knowledge_of_server: {
              type: "integer",
              description: "Return only entities changed since this server knowledge.",
            },
          },
        },
      },
      {
        name: "ynab_list_budget_months",
        description:
          "List budget months (month summaries) for a budget. Defaults to last-used or YNAB_DEFAULT_BUDGET_ID.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
            last_knowledge_of_server: {
              type: "integer",
              description: "Return only entities changed since this server knowledge.",
            },
          },
        },
      },
      {
        name: "ynab_get_budget_month",
        description:
          "Get a single budget month (includes categories for that month).",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
            month: {
              type: "string",
              description:
                "Budget month in YYYY-MM-01 format, or \"current\" for the current month.",
            },
          },
          required: ["month"],
        },
      },
      {
        name: "ynab_create_transaction",
        description:
          "Create a single transaction. Amount can be provided as amount (currency units) or amount_milliunits.",
        inputSchema: {
          type: "object",
          additionalProperties: false,
          properties: {
            budget_id: {
              type: "string",
              description: 'Budget id, or "last-used" / "default".',
            },
            account_id: {
              type: "string",
              description: "Account id for the transaction.",
            },
            date: {
              type: "string",
              description: "Transaction date (YYYY-MM-DD).",
            },
            amount: {
              type: "number",
              description:
                "Amount in currency units (e.g. -12.34). Will be converted to milliunits.",
            },
            amount_milliunits: {
              type: "integer",
              description: "Amount in milliunits (overrides amount if provided).",
            },
            payee_id: {
              type: "string",
              description: "Payee id.",
            },
            payee_name: {
              type: "string",
              description: "Payee name (used if payee_id is not provided).",
            },
            category_id: {
              type: "string",
              description: "Category id.",
            },
            memo: {
              type: "string",
              description: "Memo for the transaction.",
            },
            cleared: {
              type: "string",
              enum: ["cleared", "uncleared", "reconciled"],
              description: "Cleared status.",
            },
            approved: {
              type: "boolean",
              description: "Whether the transaction is approved.",
            },
            flag_color: {
              type: ["string", "null"],
              enum: ["red", "orange", "yellow", "green", "blue", "purple", "", null],
              description: "Transaction flag color.",
            },
            import_id: {
              type: "string",
              description: "Optional import id to avoid duplicates.",
            },
          },
          required: ["account_id", "date"],
          anyOf: [{ required: ["amount"] }, { required: ["amount_milliunits"] }],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const name = request.params.name;
  const args = normalizeArgs(request.params.arguments);

  try {
    switch (name) {
      case "ynab_get_user":
        return asTextResult(await ynabRequest({ method: "GET", path: "/user" }));
      case "ynab_list_budgets":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: "/budgets",
            query: {
              include_accounts: optionalBoolean(args, "include_accounts"),
            },
          }),
        );
      case "ynab_get_budget":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}`,
            query: {
              last_knowledge_of_server: optionalInteger(
                args,
                "last_knowledge_of_server",
              ),
            },
          }),
        );
      case "ynab_list_accounts":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/accounts`,
          }),
        );
      case "ynab_list_categories":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/categories`,
          }),
        );
      case "ynab_list_payees":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/payees`,
          }),
        );
      case "ynab_list_transactions":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/transactions`,
            query: {
              since_date: optionalDate(args, "since_date"),
              type: optionalEnum(args, "type", ["uncategorized", "unapproved"]),
              last_knowledge_of_server: optionalInteger(
                args,
                "last_knowledge_of_server",
              ),
            },
          }),
        );
      case "ynab_list_budget_months":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/months`,
            query: {
              last_knowledge_of_server: optionalInteger(
                args,
                "last_knowledge_of_server",
              ),
            },
          }),
        );
      case "ynab_get_budget_month":
        return asTextResult(
          await ynabRequest({
            method: "GET",
            path: `/budgets/${encodePathSegment(budgetId(args))}/months/${encodePathSegment(
              requiredMonth(args, "month"),
            )}`,
          }),
        );
      case "ynab_create_transaction":
        return asTextResult(
          await ynabRequest({
            method: "POST",
            path: `/budgets/${encodePathSegment(budgetId(args))}/transactions`,
            body: {
              transaction: buildTransaction(args),
            },
          }),
        );
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return asErrorResult(error);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);

function normalizeArgs(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value;
}

function budgetId(args) {
  const id = optionalString(args, "budget_id") || DEFAULT_BUDGET_ID;
  if (!id || typeof id !== "string") {
    throw new Error("budget_id is required when no default is set.");
  }
  return id;
}

function buildTransaction(args) {
  const accountId = requiredString(args, "account_id");
  const date = requiredDate(args, "date");
  const amount = resolveAmount(args);

  const transaction = {
    account_id: accountId,
    date,
    amount,
  };

  const payeeId = optionalString(args, "payee_id");
  if (payeeId) {
    transaction.payee_id = payeeId;
  }

  const payeeName = optionalString(args, "payee_name");
  if (payeeName) {
    transaction.payee_name = payeeName;
  }

  const categoryId = optionalString(args, "category_id");
  if (categoryId) {
    transaction.category_id = categoryId;
  }

  const memo = optionalString(args, "memo");
  if (memo) {
    transaction.memo = memo;
  }

  const cleared = optionalEnum(args, "cleared", [
    "cleared",
    "uncleared",
    "reconciled",
  ]);
  if (cleared) {
    transaction.cleared = cleared;
  }

  const approved = optionalBoolean(args, "approved");
  if (approved !== undefined) {
    transaction.approved = approved;
  }

  const flagColor = optionalFlagColor(args, "flag_color");
  if (flagColor !== undefined) {
    transaction.flag_color = flagColor;
  }

  const importId = optionalString(args, "import_id");
  if (importId) {
    transaction.import_id = importId;
  }

  return transaction;
}

async function ynabRequest({ method, path, query, body }) {
  const url = buildUrl(path, query);
  const headers = {
    Accept: "application/json",
    Authorization: `Bearer ${TOKEN}`,
  };

  const options = {
    method,
    headers,
  };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    const payloadText = await response.text();
    const payload = payloadText ? safeJsonParse(payloadText) : null;

    if (!response.ok) {
      throw new Error(formatYnabError(response.status, payload));
    }

    return payload;
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw new Error(`YNAB request timed out after ${REQUEST_TIMEOUT_MS}ms.`);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function buildUrl(path, query) {
  const base = API_BASE_URL.endsWith("/") ? API_BASE_URL : `${API_BASE_URL}/`;
  const url = new URL(path.replace(/^\//, ""), base);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) {
        continue;
      }
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

function encodePathSegment(value) {
  const sanitized = requiredString({ value }, "value");
  if (sanitized.includes("/")) {
    throw new Error("Path segments must not include '/'.");
  }
  return encodeURIComponent(sanitized);
}

function resolveAmount(args) {
  const milliunits = optionalInteger(args, "amount_milliunits");
  if (milliunits !== undefined) {
    return milliunits;
  }

  const amount = requiredNumber(args, "amount");
  const computed = Math.round(amount * 1000);
  if (!Number.isSafeInteger(computed)) {
    throw new Error("Amount is out of range after conversion to milliunits.");
  }
  return computed;
}

function requiredString(obj, key) {
  const value = obj[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Expected ${key} to be a non-empty string.`);
  }
  return value.trim();
}

function optionalString(obj, key) {
  const value = obj[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new Error(`Expected ${key} to be a string.`);
  }
  if (value.trim() === "") {
    return undefined;
  }
  return value.trim();
}

function requiredNumber(obj, key) {
  const value = obj[key];
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`Expected ${key} to be a number.`);
  }
  return value;
}

function optionalInteger(obj, key) {
  const value = obj[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new Error(`Expected ${key} to be an integer.`);
  }
  return value;
}

function optionalBoolean(obj, key) {
  const value = obj[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "boolean") {
    throw new Error(`Expected ${key} to be a boolean.`);
  }
  return value;
}

function optionalEnum(obj, key, allowed) {
  const value = obj[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string" || !allowed.includes(value)) {
    throw new Error(
      `Expected ${key} to be one of: ${allowed.map((item) => `"${item}"`).join(", ")}.`,
    );
  }
  return value;
}

function optionalFlagColor(obj, key) {
  const value = obj[key];
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  if (typeof value !== "string") {
    throw new Error(`Expected ${key} to be a string or null.`);
  }
  const allowed = ["red", "orange", "yellow", "green", "blue", "purple", ""];
  if (!allowed.includes(value)) {
    throw new Error(
      `Expected ${key} to be one of: ${allowed.map((item) => `"${item}"`).join(", ")}, or null.`,
    );
  }
  return value;
}

function requiredDate(obj, key) {
  const value = requiredString(obj, key);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Expected ${key} to be a date in YYYY-MM-DD format.`);
  }
  return value;
}

function optionalDate(obj, key) {
  const value = optionalString(obj, key);
  if (!value) {
    return undefined;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(`Expected ${key} to be a date in YYYY-MM-DD format.`);
  }
  return value;
}

function requiredMonth(obj, key) {
  const value = requiredString(obj, key);
  if (value === "current") {
    return value;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error(
      `Expected ${key} to be a date in YYYY-MM-DD format or \"current\".`,
    );
  }
  return value;
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function formatYnabError(status, payload) {
  const detail = payload?.error?.detail || payload?.error?.name;
  if (detail) {
    return `YNAB API error (${status}): ${detail}`;
  }
  return `YNAB API error (${status}).`;
}

function parseTimeout(value, fallback) {
  if (!value) {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.floor(parsed);
}

function asTextResult(payload) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function asErrorResult(error) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: message,
      },
    ],
  };
}
