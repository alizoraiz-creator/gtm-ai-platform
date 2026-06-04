/**
 * Multi-Channel Processing (MCP) router — routes enrichment by account tier.
 * Hot → all providers; Warm → Apollo + HubSpot; Cold → Apollo only.
 */
import { getAdapter } from '../../integrations/index.js';
import { logger } from '../utils/logger.js';

/** @type {Record<string, string[]>} */
const TIER_ROUTING = {
  Hot: ['apollo', 'hubspot', 'clay'],
  Warm: ['apollo', 'hubspot'],
  Cold: ['apollo'],
  default: ['apollo'],
};

/**
 * @param {import('../../integrations/types.js').AccountSignal} account
 * @param {import('../../integrations/types.js').OutreachTier} [tier]
 */
export async function routeEnrichment(account, tier = 'Warm') {
  const providers = TIER_ROUTING[tier] || TIER_ROUTING.default;
  logger.info('MCP routing enrichment', { company: account.companyName, tier, providers });

  const enrichments = {};
  const errors = [];

  await Promise.all(
    providers.map(async (name) => {
      try {
        const adapter = getAdapter(name);
        const result = await adapter.enrich(account);
        enrichments[name] = result;
        if (!result.success) {
          errors.push({ provider: name, error: result.error });
        }
      } catch (err) {
        errors.push({ provider: name, error: err.message });
        enrichments[name] = {
          provider: name,
          success: false,
          data: {},
          error: err.message,
          latencyMs: 0,
        };
      }
    })
  );

  return { enrichments, errors, providersUsed: providers };
}

export async function healthCheckAll() {
  const registry = (await import('../../integrations/index.js')).getIntegrationRegistry();
  const checks = [];
  for (const [name, adapter] of registry) {
    checks.push(await adapter.healthCheck());
  }
  return checks;
}

export { TIER_ROUTING };
