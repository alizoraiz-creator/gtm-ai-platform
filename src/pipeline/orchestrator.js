import { getTemplate } from './templates.js';
import { scoreAccounts } from './scorer.js';
import { routeEnrichment } from '../mcp/router.js';
import { ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Run full pipeline: ingest → score → enrich by tier → tiered lists.
 * @param {object} options
 * @param {string} options.templateId
 * @param {import('../../integrations/types.js').AccountSignal[]} options.accounts
 * @param {string} [options.promptVariant]
 * @param {boolean} [options.skipEnrichment]
 */
export async function runPipeline({
  templateId,
  accounts,
  promptVariant,
  skipEnrichment = false,
}) {
  const template = getTemplate(templateId);
  if (!template) {
    throw new ValidationError(`Unknown workflow template: ${templateId}`);
  }
  if (!accounts?.length) {
    throw new ValidationError('At least one account signal is required');
  }

  const runId = uuidv4();
  const startedAt = new Date().toISOString();
  logger.info('Pipeline run started', { runId, templateId, accountCount: accounts.length });

  const scored = await scoreAccounts(accounts, template, promptVariant);

  const enriched = [];
  for (const account of scored) {
    const signal = accounts.find((a) => a.companyName === account.companyName) || {
      companyName: account.companyName,
      domain: account.domain,
    };

    let enrichments = {};
    if (!skipEnrichment) {
      const tierForRouting = account.tier;
      const { enrichments: e } = await routeEnrichment(signal, tierForRouting);
      enrichments = Object.fromEntries(
        Object.entries(e).map(([k, v]) => [k, v.data])
      );
    }

    enriched.push({
      ...account,
      enrichments,
      workflowTemplate: templateId,
    });
  }

  const lists = {
    Hot: enriched.filter((a) => a.tier === 'Hot'),
    Warm: enriched.filter((a) => a.tier === 'Warm'),
    Cold: enriched.filter((a) => a.tier === 'Cold'),
  };

  const completedAt = new Date().toISOString();

  return {
    runId,
    templateId,
    templateName: template.name,
    startedAt,
    completedAt,
    summary: {
      total: enriched.length,
      hot: lists.Hot.length,
      warm: lists.Warm.length,
      cold: lists.Cold.length,
    },
    accounts: enriched,
    outreachLists: lists,
  };
}
