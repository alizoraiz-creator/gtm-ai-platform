# Inbound Enrichment Playbook

## Purpose
Turn inbound intent signals (form fills, job postings, web visits) into tiered BDR queues within minutes.

## Workflow
1. **Ingest** — POST account signals to `POST /api/pipeline/run` with `templateId: inbound_enrichment`.
2. **Score** — Claude scores intent vs firmographic fit; outputs Hot / Warm / Cold.
3. **Enrich** — MCP routes Warm-tier enrichment to Apollo + HubSpot.
4. **Act** — Import n8n workflow `workflows/n8n-inbound_enrichment.json` for Slack + CRM updates.

## BDR Actions
| Tier | SLA | Action |
|------|-----|--------|
| Hot | < 1 hour | Call + personalized email |
| Warm | Same day | Email sequence |
| Cold | Weekly nurture | Marketing automation |

## API Example
```bash
curl -X POST http://localhost:3001/api/pipeline/run \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "inbound_enrichment",
    "accounts": [{
      "companyName": "Acme Corp",
      "domain": "acme.com",
      "intentSignals": ["pricing_page", "demo_request"]
    }]
  }'
```
