import { ApolloAdapter } from './apollo.js';
import { HubSpotAdapter } from './hubspot.js';
import { ClayAdapter } from './clay.js';
import { BaseAdapter } from './BaseAdapter.js';
import { config } from '../src/config/index.js';

const registry = new Map();

export function getIntegrationRegistry() {
  if (registry.size === 0) {
    registry.set('apollo', new ApolloAdapter(config.apollo));
    registry.set('hubspot', new HubSpotAdapter(config.hubspot));
    registry.set('clay', new ClayAdapter(config.clay));
  }
  return registry;
}

export function getAdapter(name) {
  const adapter = getIntegrationRegistry().get(name);
  if (!adapter) {
    throw new Error(`Unknown integration: ${name}`);
  }
  return adapter;
}

export { ApolloAdapter, HubSpotAdapter, ClayAdapter, BaseAdapter };
