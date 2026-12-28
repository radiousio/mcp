<p align="center">
  <a href="https://radious.io">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/radiousio/mcp/main/assets/banner-dark.png" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/radiousio/mcp/main/assets/banner-light.png" />
      <img alt="Radious MCP Server — Give AI agents a live map of the world" src="https://raw.githubusercontent.com/radiousio/mcp/main/assets/banner-light.png" width="100%" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://github.com/radiousio/mcp/actions/workflows/ci.yml"><img src="https://github.com/radiousio/mcp/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-189856?style=flat" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/MCP-24%20Spatial%20Tools-EB5628?style=flat" alt="24 Spatial Tools" />
  <img src="https://img.shields.io/badge/guides-7%20Built--In-2A85C8?style=flat" alt="7 Self-Teaching Guides" />
  <a href="https://radious.io/documentation"><img src="https://img.shields.io/badge/docs-radious.io-0E0E11?style=flat" alt="Documentation" /></a>
</p>

<p align="center">
  <strong>Teach your AI agent where everything in the world is</strong> — and let it design schemas, import city polygons, query nearby assets, manage shared properties, and wire area webhooks while you grab coffee.
</p>

<p align="center">
  <a href="#-connect-in-30-seconds">Connect in 30s</a> ·
  <a href="#-prompts-to-try-right-now">Try These Prompts</a> ·
  <a href="#-all-24-spatial-tools">24 Tools</a> ·
  <a href="#-self-teaching-guides">Built-In Guides</a> ·
  <a href="https://github.com/radiousio/sdk">TypeScript SDK</a>
</p>

---

## ⚡ Connect in 30 Seconds

