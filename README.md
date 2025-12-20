# YNAB MCP Server (MVP)

Unofficial and not supported by YNAB. This is a personal passion project.

A minimal MCP server for the YNAB API focused on secure defaults and easy setup.

## Quick start

1. Create a YNAB Personal Access Token (PAT).
2. Install dependencies:

```bash
npm install
```

3. Run the server (stdio transport):

```bash
YNAB_ACCESS_TOKEN="your_pat" node src/index.js
```

### MCP client config example

```json
{
  "mcpServers": {
    "ynab": {
      "command": "node",
      "args": ["/absolute/path/to/ynab-mcp/src/index.js"],
      "env": {
        "YNAB_ACCESS_TOKEN": "your_pat",
        "YNAB_DEFAULT_BUDGET_ID": "last-used"
      }
    }
  }
}
```

## Tools (MVP)

- `ynab_get_user`
- `ynab_list_budgets` (optional `include_accounts`)
- `ynab_get_budget` (optional `budget_id`, `last_knowledge_of_server`)
- `ynab_list_accounts` (optional `budget_id`)
- `ynab_list_categories` (optional `budget_id`)
- `ynab_list_payees` (optional `budget_id`)
- `ynab_list_transactions` (optional `budget_id`, `since_date`, `type`, `last_knowledge_of_server`)
- `ynab_list_budget_months` (optional `budget_id`, `last_knowledge_of_server`)
- `ynab_get_budget_month` (requires `month`, optional `budget_id`)
- `ynab_create_transaction` (requires `account_id`, `date`, and either `amount` or `amount_milliunits`)

## Environment variables

- `YNAB_ACCESS_TOKEN` (required) - YNAB personal access token.
- `YNAB_TOKEN` (fallback) - Alternate token env var.
- `YNAB_DEFAULT_BUDGET_ID` (optional) - Default budget id (e.g. `last-used` or `default`).
- `YNAB_API_BASE_URL` (optional) - Override API base URL (useful for testing).
- `YNAB_REQUEST_TIMEOUT_MS` (optional) - Request timeout in milliseconds (default 30000).

## Security notes (MCP + YNAB best practices)

This MVP follows guidance from MCP architecture, transport, tools, and resources docs:

- Uses **stdio** for local-only communication by default to avoid network exposure.
- Requires explicit **bearer token** via env var; no tokens are written to disk.
- Validates tool inputs and enforces enums, formats, and sizes before calling YNAB.
- Uses request **timeouts** to avoid hanging or DoS-style stalls.
- Returns sanitized errors and avoids leaking internal details.

If you ever expose this server remotely, add TLS, authentication/authorization, and rate limiting at the transport layer.

## YNAB API notes

- YNAB expects `Authorization: Bearer <token>` over HTTPS.
- Transaction amounts use **milliunits**; this server accepts `amount` (currency units) or `amount_milliunits`.

## Next steps

- Add additional endpoints (scheduled transactions, months, payee locations).
- Add optional pagination helpers for large lists.
- Add OAuth-based auth flow for non-PAT use cases.
