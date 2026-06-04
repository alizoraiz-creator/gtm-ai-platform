# ICP Filtering Playbook

## Purpose
Gate accounts before they enter expensive outbound sequences.

## Workflow
1. Batch upload prospects.
2. Run `templateId: icp_filtering` with strict thresholds (Hot ≥ 85).
3. Only pass Hot/Warm to sales; Cold to nurture or discard.

## Quality Check
Log A/B test results via `POST /api/prompts/ab-test` when tuning prompt variants.
