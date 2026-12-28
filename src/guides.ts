export type McpGuideTopic =
  | 'quickstart'
  | 'nextjs-frontend'
  | 'backend-pattern'
  | 'zod-schemas'
  | 'areas-and-webhooks'
  | 'realtime'
  | 'media';

export const RADIOUS_MCP_INSTRUCTIONS = `You are connected to Radious (radious.io), a managed location asset management, geospatial search, media delivery, realtime WebSocket, and geofence webhook platform.

When integrating Radious into a customer's codebase:
1. Call \`get_integration_guide\` (or read \`radious://guides/quickstart\`) FIRST to see exact package installation, .env variables, and SDK patterns.
2. Packages to install: \`npm install @radious.io/sdk zod\` (TypeScript SDK + Zod validation). Optional CLI MCP server: \`@radious.io/mcp\`.
3. Choose the right credential model:
   - **Backend Secret Key (\`rad_sk_live_...\`, server-side \`.env\` as \`RADIOUS_API_KEY\`):** Use in backend services and AI agents. Default \`read\`/\`write\`/\`move\` scopes manage entries and read both \`public\` and \`secret\` fields. Grant the \`admin\` scope only to provisioning/CI keys that define asset types, shared properties, operating areas, or webhooks.
   - **Publishable Frontend Key (\`rad_pk_live_...\`, \`.env.local\` as \`NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY\`):** Strictly read-only, strips all \`visibility: "secret"\` fields server-side, cannot access webhooks, media management, or shared properties, and supports Allowed Origins, Allowed Assets, and Allowed Area Boundaries.
   - **Scoped Client Token (\`rad_tok_...\`, minted server-side via \`POST /v1/tokens\`):** Short-lived browser/mobile credential locked to a specific \`entryId\` (driver GPS tracking) or \`ownerId\` + \`ownerType\` + optional \`maxEntriesPerOwner\` (end-user self-service listings/profiles).
4. Always call \`list_asset_types\` before querying or storing locations to inspect toggled global reserved properties and custom schema fields.`;

