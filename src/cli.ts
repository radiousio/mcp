import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { createRadiousMcpServer } from './index.js';

async function main() {
  const apiKey = process.env.RADIOUS_API_KEY;
  const devAccount = process.env.RADIOUS_DEV_ACCOUNT;
  const region = process.env.RADIOUS_REGION || undefined;
  const baseUrl =
    process.env.RADIOUS_API_URL ??
    (devAccount && !apiKey ? 'http://localhost:4000' : 'https://api.radious.io');

  if (!apiKey && !devAccount) {
    console.error(
      '[radious-mcp] Missing RADIOUS_API_KEY (or RADIOUS_DEV_ACCOUNT in local dev mode). Set it in your MCP server config.',
    );
    process.exit(1);
  }

  const server = createRadiousMcpServer({ apiKey, devAccount, baseUrl, region });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('[radious-mcp] Fatal error:', err);
  process.exit(1);
});
