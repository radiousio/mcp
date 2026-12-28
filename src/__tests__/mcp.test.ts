import { describe, expect, it } from 'vitest';
import {
  createRadiousMcpServer,
  RADIOUS_MCP_GUIDES,
  RADIOUS_MCP_INSTRUCTIONS,
  RADIOUS_MCP_TOOL_NAMES,
} from '../index.js';

describe('@radious.io/mcp', () => {
  it('constructs an agent-teaching MCP server with instructions, guides, and all 24 unified tools', () => {
    const server = createRadiousMcpServer({
      apiKey: 'rad_sk_live_eu_test_key',
      baseUrl: 'http://localhost:4000',
    });
    expect(server).toBeDefined();
    expect(RADIOUS_MCP_INSTRUCTIONS).toContain('npm install @radious.io/sdk zod');
    expect(Object.keys(RADIOUS_MCP_GUIDES).length).toBeGreaterThanOrEqual(7);
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('get_integration_guide');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('update_asset_type');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('list_properties');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('create_property');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('find_nearby');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('move_location');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('upsert_location');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('list_areas');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('create_area');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('update_area');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('delete_area');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('search_boundary');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('get_locations_in_area');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('find_in_area');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('match_point_areas');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('list_webhooks');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('create_webhook');
    expect(RADIOUS_MCP_TOOL_NAMES).toContain('delete_webhook');
    expect(RADIOUS_MCP_TOOL_NAMES).toHaveLength(24);
  });
});
