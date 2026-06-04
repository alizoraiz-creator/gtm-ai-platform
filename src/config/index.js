import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
    maxTokens: parseInt(process.env.CLAUDE_MAX_TOKENS || '4096', 10),
    temperature: parseFloat(process.env.CLAUDE_TEMPERATURE || '0.2'),
  },

  apollo: {
    apiKey: process.env.APOLLO_API_KEY,
    baseUrl: process.env.APOLLO_BASE_URL || 'https://api.apollo.io/v1',
  },

  hubspot: {
    accessToken: process.env.HUBSPOT_ACCESS_TOKEN,
    baseUrl: process.env.HUBSPOT_BASE_URL || 'https://api.hubapi.com',
  },

  clay: {
    apiKey: process.env.CLAY_API_KEY,
    baseUrl: process.env.CLAY_BASE_URL || 'https://api.clay.com/v1',
  },

  gcp: {
    projectId: process.env.GCP_PROJECT_ID,
    region: process.env.GCP_REGION || 'us-central1',
    cloudRunService: process.env.CLOUD_RUN_SERVICE || 'gtm-ai-platform',
  },

  paths: {
    root: rootDir,
    prompts: process.env.PROMPTS_DIR
      ? path.resolve(process.env.PROMPTS_DIR)
      : path.join(rootDir, 'prompts'),
    workflows: process.env.WORKFLOWS_DIR
      ? path.resolve(process.env.WORKFLOWS_DIR)
      : path.join(rootDir, 'workflows'),
    resultsStore: process.env.RESULTS_STORE_PATH
      ? path.resolve(process.env.RESULTS_STORE_PATH)
      : path.join(rootDir, 'data', 'results.json'),
  },

  mockEnrichment: process.env.MOCK_ENRICHMENT === 'true',
  pipelineTimeoutMs: parseInt(process.env.PIPELINE_TIMEOUT_MS || '120000', 10),
};

const PLACEHOLDER_PATTERNS = [
  /your[-_]?key/i,
  /changeme/i,
  /placeholder/i,
  /example\.com/i,
  /xxx+/i,
  /^sk-ant-api03-0+$/,
];

/**
 * True only when the key looks like a real credential (not .env.example placeholders).
 */
export function isValidSecret(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length < 20) return false;
  if (PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed))) return false;
  return true;
}

export function isAnthropicConfigured() {
  return isValidSecret(config.anthropic.apiKey);
}
