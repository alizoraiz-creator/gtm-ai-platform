import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { runPipeline } from './orchestrator.js';
import { listTemplates, getTemplate } from './templates.js';

const savedAnthropicKey = process.env.ANTHROPIC_API_KEY;

before(() => {
  delete process.env.ANTHROPIC_API_KEY;
});

after(() => {
  if (savedAnthropicKey !== undefined) {
    process.env.ANTHROPIC_API_KEY = savedAnthropicKey;
  } else {
    delete process.env.ANTHROPIC_API_KEY;
  }
});

describe('workflow templates', () => {
  it('lists four templates', () => {
    const templates = listTemplates();
    assert.strictEqual(templates.length, 4);
  });

  it('resolves inbound_enrichment', () => {
    const t = getTemplate('inbound_enrichment');
    assert.ok(t);
    assert.strictEqual(t.id, 'inbound_enrichment');
  });
});

describe('runPipeline', () => {
  it('scores and tiers accounts without API keys', async () => {
    const result = await runPipeline({
      templateId: 'inbound_enrichment',
      accounts: [
        {
          companyName: 'TestCo',
          domain: 'testco.com',
          intentSignals: ['demo_request', 'pricing_page'],
        },
      ],
      skipEnrichment: true,
    });

    assert.ok(result.runId);
    assert.strictEqual(result.summary.total, 1);
    assert.ok(['Hot', 'Warm', 'Cold'].includes(result.accounts[0].tier));
    assert.ok(result.outreachLists);
  });

  it('rejects unknown template', async () => {
    await assert.rejects(
      () =>
        runPipeline({
          templateId: 'invalid',
          accounts: [{ companyName: 'X' }],
        }),
      /Unknown workflow template/
    );
  });
});
