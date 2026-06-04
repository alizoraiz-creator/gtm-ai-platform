import { BaseAdapter } from './BaseAdapter.js';
import { IntegrationError } from '../src/utils/errors.js';

export class ClayAdapter extends BaseAdapter {
  constructor(config) {
    super('clay', config);
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.clay.com/v1';
  }

  isConfigured() {
    return Boolean(this.apiKey);
  }

  async enrich(account) {
    const start = Date.now();
    if (!this.isConfigured()) {
      return this.mockResult(account, start);
    }

    try {
      const response = await fetch(`${this.baseUrl}/enrichment/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          company: account.companyName,
          domain: account.domain,
          signals: account.intentSignals || [],
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new IntegrationError(`Clay API error: ${response.status} ${text}`, 'clay');
      }

      const data = await response.json();
      return {
        provider: this.name,
        success: true,
        data: data.results || data,
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      if (err instanceof IntegrationError) throw err;
      return {
        provider: this.name,
        success: false,
        data: {},
        error: err.message,
        latencyMs: Date.now() - start,
      };
    }
  }

  mockResult(account, start) {
    const signals = account.intentSignals || ['web_visit'];
    return {
      provider: this.name,
      success: true,
      data: {
        waterfall: [
          { source: 'linkedin', found: true },
          { source: 'clearbit', found: Boolean(account.domain) },
        ],
        intentScore: signals.length * 15,
        technographics: ['AWS', 'React'],
        mock: true,
      },
      latencyMs: Date.now() - start,
    };
  }
}
