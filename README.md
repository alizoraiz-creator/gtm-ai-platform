# GTM AI Automation & Enrichment Platform

Full-stack platform for AI-driven go-to-market workflows: intent scoring with Claude (LangChain), tiered outreach lists, enrichment routing (Apollo, HubSpot, Clay), versioned prompts, and n8n-ready BDR playbooks.

## Architecture

```mermaid
flowchart TB
  subgraph Client
    BDR[BDR / n8n]
    API_Client[REST Clients]
  end

  subgraph Platform["GTM AI Platform (Express)"]
    Routes[REST API]
    Pipeline[LangChain Pipeline]
    MCP[MCP Router]
    Prompts[Prompt Library]
  end

  subgraph External
    Claude[Claude API]
    Apollo[Apollo]
    HubSpot[HubSpot]
    Clay[Clay]
  end

  BDR --> Routes
  API_Client --> Routes
  Routes --> Pipeline
  Pipeline --> Claude
  Pipeline --> MCP
  MCP --> Apollo
  MCP --> HubSpot
  MCP --> Clay
  Routes --> Prompts
```

```
┌─────────────┐     POST /api/pipeline/run      ┌──────────────────┐
│   Client    │ ──────────────────────────────► │  Orchestrator    │
│  (n8n/API)  │                                 │  score → enrich  │
└─────────────┘                                 └────────┬─────────┘
                                                         │
                    ┌────────────────────────────────────┼────────────────────┐
                    ▼                                    ▼                    ▼
             ┌─────────────┐                    ┌─────────────┐       ┌─────────────┐
             │   Scorer    │                    │ MCP Router  │       │  Templates  │
             │  (Claude)   │                    │ Hot/Warm/   │       │  (×4)       │
             └─────────────┘                    │ Cold tiers  │       └─────────────┘
                                               └──────┬──────┘
                                                      │
                              ┌───────────────────────┼───────────────────────┐
                              ▼                       ▼                       ▼
                          Apollo                  HubSpot                    Clay
```

## Project Structure

```
gtm-ai-platform/
├── src/                 # Express app, pipeline, MCP router, routes
├── integrations/        # Adapter pattern: Apollo, HubSpot, Clay
├── prompts/             # Version-controlled YAML prompt library
├── workflows/           # n8n JSON exports (import-ready)
├── docs/playbooks/      # BDR markdown playbooks
├── data/                # A/B test results store (gitignored JSON)
├── Dockerfile
├── docker-compose.yml
└── cloudbuild.yaml      # GCP Cloud Run deploy
```

## Quick Start

### Local (Node)

```bash
cd gtm-ai-platform
cp .env.example .env
npm install
npm run dev:clean
```

Health check: `curl http://localhost:3001/health`

**Port already in use?** Run `npm run stop`, then `npm run dev`. Or use `npm run dev:clean`. Use a **second terminal** for `curl` while `npm run dev` is running.

### Docker

```bash
docker compose up --build
# API: http://localhost:3001
# Optional n8n: docker compose --profile n8n up
```

### Run a pipeline

```bash
curl -X POST http://localhost:3001/api/pipeline/run \
  -H "Content-Type: application/json" \
  -d '{
    "templateId": "inbound_enrichment",
    "accounts": [{
      "companyName": "Acme Corp",
      "domain": "acme.com",
      "intentSignals": ["job_posting", "pricing_page"]
    }]
  }'
```

Without `ANTHROPIC_API_KEY`, scoring uses a deterministic heuristic (useful for local dev).

## Workflow Templates

| ID | Use Case | Enrichment Tier |
|----|----------|-----------------|
| `inbound_enrichment` | Inbound intent → BDR queue | Warm |
| `cold_outbound` | Net-new outbound lists | Cold |
| `re_engagement` | Dormant CRM win-back | Hot |
| `icp_filtering` | Strict ICP gate | Warm |

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service health |
| GET | `/api/pipeline/templates` | List workflow templates |
| POST | `/api/pipeline/run` | Run pipeline (`templateId`, `accounts`) |
| POST | `/api/pipeline/run/:templateId` | Run by template path param |
| GET | `/api/prompts` | List prompt templates |
| GET | `/api/prompts/:id` | Get prompt YAML |
| PUT | `/api/prompts/:id` | Update prompt |
| POST | `/api/prompts/ab-test` | Log A/B variant results |
| GET | `/api/prompts/ab-test/results` | Fetch A/B history |
| GET | `/api/mcp/routing` | Tier → provider routing map |
| POST | `/api/mcp/enrich` | Single-account enrichment |
| GET | `/playbook` | All playbooks (markdown) |
| GET | `/playbook/:templateId` | Single playbook |
| GET | `/playbook/:templateId/n8n` | n8n workflow JSON |

## MCP (Multi-Channel Processing)

Enrichment routing by outreach tier:

| Tier | Providers |
|------|-----------|
| Hot | Apollo, HubSpot, Clay |
| Warm | Apollo, HubSpot |
| Cold | Apollo |

Add a new provider by extending `integrations/BaseAdapter.js` and registering in `integrations/index.js`.

## n8n Deployment

1. Start n8n: `docker compose --profile n8n up`
2. Import any file from `workflows/n8n-*.json`
3. Set environment variable `GTM_API_URL` (e.g. `http://api:8080` in Docker)

## GCP Cloud Run

1. Create secrets in Secret Manager: `anthropic-api-key`, `apollo-api-key`, etc.
2. Deploy:

```bash
gcloud builds submit --config cloudbuild.yaml
```

Adjust `_REGION` and secret names in `cloudbuild.yaml` to match your project.

## Environment Variables

See [`.env.example`](.env.example) for the full list. Required for production scoring:

- `ANTHROPIC_API_KEY` — Claude via LangChain
- `APOLLO_API_KEY`, `HUBSPOT_ACCESS_TOKEN`, `CLAY_API_KEY` — live enrichment (optional; mocks when missing)

## Testing

```bash
npm test
```

## License

MIT