export const RADIOUS_MCP_GUIDES: Record<McpGuideTopic, { title: string; uri: string; content: string }> = {
  quickstart: {
    title: 'Radious Quickstart & Package Setup',
    uri: 'radious://guides/quickstart',
    content: `# Radious Quickstart (Packages, .env & SDK)

## 1. Install Packages
\`\`\`bash
npm install @radious.io/sdk zod
\`\`\`
- \`@radious.io/sdk\`: Official TypeScript SDK for REST, geospatial nearby & area queries, managed media uploads/transforms, webhooks, and bidirectional WebSockets.
- \`zod\`: Define and sync asset validation schemas directly from code (\`radious.assets.syncFromZod\`).

## 2. Configure Environment Variables (\`.env\`)
- **Backend / Server / AI Agents** (never expose to browser):
  \`\`\`env
  RADIOUS_API_KEY=rad_sk_live_...
  RADIOUS_API_URL=https://api.radious.io
  \`\`\`
- **Next.js / Browser Direct Frontend** (read-only, public properties only):
  \`\`\`env
  NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY=rad_pk_live_...
  NEXT_PUBLIC_RADIOUS_API_URL=https://api.radious.io
  \`\`\`

## 3. Choose Your Architecture
- **Pattern A — Public Catalog / Direct Frontend (Stores, Franchises, EV Chargers, Warehouses):** Manage assets in the Radious Dashboard or via MCP, and query directly from the browser with a read-only \`rad_pk_...\` key (locked to Allowed Origins, Allowed Assets, and Allowed Areas).
- **Pattern B — Backend-Mediated / Card-Plus-Detail Hydration (Airbnb, Uber, Tinder, Marketplaces):** Store non-sensitive card and filterable fields in Radious (with \`externalId\` and \`owner: { id, type }\`), run fast nearby/area filtering & sorting (\`sort\`, \`limit\`, \`nin\`), and hydrate private details (bookings, payments, chat, sensitive PII) from your own backend on detail view.
- **Pattern C — End-User Self-Service Writes (Low-Backend Next.js / Mobile Apps):** Never ship a static write API key to browsers. Instead, verify the signed-in user in a tiny route handler and mint an \`ownerId\`-locked \`rad_tok_...\` client token with \`maxEntriesPerOwner\` so each user can only create, move, edit, or delete their own entries.

## 4. Minimal End-to-End Example
\`\`\`ts
import { z } from 'zod';
import { RadiousClient } from '@radious.io/sdk';

const radious = new RadiousClient({
  apiKey: process.env.RADIOUS_API_KEY!,
  baseUrl: process.env.RADIOUS_API_URL,
});

// 1. Define / sync an asset schema (requires \`admin\` scope)
const ListingSchema = z.object({
  bedrooms: z.number().min(1).max(20),
  petFriendly: z.boolean(),
  hostPrivateNotes: z.string().optional(),
});

await radious.assets.syncFromZod({
  slug: 'listings',
  name: 'Vacation Stays',
  globalProperties: {
    title: true,
    description: true,
    status: true,
    owner: true,
    price: true,
    availability: true,
    images: true,
    rating: true,
    contact: { enabled: true, visibility: 'secret' },
  },
  schema: ListingSchema,
  secretFields: ['hostPrivateNotes'],
});

// 2. Store a location linked to your own DB ID (\`externalId\`) and owner (\`owner.id\`)
const listings = radious.collection<z.infer<typeof ListingSchema>>('listings');
const { entry } = await listings.upsert({
  externalId: 'stay_101',
  title: 'Cliffside Villa Canggu',
  category: 'accommodation',
  owner: { id: 'host_42', type: 'user' },
  location: {
    longitude: 115.1301,
    latitude: -8.6594,
    street: 'Jl. Pantai Batu Mejan',
    houseNumber: '14',
    city: 'Badung',
    country: 'ID',
  },
  price: { amount: 220, currency: 'USD', unit: 'night' },
  availability: { available: true, state: 'available' },
  rating: { score: 4.95, count: 84 },
  contact: { phone: '+62-811-555-0192' }, // private — stripped for publishable keys
  data: { bedrooms: 3, petFriendly: true, hostPrivateNotes: 'Gate code 4821' },
});

// 3. Find nearby by coordinates OR by location ID with sort, limit, and exclusion filters (\`nin\`)
const byGeo = await listings.nearby({
  near: { longitude: 115.138, latitude: -8.655 },
  radiusMeters: 5000,
  sort: 'closest', // or 'price_asc', 'rating_desc', ['featured', 'closest']
  limit: 20,
  where: {
    'price.amount': { lte: 300 },
    availability: { eq: true },
    bedrooms: { gte: 2 },
    externalId: { nin: ['stay_seen_1', 'stay_seen_2'] },
  },
});

const byId = await listings.nearby({
  near: { id: entry.id },
  radiusMeters: 3000,
  limit: 10,
});
\`\`\``,
  },

  'nextjs-frontend': {
    title: 'Direct Next.js Frontend Pattern (Zero Database)',
    uri: 'radious://guides/nextjs-frontend',
    content: `# Direct Next.js Frontend Pattern (Read-Only Publishable Key)

Ideal when you manage assets/locations in the Radious Dashboard (warehouses, stores, EV chargers, rental fleets, public listings) and want your Next.js app to fetch directly without running your own spatial database.

## 1. Create a Publishable API Key in Dashboard -> API Keys
- Select **Publishable Frontend Key (\`rad_pk_live_...\`)** — strictly \`read\`-only.
- Lock **Allowed Origins** (e.g. \`https://yourapp.com\`, \`http://localhost:3000\`), **Allowed Assets**, and **Allowed Area Boundaries**.
- Publishable keys cannot write entries, view webhooks, list/delete media, or read private (\`visibility: "secret"\`) properties.

## 2. Add to \`.env.local\`
\`\`\`env
NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY=rad_pk_live_...
NEXT_PUBLIC_RADIOUS_API_URL=https://api.radious.io
\`\`\`

## 3. Query Directly from Next.js Client or Server Components
\`\`\`ts
import { createPublishableClient } from '@radious.io/sdk';

export const radiousPublic = createPublishableClient({
  publishableKey: process.env.NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY!,
  baseUrl: process.env.NEXT_PUBLIC_RADIOUS_API_URL,
});

// Guaranteed read-only; all visibility="secret" (Private) global & custom properties are stripped server-side.
const nearby = await radiousPublic.collection('warehouses').nearby({
  near: { longitude: -122.4194, latitude: 37.7749 },
  radiusMeters: 10000,
  sort: 'closest',
  limit: 12,
  mediaSize: 'medium',
  where: { availability: { eq: true } },
});

// Fetch all locations inside a saved city area by Area ID
const inCity = await radiousPublic.areas.locations('san-francisco', {
  assetType: 'warehouses',
  mediaSize: 'small',
});
\`\`\``,
  },

  'backend-pattern': {
    title: 'Backend-Mediated Pattern, Card Hydration & Owner-Scoped Tokens',
    uri: 'radious://guides/backend-pattern',
    content: `# Backend-Mediated Pattern (Secret API Key & Owner-Scoped Tokens)

Use a **Secret API Key (\`rad_sk_live_...\`)** in your backend API routes to read both \`public\` and \`secret\` fields, join private business logic (bookings, payments, matches, chat), and mint short-lived \`rad_tok_...\` client tokens.

## Recommended Card-Plus-Detail Hydration
1. Store fast card & filterable properties in Radious (\`title\`, \`location\`, \`images\`, \`price\`, \`availability\`, \`owner: { id, type }\`, custom filters) with \`externalId\` matching your own primary key.
2. Run nearby/area search directly against Radious (with \`sort\`, \`limit\`, and \`nin\` exclusion lists for swiped/dismissed items) to render map pins and feed cards in one round-trip.
3. Keep sensitive data, bookings, payments, and custom date pricing in your own backend — fetch them by \`externalId\` when a user opens a detail view.

\`\`\`ts
import { RadiousClient } from '@radious.io/sdk';

const radious = new RadiousClient({
  apiKey: process.env.RADIOUS_API_KEY!, // rad_sk_live_...
  baseUrl: process.env.RADIOUS_API_URL,
});

// Fetch by Location ID directly — returns both public & secret fields
const { location } = await radious.locations.get('ent_abc123');

// Or explicitly preview the public projection:
const { location: publicOnly } = await radious.locations.get('ent_abc123', { view: 'public' });

// Dating / matching discovery: nearby around user's profile, excluding self & already-swiped IDs
const candidates = await radious.collection('profiles').nearby({
  near: { id: 'profile_user_42' },
  radiusMeters: 25_000,
  sort: 'closest',
  limit: 20,
  where: {
    'owner.id': { neq: 'user_42' },
    externalId: { nin: ['profile_91', 'profile_92'] },
  },
});

// Mint a 1-hour single-driver live GPS token safe for a mobile app
const driverToken = await radious.tokens.mintClientToken({
  scopes: ['move'],
  assetTypes: ['drivers'],
  entryId: 'drv_01',
  expiresInSeconds: 3600,
});

// Mint an owner-locked write token for an authenticated end-user (with dynamic per-plan cap!)
const hostToken = await radious.tokens.mintClientToken({
  scopes: ['read', 'write', 'move'],
  assetTypes: ['listings'],
  ownerId: 'user_42',
  ownerType: 'user',
  maxEntriesPerOwner: 3, // e.g., 1 for free users, 10 for Pro hosts — all on ONE asset type!
  expiresInSeconds: 3600,
});
\`\`\``,
  },

  'zod-schemas': {
    title: 'Zod Schemas, Global Reserved Properties & Visibility',
    uri: 'radious://guides/zod-schemas',
    content: `# Zod Schemas, Global Reserved Properties & Visibility

## Toggleable Global Reserved Properties
Every asset can toggle these globally shared keywords ON or OFF with per-property \`required\`, \`filterable\`, and \`visibility: 'public' | 'secret'\` (shown as Public / Private in the dashboard):
- Core: \`title\` (alias \`name\`), \`location\` (\`{ longitude, latitude, street, houseNumber, zipcode, city, region, country, floor, room, formatted }\`), \`description\`, \`status\`
- Media: \`avatar\`, \`images\` (\`{ original, large, medium, small, alt }\`), \`videos\`
- Commerce & Ownership: \`price\`, \`availability\`, \`capacity\`, \`openingHours\`, \`schedule\`, \`owner\` (\`{ id, type?: 'user' | 'organization' | 'workspace' | 'team' | 'other', name?, avatarUrl? }\`), \`contact\` (default private), \`ttl\`
- Discovery: \`category\` (global enum), \`rating\`, \`tags\`, \`links\`, \`featured\`, \`verified\`

## Filter Operators & System Columns
Every \`where\` clause supports \`eq\`, \`neq\`, \`gt\`, \`gte\`, \`lt\`, \`lte\`, \`in\`, \`nin\` (not-in, max 200 values), \`contains\`, and \`exists\`. System columns \`id\`, \`externalId\`, and \`areaStatus\` are always filterable alongside enabled global properties (including \`owner.id\` and \`owner.type\`) and custom filterable fields.

## Defining Schemas in Code with Zod v4 (Requires \`admin\` Scope)
\`\`\`ts
import { z } from 'zod';
import { RadiousClient } from '@radious.io/sdk';

const DriverSchema = z.object({
  vehicleType: z.enum(['sedan', 'ev', 'suv', 'bike']),
  licensePlate: z.string().max(16).meta({ visibility: 'secret', filterable: false }),
  seats: z.number().min(1).max(8),
});

const radious = new RadiousClient({ apiKey: process.env.RADIOUS_API_KEY! });

await radious.assets.syncFromZod({
  slug: 'drivers',
  name: 'Active Drivers',
  defaultTtlSeconds: 300,
  globalProperties: {
    title: true,
    status: true,
    owner: true,
    availability: true,
    avatar: true,
    rating: true,
    contact: { enabled: true, visibility: 'secret' },
  },
  schema: DriverSchema,
  secretFields: ['licensePlate'],
});
\`\`\`

## Visibility Rules
- **\`visibility: 'public'\`:** Returned on all reads (Publishable keys, Client Tokens, Secret keys).
- **\`visibility: 'secret'\`:** Returned ONLY to Secret keys (\`rad_sk_...\`) & Dashboard sessions. Stripped automatically on Publishable keys (\`rad_pk_...\`) and Client Tokens (\`rad_tok_...\`), and blocked from \`where\` filter or \`sort\` probing.`,
  },

  'areas-and-webhooks': {
    title: 'Geofence Areas, City Boundaries & Enter/Exit Webhooks',
    uri: 'radious://guides/areas-and-webhooks',
    content: `# Geofence Areas (Polygons / MultiPolygons), City Boundaries & Webhooks

Creating or mutating areas and reading or managing webhooks require the **\`admin\`** scope (backend or dashboard sessions only — never exposed to publishable frontend keys or client tokens).

## 1. Search & Import a Real City Boundary
\`\`\`ts
const { results } = await radious.areas.searchBoundaries({ q: 'San Francisco', country: 'US' });
const sf = results[0]!;

const { area } = await radious.areas.create({
  name: sf.name,
  shape: 'polygon',
  geometry: sf.geometry, // Supports Polygon (with holes) & MultiPolygon!
  source: sf.source,
});
\`\`\`

## 2. Enforce Operating Areas & Automatic \`areaStatus\`
Attach one or more saved areas to an asset type via \`allowedAreaIds\` and pick an \`outsideAreaPolicy\`:
- \`'reject'\` (default): reject creates, updates, and \`.move()\` outside operating areas with \`422 OUTSIDE_OPERATING_AREA\`.
- \`'allow_updates'\`: reject creating new locations outside operating areas, but accept updates & \`.move()\` and automatically mark \`areaStatus: 'outside'\` (hidden from nearby/area search until back inside).
- \`'allow_all'\`: accept creates, updates, and \`.move()\` anywhere, automatically marking out-of-area entries \`areaStatus: 'outside'\` (hidden from nearby/area search until moved inside or an operating area is added covering them).

Manual \`status\` (\`active\` / \`inactive\` / \`draft\` / \`archived\`) is never overwritten by area boundaries. By default, \`nearby\`, \`in-area\`, and \`watchNearby\` only return \`status === 'active'\` and \`areaStatus !== 'outside'\` (override with \`status\` or \`includeOutsideAreas: true\`).

\`\`\`ts
await radious.assets.updateType('drivers', {
  allowedAreaIds: [area.id],
  outsideAreaPolicy: 'allow_updates',
});
\`\`\`

## 3. Fetch Locations Inside an Area by Area ID
\`\`\`ts
// All locations of a specific asset inside the city boundary (with global + custom filters)
const driversInSF = await radious.areas.locations(area.id, {
  assetType: 'drivers',
  where: { availability: { eq: true } },
});

// Or across ALL asset types inside the boundary
const everythingInSF = await radious.areas.locations(area.id);
\`\`\`

## 4. Subscribe to Enter / Exit Webhooks (Backend Only, \`admin\` Scope)
Creating a webhook returns a one-time \`signingSecret\` (\`whsec_...\`) used to verify HMAC-SHA256 signatures on your server.
\`\`\`ts
const { webhook, signingSecret } = await radious.webhooks.create({
  name: 'City Exit Alert',
  url: 'https://api.yourapp.com/webhooks/radious',
  events: ['area.entered', 'area.exited'],
  zoneIds: [area.id],
  assetTypes: ['drivers'],
});
\`\`\`

## 5. Verify Webhook Signature
\`\`\`ts
import { verifyWebhookSignature } from '@radious.io/sdk';

const ok = await verifyWebhookSignature({
  payload: rawBody,
  signatureHeader: req.headers.get('x-radious-signature') ?? '',
  secret: process.env.RADIOUS_WEBHOOK_SECRET!,
});
\`\`\``,
  },

  realtime: {
    title: 'Bidirectional Live View & Live Updating (WebSockets)',
    uri: 'radious://guides/realtime',
    content: `# Bidirectional Live View & Live Updating (WebSockets)

Connect once to \`wss://api.radious.io/v1/realtime\` via the SDK:

\`\`\`ts
const session = await radious.realtime.connect();

// 1. Live view around coordinates
const subCoords = session.watchNearby(
  { assetType: 'drivers', longitude: -122.4194, latitude: 37.7749, radiusMeters: 3000, where: { availability: { eq: true } } },
  (event) => console.log(event.type, event),
);

// 2. Live view around a Location ID (auto-recenters if anchor moves!)
const subLocation = session.watchNearby(
  { assetType: 'drivers', locationId: 'pickup_ferry', locationAssetType: 'pickup_zones', radiusMeters: 2500 },
  (event) => console.log(event.type, event),
);

// 3. Live view inside a saved Geofence Area (city/polygon)
const subArea = session.watchArea('drivers', 'san-francisco', { where: { availability: { eq: true } } }, (event) => {
  console.log(event.type, event);
});

// 4. Bidirectional live updates — stream GPS moves AND live property updates!
session.move('drivers', 'drv_01', { longitude: -122.418, latitude: 37.776 });
session.update('drivers', 'drv_01', { availability: { available: false, state: 'busy' } });
\`\`\``,
  },

  media: {
    title: 'Managed Media Resizing (Avatars, Images, Videos & Flexible Fetch)',
    uri: 'radious://guides/media',
    content: `# Managed Media Resizing & Flexible Fetch

Uploaded avatars, images, and videos are processed into responsive WebP/MP4 presets and delivered over a global edge CDN with immutable caching.

## 1. Upload Avatars, Images & Videos
- Backend secret keys (\`rad_sk_...\`) can upload avatars, images, and videos, and manage the media library.
- Owner-scoped client tokens (\`rad_tok_...\` with \`write\`) can upload avatars and images up to 10 MB directly, but cannot list or delete other workspace media.
- Publishable frontend keys (\`rad_pk_...\`) are read-only and cannot upload, list, or delete media.

\`\`\`ts
// Avatar -> square smart-cropped WebP presets (small 128, medium 256, large 512, original)
const { avatar } = await radious.media.upload(avatarFile, { kind: 'avatar', filename: 'host.jpg' });

// Gallery image -> responsive WebP presets (small 320w, medium 640w, large 1280w, original)
const { image } = await radious.media.upload(photoFile, { kind: 'image', filename: 'villa.jpg', alt: 'Pool view' });

// Video -> small (480p), medium (720p), original MP4 + WebP poster frame
const { video } = await radious.media.upload(clipFile, { kind: 'video', filename: 'tour.mp4' });
\`\`\`

## 2. Fetch Media in Different Ways
\`\`\`ts
// Preset variant
const thumbUrl = radious.media.url(image.mediaId!, { size: 'small' });

// On-the-fly resized/cropped/reformatted variant (cached immutably at the edge)
const cardAvifUrl = radious.media.url(image.mediaId!, {
  width: 480,
  height: 320,
  fit: 'cover',
  format: 'avif',
  quality: 80,
});

// Or project media sizes directly in geospatial queries:
const nearby = await radious.collection('listings').nearby({
  near: { longitude: 115.138, latitude: -8.655 },
  radiusMeters: 5000,
  mediaSize: 'small',
});
\`\`\``,
  },
};

export function getFullIntegrationGuide(topic?: McpGuideTopic | 'all'): string {
  if (!topic || topic === 'all') {
    return Object.values(RADIOUS_MCP_GUIDES)
      .map((g) => g.content)
      .join('\n\n---\n\n');
  }
  return RADIOUS_MCP_GUIDES[topic]?.content ?? RADIOUS_MCP_GUIDES.quickstart.content;
}
