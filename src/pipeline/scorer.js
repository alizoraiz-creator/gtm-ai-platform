import { ChatAnthropic } from '@langchain/anthropic';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { config, isAnthropicConfigured } from '../config/index.js';
import { promptLibrary } from '../services/promptLibrary.js';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Score accounts using Claude via LangChain; falls back to heuristic if no API key.
 * @param {import('../../integrations/types.js').AccountSignal[]} accounts
 * @param {object} template
 * @param {string} [promptVariant]
 */
export async function scoreAccounts(accounts, template, promptVariant) {
  const promptName = promptVariant || template.promptTemplate;
  const promptDef = await promptLibrary.get(promptName);

  if (!promptDef) {
    throw new Error(`Prompt template not found: ${promptName}`);
  }

  const start = Date.now();

  if (!isAnthropicConfigured()) {
    logger.warn('Anthropic not configured — using heuristic scoring');
    return accounts.map((a) => heuristicScore(a, template, start));
  }

  const model = new ChatAnthropic({
    anthropicApiKey: config.anthropic.apiKey,
    modelName: promptDef.model?.name || config.anthropic.model,
    temperature: promptDef.model?.temperature ?? config.anthropic.temperature,
    maxTokens: promptDef.model?.maxTokens ?? config.anthropic.maxTokens,
  });

  const systemText = promptDef.system || 'You are a GTM analyst scoring B2B accounts.';
  const userTemplate = promptDef.userTemplate || '{{accounts}}';

  const accountsPayload = JSON.stringify(
    accounts.map((a) => ({
      companyName: a.companyName,
      domain: a.domain,
      industry: a.industry,
      employeeCount: a.employeeCount,
      intentSignals: a.intentSignals,
      metadata: a.metadata,
    })),
    null,
    2
  );

  const userText = userTemplate
    .replace('{{accounts}}', accountsPayload)
    .replace('{{weights}}', JSON.stringify(template.scoringWeights))
    .replace('{{thresholds}}', JSON.stringify(template.defaultTierThresholds));

  let response;
  try {
    response = await model.invoke([
      new SystemMessage(systemText),
      new HumanMessage(userText),
    ]);
  } catch (err) {
    const status = err.status ?? err.response?.status;
    const isAuthError =
      status === 401 ||
      err.lc_error_code === 'MODEL_AUTHENTICATION' ||
      /authentication|invalid x-api-key/i.test(err.message || '');
    if (isAuthError) {
      logger.warn('Claude authentication failed — using heuristic scoring', {
        hint: 'Set a valid ANTHROPIC_API_KEY in .env or remove the placeholder',
      });
      return accounts.map((a) => heuristicScore(a, template, start));
    }
    throw err;
  }

  const latencyMs = Date.now() - start;
  const content = typeof response.content === 'string'
    ? response.content
    : response.content.map((c) => (c.type === 'text' ? c.text : '')).join('');

  let parsed;
  try {
    const jsonMatch = content.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);
  } catch {
    logger.warn('Failed to parse Claude response — falling back to heuristic');
    return accounts.map((a) => heuristicScore(a, template, start));
  }

  const scoresArray = Array.isArray(parsed) ? parsed : parsed.accounts || [parsed];

  return accounts.map((account, i) => {
    const item = scoresArray[i] || scoresArray.find((s) => s.companyName === account.companyName) || {};
    const score = Number(item.score) || 50;
    const tier = item.tier || tierFromScore(score, template.defaultTierThresholds);
    return {
      id: account.id || uuidv4(),
      companyName: account.companyName,
      domain: account.domain,
      tier,
      score,
      rationale: item.rationale || 'AI-scored',
      signals: {
        intentSignals: account.intentSignals,
        weights: template.scoringWeights,
      },
      scoringMeta: { model: promptDef.model?.name, latencyMs, promptId: promptName },
    };
  });
}

function tierFromScore(score, thresholds) {
  if (score >= thresholds.hot) return 'Hot';
  if (score >= thresholds.warm) return 'Warm';
  return 'Cold';
}

function heuristicScore(account, template, pipelineStart) {
  let score = 40;
  const signals = account.intentSignals || [];
  score += Math.min(signals.length * 12, 36);
  if (account.employeeCount) {
    if (account.employeeCount >= 50 && account.employeeCount <= 5000) score += 15;
  }
  if (account.domain) score += 10;
  score = Math.min(100, Math.max(0, score));

  return {
    id: account.id || uuidv4(),
    companyName: account.companyName,
    domain: account.domain,
    tier: tierFromScore(score, template.defaultTierThresholds),
    score,
    rationale: 'Heuristic score (no Claude API key)',
    signals: { intentSignals: signals, weights: template.scoringWeights },
    scoringMeta: { model: 'heuristic', latencyMs: Date.now() - pipelineStart },
  };
}
