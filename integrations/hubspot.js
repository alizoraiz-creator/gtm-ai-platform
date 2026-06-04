import { BaseAdapter } from './BaseAdapter.js';
import { IntegrationError } from '../src/utils/errors.js';

export class HubSpotAdapter extends BaseAdapter {
  constructor(config) {
    super('hubspot', config);
    this.accessToken = config.accessToken;
    this.baseUrl = config.baseUrl || 'https://api.hubapi.com';
  }

  isConfigured() {
    return Boolean(this.accessToken);
  }

  async enrich(account) {
    const start = Date.now();
    if (!this.isConfigured()) {
      return this.mockResult(account, start);
    }

    try {
      const domain = account.domain;
      let companyId = null;

      if (domain) {
        const searchRes = await fetch(
          `${this.baseUrl}/crm/v3/objects/companies/search`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.accessToken}`,
            },
            body: JSON.stringify({
              filterGroups: [
                {
                  filters: [
                    { propertyName: 'domain', operator: 'EQ', value: domain },
                  ],
                },
              ],
              properties: ['name', 'domain', 'industry', 'numberofemployees'],
              limit: 1,
            }),
          }
        );

        if (!searchRes.ok) {
          const text = await searchRes.text();
          throw new IntegrationError(`HubSpot search error: ${searchRes.status} ${text}`, 'hubspot');
        }

        const searchData = await searchRes.json();
        companyId = searchData.results?.[0]?.id;
      }

      return {
        provider: this.name,
        success: true,
        data: {
          companyId,
          crmMatch: Boolean(companyId),
          properties: companyId ? { linked: true } : { linked: false },
        },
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
    return {
      provider: this.name,
      success: true,
      data: {
        companyId: `mock-hs-${account.companyName?.slice(0, 8)}`,
        crmMatch: Math.random() > 0.5,
        properties: { lifecyclestage: 'lead', mock: true },
      },
      latencyMs: Date.now() - start,
    };
  }
}
