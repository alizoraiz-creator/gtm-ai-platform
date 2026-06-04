/**
 * Four configurable workflow templates for GTM pipelines.
 */
export const WORKFLOW_TEMPLATES = {
  inbound_enrichment: {
    id: 'inbound_enrichment',
    name: 'Inbound Enrichment',
    description: 'Score inbound intent signals and enrich for fast BDR follow-up.',
    scoringWeights: { intent: 0.5, firmographic: 0.3, engagement: 0.2 },
    defaultTierThresholds: { hot: 75, warm: 45 },
    enrichmentTier: 'Warm',
    promptTemplate: 'account_scoring_v1',
  },
  cold_outbound: {
    id: 'cold_outbound',
    name: 'Cold Outbound',
    description: 'ICP-fit scoring for net-new outbound lists with light enrichment.',
    scoringWeights: { firmographic: 0.6, technographic: 0.25, intent: 0.15 },
    defaultTierThresholds: { hot: 80, warm: 55 },
    enrichmentTier: 'Cold',
    promptTemplate: 'account_scoring_v1',
  },
  re_engagement: {
    id: 're_engagement',
    name: 'Re-engagement',
    description: 'Re-score dormant accounts using CRM + intent signals.',
    scoringWeights: { engagement: 0.45, intent: 0.35, firmographic: 0.2 },
    defaultTierThresholds: { hot: 70, warm: 40 },
    enrichmentTier: 'Hot',
    promptTemplate: 're_engagement_v1',
  },
  icp_filtering: {
    id: 'icp_filtering',
    name: 'ICP Filtering',
    description: 'Strict ICP gate before adding accounts to sequences.',
    scoringWeights: { firmographic: 0.7, technographic: 0.2, intent: 0.1 },
    defaultTierThresholds: { hot: 85, warm: 60 },
    enrichmentTier: 'Warm',
    promptTemplate: 'icp_filter_v1',
  },
};

export function getTemplate(templateId) {
  const template = WORKFLOW_TEMPLATES[templateId];
  if (!template) {
    return null;
  }
  return template;
}

export function listTemplates() {
  return Object.values(WORKFLOW_TEMPLATES);
}
