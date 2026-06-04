import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import { config } from '../config/index.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

class PromptLibraryService {
  constructor() {
    this.promptsDir = config.paths.prompts;
    this.resultsPath = config.paths.resultsStore;
  }

  async ensureDirs() {
    await fs.mkdir(this.promptsDir, { recursive: true });
    await fs.mkdir(path.dirname(this.resultsPath), { recursive: true });
  }

  async list() {
    await this.ensureDirs();
    const files = await fs.readdir(this.promptsDir);
    const prompts = [];
    for (const file of files) {
      if (!/\.(ya?ml|json)$/i.test(file)) continue;
      const data = await this.loadFile(path.join(this.promptsDir, file));
      prompts.push({
        id: data.id || path.basename(file, path.extname(file)),
        name: data.name,
        version: data.version,
        author: data.metadata?.author,
        lastTested: data.metadata?.lastTested,
      });
    }
    return prompts;
  }

  async get(id) {
    await this.ensureDirs();
    for (const ext of ['.yaml', '.yml', '.json']) {
      const filePath = path.join(this.promptsDir, `${id}${ext}`);
      try {
        return await this.loadFile(filePath);
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
    }
    return null;
  }

  async loadFile(filePath) {
    const raw = await fs.readFile(filePath, 'utf-8');
    if (filePath.endsWith('.json')) {
      return JSON.parse(raw);
    }
    return yaml.load(raw);
  }

  async update(id, body) {
    if (!id || !body) {
      throw new ValidationError('Prompt id and body are required');
    }
    await this.ensureDirs();
    const existing = (await this.get(id)) || {};
    const merged = {
      ...existing,
      ...body,
      id,
      metadata: {
        ...(existing.metadata || {}),
        ...(body.metadata || {}),
        updatedAt: new Date().toISOString().split('T')[0],
      },
    };
    const filePath = path.join(this.promptsDir, `${id}.yaml`);
    await fs.writeFile(filePath, yaml.dump(merged, { lineWidth: 120 }), 'utf-8');
    logger.info('Prompt updated', { id });
    return merged;
  }

  async logAbTestResult(entry) {
    await this.ensureDirs();
    let store = { tests: [] };
    try {
      const raw = await fs.readFile(this.resultsPath, 'utf-8');
      store = JSON.parse(raw);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    store.tests.push({
      id: entry.testId,
      promptId: entry.promptId,
      variant: entry.variant,
      model: entry.model,
      latencyMs: entry.latencyMs,
      qualityScore: entry.qualityScore,
      notes: entry.notes,
      recordedAt: new Date().toISOString(),
    });

    await fs.writeFile(this.resultsPath, JSON.stringify(store, null, 2), 'utf-8');
    return store.tests[store.tests.length - 1];
  }

  async getAbTestResults({ promptId, limit = 50 } = {}) {
    try {
      const raw = await fs.readFile(this.resultsPath, 'utf-8');
      let tests = JSON.parse(raw).tests || [];
      if (promptId) tests = tests.filter((t) => t.promptId === promptId);
      return tests.slice(-limit);
    } catch (err) {
      if (err.code === 'ENOENT') return [];
      throw err;
    }
  }

  async runAbTest({ promptId, variantA, variantB, sampleInput, qualityScoreA, qualityScoreB }) {
    const prompt = await this.get(promptId);
    if (!prompt) throw new NotFoundError(`Prompt not found: ${promptId}`);

    const testId = `ab-${Date.now()}`;
    const base = {
      testId,
      promptId,
      model: prompt.model?.name,
      notes: sampleInput ? `sample: ${JSON.stringify(sampleInput).slice(0, 200)}` : undefined,
    };

    await this.logAbTestResult({
      ...base,
      variant: variantA || 'A',
      latencyMs: variantA?.latencyMs ?? 0,
      qualityScore: qualityScoreA ?? null,
    });
    await this.logAbTestResult({
      ...base,
      variant: variantB || 'B',
      latencyMs: variantB?.latencyMs ?? 0,
      qualityScore: qualityScoreB ?? null,
    });

    return {
      testId,
      promptId,
      variants: [variantA || 'A', variantB || 'B'],
      resultsPath: this.resultsPath,
    };
  }
}

export const promptLibrary = new PromptLibraryService();
