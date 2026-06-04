# Cold Outbound Playbook

## Purpose
Build net-new outbound lists with ICP-weighted scoring and minimal enrichment cost.

## Workflow
1. Upload target list as `accounts` array.
2. Run `templateId: cold_outbound` — Apollo-only enrichment for Cold tier.
3. Export Hot accounts to sequencing tool via n8n.

## Scoring Emphasis
- Firmographics: 60%
- Technographics: 25%
- Intent: 15%

## n8n Import
Import `workflows/n8n-cold_outbound.json` — connects to pipeline webhook and pushes Hot leads to your sequencer.