Pick whichever mode fits your setup — **zero-install remote HTTP** or **local `npx` stdio** (both route automatically to your workspace's home region via your API key):

| Mode | Best For | Endpoint / Command |
| :--- | :--- | :--- |
| ☁️ **Remote Hosted MCP** | Zero local install, instant setup in web & desktop MCP clients | `https://api.radious.io/mcp` (`Authorization: Bearer <RADIOUS_API_KEY>`) |
| 💻 **Local Stdio CLI** | Claude Desktop, Cursor, Windsurf, Antigravity, local CI agents | `npx -y @radious.io/mcp` |

### Copy-Paste Client Configs

<details open>
<summary><strong>Claude Desktop / Cursor / Windsurf / Antigravity (Stdio via <code>npx</code>)</strong></summary>

```json
{
  "mcpServers": {
    "radious": {
      "command": "npx",
      "args": ["-y", "@radious.io/mcp"],
      "env": {
        "RADIOUS_API_KEY": "rad_sk_live_your_key_here"
      }
    }
  }
}
```

</details>

<details>
<summary><strong>Remote Streamable HTTP MCP (Zero Install)</strong></summary>

```json
{
  "mcpServers": {
    "radious": {
      "url": "https://api.radious.io/mcp",
      "headers": {
        "Authorization": "Bearer rad_sk_live_your_key_here"
      }
    }
  }
}
```

</details>

---

## 💬 Prompts to Try Right Now

Once connected, paste one of these straight into Claude, Cursor, or Windsurf and watch the agent go to work:

> *"Create a `stays` collection with bedrooms and petFriendly, seed 5 canal lofts in Amsterdam, and generate a Next.js component using a read-only publishable key."*

> *"Search for the real city boundary of Amsterdam, save it as an operating area, and create a webhook that fires whenever a driver leaves the city."*

> *"Find every active warehouse within 10 km of `loc_hub_01` that has cold storage and at least 4 loading docks, sorted closest first."*

---

## 🧠 How It Works

```mermaid
flowchart LR
  Agent["AI Agent<br/>Claude · Cursor · Windsurf · Antigravity"] <-->|MCP Stdio or HTTP| MCP["@radious.io/mcp<br/>24 Tools + 7 Integration Guides"]
  MCP <-->|@radious.io/sdk| API["Radious Global Edge API"]
  API --> DB["PostGIS Spatial Shards<br/>Nearby · Polygons · Operating Areas"]
```

---

## 🧰 All 24 Spatial Tools

### 1. Schemas, Shared Properties & Integration Playbooks
| Tool | What your agent can do |
| :--- | :--- |
| `get_integration_guide` | Read exact SDK, `.env`, Zod, Next.js, media, and realtime architecture guides before writing code |
| `list_asset_types` | Inspect existing collections, global reserved properties, and custom fields |
| `define_asset_type` | Create a new strongly typed geospatial collection with public and secret fields |
| `update_asset_type` | Evolve schema fields, TTL defaults, operating areas, and outside-area policies |
| `list_properties` | List reusable workspace shared properties alongside the built-in global properties catalog |
| `create_property` | Create a reusable typed property definition shared across multiple collections |

### 2. Locations & Nearby Search
| Tool | What your agent can do |
| :--- | :--- |
| `upsert_location` | Create or update a geo-indexed asset with coordinates, address, media, and custom fields |
| `update_location` | Patch properties or status on an existing location |
| `move_location` | Stream a live coordinate move (with automatic bearing/speed telemetry & area checks) |
| `find_nearby` | Search within a radius around coordinates or another location ID with filters & sorting |
| `get_location` | Fetch a single location by ID directly (or by `assetType` + externalId/slug) |
| `delete_location` | Remove an indexed location |

### 3. Operating Areas & Real City Boundaries
| Tool | What your agent can do |
| :--- | :--- |
| `search_boundary` | Look up real city, district, or country Polygon / MultiPolygon boundaries |
| `list_areas` | List all saved operating areas and geofence boundaries |
| `create_area` | Save a circle, polygon, or multi-polygon operating area |
| `update_area` | Update name, geometry, active status, or attached entries on an existing area |
| `delete_area` | Remove a saved operating area by ID or slug |
| `find_in_area` | Query assets inside a saved `areaId`, ad-hoc polygon, or bounding box |
| `get_locations_in_area` | Fetch all matching locations inside a saved operating area by Area ID |
| `match_point_areas` | Check which active operating areas contain a specific latitude/longitude point |

### 4. Area Webhooks & Quota
| Tool | What your agent can do |
| :--- | :--- |
| `list_webhooks` | Inspect configured webhook endpoints and subscribed events |
| `create_webhook` | Register an HMAC-SHA256 webhook for `area.entered`, `area.exited`, or entry events |
| `delete_webhook` | Remove a webhook endpoint |
| `get_usage_quota` | Check live location counts, monthly API call quota, and active WebSockets |

---

## 📚 Self-Teaching Guides (`radious://guides/*`)

Most MCP servers only expose raw API calls — leaving your AI agent guessing how to wire up your codebase. `@radious.io/mcp` ships with **7 built-in MCP resources** plus a `setup_radious_integration` prompt so your coding agent automatically follows Radious best practices:

- `radious://guides/quickstart` — Packages, `.env` setup, and choosing your credential model
- `radious://guides/nextjs-frontend` — Zero-database Next.js reads with `rad_pk_...` publishable keys
- `radious://guides/backend-pattern` — Card-plus-detail hydration & owner-locked `rad_tok_...` client tokens
- `radious://guides/zod-schemas` — Zod v4 schema sync, global reserved properties, and secret-field stripping
- `radious://guides/areas-and-webhooks` — Real city polygons, `outsideAreaPolicy`, and HMAC verification
- `radious://guides/realtime` — Bidirectional WebSocket `watchNearby`, `watchArea`, and `.move()` streaming
- `radious://guides/media` — Responsive WebP/AVIF resizing and video presets

---

## 🛠️ Programmatic Usage (Embed in Your Own Agent)

You can also embed the MCP server directly inside any Node.js agent or custom transport:

```ts
import { createRadiousMcpServer } from '@radious.io/mcp';

const server = createRadiousMcpServer({
  apiKey: process.env.RADIOUS_API_KEY!,
});
```

---

## 🔐 Security & License

- **Security:** Never hard-code `RADIOUS_API_KEY` into git-tracked MCP configs — pass it via environment variables or secret managers. Report vulnerabilities to **security@radious.io** (see [SECURITY.md](./SECURITY.md)).
- **Companion SDK:** [`@radious.io/sdk`](https://github.com/radiousio/sdk)
- **Docs & Support:** [radious.io/documentation](https://radious.io/documentation) · [radious.io/support](https://radious.io/support)
- **License:** [MIT](./LICENSE) © 2026 Radious
