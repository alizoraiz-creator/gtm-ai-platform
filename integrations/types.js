/**
 * @typedef {Object} AccountSignal
 * @property {string} [id]
 * @property {string} companyName
 * @property {string} [domain]
 * @property {string} [industry]
 * @property {number} [employeeCount]
 * @property {string[]} [intentSignals] - e.g. job postings, web visits
 * @property {Record<string, unknown>} [metadata]
 */

/**
 * @typedef {'Hot'|'Warm'|'Cold'} OutreachTier
 */

/**
 * @typedef {Object} EnrichmentResult
 * @property {string} provider
 * @property {boolean} success
 * @property {Record<string, unknown>} data
 * @property {string} [error]
 * @property {number} latencyMs
 */

/**
 * @typedef {Object} ScoredAccount
 * @property {string} id
 * @property {string} companyName
 * @property {string} [domain]
 * @property {OutreachTier} tier
 * @property {number} score
 * @property {string} rationale
 * @property {Record<string, unknown>} enrichments
 * @property {Record<string, unknown>} [signals]
 */

export {};
