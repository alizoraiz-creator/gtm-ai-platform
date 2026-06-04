import { BaseAdapter } from './BaseAdapter.js';
import { IntegrationError } from '../src/utils/errors.js';

export class ApolloAdapter extends BaseAdapter {
  constructor(config) {
    super('apollo', config);
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.apollo.io/v1';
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
      const domain = account.domain || this.inferDomain(account.companyName);
      const response = await fetch(`${this.baseUrl}/organizations/enrich`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': this.apiKey,
        },
        body: JSON.stringify({ domain }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new IntegrationError(`Apollo API error: ${response.status} ${text}`, 'apollo');
      }

      const data = await response.json();
      return {
        provider: this.name,
        success: true,
        data: {
          organization: data.organization || data,
          contacts: data.contacts || [],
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
        organization: {
          name: account.companyName,
          domain: account.domain,
          industry: account.industry || 'Technology',
          estimated_num_employees: account.employeeCount || 150,
          mock: true,
        },
        contacts: [],
      },
      latencyMs: Date.now() - start,
    };
  }

  inferDomain(companyName) {
    const slug = companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
    return `${slug}.com`;
  }
}
