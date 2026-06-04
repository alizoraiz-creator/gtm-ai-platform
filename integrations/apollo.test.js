import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ApolloAdapter } from './apollo.js';

describe('ApolloAdapter', () => {
  it('returns mock enrichment when not configured', async () => {
    const adapter = new ApolloAdapter({});
    assert.strictEqual(adapter.isConfigured(), false);
    const result = await adapter.enrich({ companyName: 'Acme', domain: 'acme.com' });
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.provider, 'apollo');
    assert.ok(result.data.organization);
  });
});
