import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
  getFullIntegrationGuide,
  RADIOUS_MCP_GUIDES,
  RADIOUS_MCP_INSTRUCTIONS,
  type McpGuideTopic,
} from './guides.js';

export {
  getFullIntegrationGuide,
  RADIOUS_MCP_GUIDES,
  RADIOUS_MCP_INSTRUCTIONS,
  type McpGuideTopic,
} from './guides.js';
import {
  AreaLocationsQuerySchema,
  AreaQueryBaseSchema,
  CreateAssetTypeSchema,
  CreateSharedPropertySchema,
  CreateWebhookSchema,
  CreateZoneSchema,
  MatchPointZonesSchema,
  MoveLocationSchema,
  NearbyQueryBaseSchema,
  RadiousClient,
  refineAreaQueryShape,
  refineNearbyOrigin,
  UpdateAssetTypeSchema,
  UpdateEntrySchema,
  UpdateZoneSchema,
  UpsertEntrySchema,
  type RadiousClientOptions,
  type TypedAreaQueryInput,
  type TypedNearbyQueryInput,
} from '@radious.io/sdk';

function textJson(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

export const RADIOUS_MCP_TOOL_NAMES = [
  'get_integration_guide',
  'list_asset_types',
  'define_asset_type',
  'update_asset_type',
  'list_properties',
  'create_property',
  'upsert_location',
  'update_location',
  'move_location',
  'find_nearby',
  'get_location',
  'delete_location',
  'list_areas',
  'search_boundary',
  'create_area',
  'update_area',
  'delete_area',
  'find_in_area',
  'get_locations_in_area',
  'match_point_areas',
  'list_webhooks',
  'create_webhook',
  'delete_webhook',
  'get_usage_quota',
] as const;

export function createRadiousMcpServer(options: RadiousClientOptions): McpServer {
  const client = new RadiousClient(options);
  const server = new McpServer(
    {
      name: 'radious',
      version: '0.1.0',
    },
    {
      instructions: RADIOUS_MCP_INSTRUCTIONS,
    },
  );

  // Register agent-teaching MCP resources
  for (const [topicKey, guide] of Object.entries(RADIOUS_MCP_GUIDES)) {
    server.registerResource(
      `radious_guide_${topicKey}`,
      guide.uri,
      {
        title: guide.title,
        description: `Radious integration guide: ${guide.title}`,
        mimeType: 'text/markdown',
      },
      async (uri) => ({
        contents: [
          {
            uri: uri.href,
            mimeType: 'text/markdown',
            text: guide.content,
          },
        ],
      }),
    );
  }

  // Register integration playbook prompt
  server.registerPrompt(
    'setup_radious_integration',
    {
      title: 'Integrate Radious into Customer Codebase',
      description:
        'Teaches AI agents which packages to install (@radious.io/sdk, zod), .env setup, Zod schema sync, Backend vs Next.js Frontend patterns, managed media, areas, and webhooks.',
      argsSchema: {
        architecture: z.enum(['backend', 'nextjs-frontend']).optional(),
      },
    },
    ({ architecture }) => {
      const mode = architecture ?? 'backend';
      const guideText = [
        RADIOUS_MCP_GUIDES.quickstart.content,
        mode === 'nextjs-frontend'
          ? RADIOUS_MCP_GUIDES['nextjs-frontend'].content
          : RADIOUS_MCP_GUIDES['backend-pattern'].content,
        RADIOUS_MCP_GUIDES['zod-schemas'].content,
      ].join('\n\n---\n\n');

      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Integrate Radious into this codebase using the "${mode}" pattern:\n\n${guideText}`,
            },
          },
        ],
      };
    },
  );

  server.registerTool(
    'get_integration_guide',
    {
      title: 'Get Radious SDK & Integration Guide',
      description:
        'Get exact instructions on which npm packages to install (@radious.io/sdk, zod), .env keys (RADIOUS_API_KEY vs NEXT_PUBLIC_RADIOUS_PUBLISHABLE_KEY), Backend vs Next.js Frontend patterns, Zod schema sync, managed media, areas, realtime, and webhooks.',
      inputSchema: z.object({
        topic: z
          .enum([
            'all',
            'quickstart',
            'nextjs-frontend',
            'backend-pattern',
            'zod-schemas',
            'areas-and-webhooks',
            'realtime',
            'media',
          ])
          .default('quickstart'),
      }),
    },
    async ({ topic }) => ({
      content: [
        {
          type: 'text' as const,
          text: getFullIntegrationGuide(topic as McpGuideTopic | 'all'),
        },
      ],
    }),
  );

  server.registerTool(
    'list_asset_types',
    {
      title: 'List Asset Types & Schemas',
      description:
        'List all configured geospatial assets, toggled global reserved properties, custom typed Zod fields, and public/secret visibility rules.',
      inputSchema: z.object({}),
    },
    async () => textJson(await client.assets.listTypes()),
  );

  server.registerTool(
    'define_asset_type',
    {
      title: 'Define Asset Type Schema',
      description:
        'Create a new geospatial asset (e.g., drivers, listings, restaurants, warehouses) with toggled global reserved properties, operating area bounds (`allowedAreaIds`, `outsideAreaPolicy`: reject | allow_updates | allow_all), and custom typed public/secret Zod fields.',
      inputSchema: CreateAssetTypeSchema,
    },
    async (input) => textJson(await client.assets.defineType(input)),
  );

  server.registerTool(
    'update_asset_type',
    {
      title: 'Update Asset Type Schema',
      description: 'Update an existing asset schema, operating area bounds (`allowedAreaIds`, `outsideAreaPolicy`), global property toggles, or field visibility.',
      inputSchema: z.object({
        slug: z.string().min(1),
        patch: UpdateAssetTypeSchema,
      }),
    },
    async ({ slug, patch }) => textJson(await client.assets.updateType(slug, patch)),
  );

  server.registerTool(
    'list_properties',
    {
      title: 'List Shared & Global Properties',
      description:
        'List reusable workspace shared properties alongside the built-in global reserved properties catalog.',
      inputSchema: z.object({}),
    },
    async () => textJson(await client.properties.list()),
  );

  server.registerTool(
    'create_property',
    {
      title: 'Create Reusable Shared Property',
      description:
        'Create a reusable typed property definition that can be attached across multiple asset types.',
      inputSchema: CreateSharedPropertySchema,
    },
    async (input) => textJson(await client.properties.create(input)),
  );

  server.registerTool(
    'upsert_location',
    {
      title: 'Store or Upsert Location',
      description:
        'Index a geolocated entry with longitude/latitude and unified location metadata (street, houseNumber, zipcode, city, region, country, floor, room), toggled global properties (title, description, status, category, availability, price, avatar, images, videos, rating, tags, capacity, links, featured, schedule, owner, contact, verified), optional TTL, and custom schema data.',
      inputSchema: z.object({
        assetType: z.string().min(1),
        entry: UpsertEntrySchema,
      }),
    },
    async ({ assetType, entry }) => textJson(await client.collection(assetType).upsert(entry)),
  );

  server.registerTool(
    'update_location',
    {
      title: 'Update Location Properties or Geolocation',
      description:
        'Update geolocation, global reserved properties, or custom schema data on an existing entry. Use `move_location` for high-frequency coordinate telemetry.',
      inputSchema: z.object({
        assetType: z.string().min(1),
        id: z.string().min(1),
        patch: UpdateEntrySchema,
      }),
    },
    async ({ assetType, id, patch }) => textJson(await client.collection(assetType).update(id, patch)),
  );

  server.registerTool(
    'move_location',
    {
      title: 'Move Location Coordinates (Realtime Hot Path)',
      description:
        'Lightweight coordinate + motion telemetry update that preserves previousLocation, auto-derives heading & speedMps, refreshes TTL, and triggers realtime + area enter/exit webhooks.',
      inputSchema: z.object({
        assetType: z.string().min(1),
        id: z.string().min(1),
        move: MoveLocationSchema,
      }),
    },
    async ({ assetType, id, move }) => textJson(await client.collection(assetType).move(id, move)),
  );

  server.registerTool(
    'find_nearby',
    {
      title: 'Find Nearby Locations',
      description:
        'Find active, in-area entries within radiusMeters of either explicit coordinates (near: { longitude, latitude } or longitude & latitude) OR an existing location ID (near: { id, assetType? } or locationId). Defaults to status="active" and excludes areaStatus="outside" (pass `includeOutsideAreas: true` or explicit `status` to override). Supports limit/offset, sort (default "closest", plus "farthest", "newest", "oldest", "recently_updated", "price_asc", "price_desc", "rating_desc", "featured", "field:asc|desc", { field, direction }, or multi-sort arrays), hybrid text query `q`, and unified global + custom `where` filters.',
      inputSchema: NearbyQueryBaseSchema.extend({
        assetType: z.string().min(1),
      }).superRefine(refineNearbyOrigin),
    },
    async ({ assetType, ...query }) =>
      textJson(
        await client
          .collection(assetType)
          .nearby(query as TypedNearbyQueryInput<Record<string, unknown>>),
      ),
  );

  server.registerTool(
    'get_location',
    {
      title: 'Get Single Location',
      description: 'Retrieve a location entry by internal id (or by assetType + externalId/slug).',
      inputSchema: z.object({
        id: z.string().min(1),
        assetType: z.string().min(1).optional(),
      }),
    },
    async ({ assetType, id }) =>
      textJson(assetType ? await client.collection(assetType).get(id) : await client.locations.get(id)),
  );

  server.registerTool(
    'delete_location',
    {
      title: 'Delete Location',
      description: 'Delete a location entry by id or externalId.',
      inputSchema: z.object({
        assetType: z.string().min(1),
        id: z.string().min(1),
      }),
    },
    async ({ assetType, id }) => {
      await client.collection(assetType).delete(id);
      return textJson({ deleted: true, id });
    },
  );

  server.registerTool(
    'list_areas',
    {
      title: 'List Operating Areas & Geofences',
      description: 'List configured polygon, MultiPolygon, or circle operating areas.',
      inputSchema: z.object({
        attachedAssetType: z.string().optional(),
        attachedEntryId: z.string().optional(),
      }),
    },
    async (filter) => textJson(await client.areas.list(filter)),
  );

  server.registerTool(
    'search_boundary',
    {
      title: 'Search City / Region Boundary GeoJSON',
      description: 'Search real-world city, neighborhood, district, or country boundaries via Google Places + OpenStreetMap GeoJSON.',
      inputSchema: z.object({
        q: z.string().min(2),
        country: z.string().length(2).optional(),
      }),
    },
    async (input) => textJson(await client.areas.searchBoundaries(input)),
  );

  server.registerTool(
    'create_area',
    {
      title: 'Create Operating Area (Polygon, MultiPolygon, or Circle)',
      description: 'Create a saved geographic operating area (Polygon, MultiPolygon, or Circle).',
      inputSchema: CreateZoneSchema,
    },
    async (input) => textJson(await client.areas.create(input)),
  );

  server.registerTool(
    'update_area',
    {
      title: 'Update Operating Area',
      description: 'Update name, geometry, active status, or attached entries on an existing operating area.',
      inputSchema: z.object({
        id: z.string().min(1),
        patch: UpdateZoneSchema,
      }),
    },
    async ({ id, patch }) => textJson(await client.areas.update(id, patch)),
  );

  server.registerTool(
    'delete_area',
    {
      title: 'Delete Operating Area',
      description: 'Delete a saved operating area by ID or slug.',
      inputSchema: z.object({
        id: z.string().min(1),
      }),
    },
    async ({ id }) => {
      await client.areas.delete(id);
      return textJson({ deleted: true, id });
    },
  );

  server.registerTool(
    'find_in_area',
    {
      title: 'Find Locations Inside Area, Polygon/MultiPolygon, or Bounding Box',
      description: 'Query all entries of an assetType inside a saved areaId, GeoJSON Polygon/MultiPolygon, or bbox.',
      inputSchema: AreaQueryBaseSchema.extend({
        assetType: z.string().min(1),
      }).superRefine(refineAreaQueryShape),
    },
    async ({ assetType, ...query }) =>
      textJson(
        await client
          .collection(assetType)
          .findInArea(query as TypedAreaQueryInput<Record<string, unknown>>),
      ),
  );

  server.registerTool(
    'get_locations_in_area',
    {
      title: 'Get All Locations Inside an Area ID',
      description: 'Fetch all locations inside a saved operating area by Area ID (single assetType or across all assets).',
      inputSchema: AreaLocationsQuerySchema.extend({
        areaId: z.string().min(1),
      }),
    },
    async ({ areaId, ...query }) => textJson(await client.areas.locations(areaId, query)),
  );

  server.registerTool(
    'match_point_areas',
    {
      title: 'Check Which Areas Contain a Coordinate',
      description: 'Return all active operating areas that contain a given { longitude, latitude } point.',
      inputSchema: MatchPointZonesSchema,
    },
    async (input) => textJson(await client.areas.matchPoint(input)),
  );

  server.registerTool(
    'list_webhooks',
    {
      title: 'List Webhook Subscriptions',
      description: 'List configured HMAC-signed webhook subscriptions.',
      inputSchema: z.object({}),
    },
    async () => textJson(await client.webhooks.list()),
  );

  server.registerTool(
    'create_webhook',
    {
      title: 'Create Webhook Subscription (Area Enter/Exit & Updates)',
      description: 'Create an HMAC-signed webhook subscription for area.entered, area.exited, or location lifecycle events.',
      inputSchema: CreateWebhookSchema,
    },
    async (input) => textJson(await client.webhooks.create(input)),
  );

  server.registerTool(
    'delete_webhook',
    {
      title: 'Delete Webhook Subscription',
      description: 'Delete a webhook subscription by ID.',
      inputSchema: z.object({ id: z.string().min(1) }),
    },
    async ({ id }) => {
      await client.webhooks.delete(id);
      return textJson({ deleted: true, id });
    },
  );

  server.registerTool(
    'get_usage_quota',
    {
      title: 'Get Plan Usage & Quota',
      description: 'Inspect current workspace plan, shard assignment, entry usage, and monthly API calls remaining.',
      inputSchema: z.object({}),
    },
    async () => textJson(await client.account.me()),
  );

  return server;
}
