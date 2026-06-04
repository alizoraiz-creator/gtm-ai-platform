/**
 * Common adapter interface for enrichment providers.
 * New integrations extend this class without changing pipeline logic.
 */
export class BaseAdapter {
  constructor(name, config = {}) {
    if (new.target === BaseAdapter) {
      throw new Error('BaseAdapter cannot be instantiated directly');
    }
    this.name = name;
    this.config = config;
  }

  /** @returns {boolean} */
  isConfigured() {
    return false;
  }

  /**
   * Enrich a single account record.
   * @param {import('./types.js').AccountSignal} account
   * @returns {Promise<import('./types.js').EnrichmentResult>}
   */
  async enrich(account) {
    throw new Error(`${this.name}: enrich() not implemented`);
  }

  /**
   * Batch enrich (default: sequential; override for bulk APIs).
   * @param {import('./types.js').AccountSignal[]} accounts
   */
  async enrichBatch(accounts) {
    const results = [];
    for (const account of accounts) {
      results.push(await this.enrich(account));
    }
    return results;
  }

  /** Health check for monitoring */
  async healthCheck() {
    return { provider: this.name, ok: this.isConfigured(), message: 'configured' };
  }
}
