import { Router } from 'express';
import { routeEnrichment, healthCheckAll, TIER_ROUTING } from '../mcp/router.js';

const router = Router();

router.get('/routing', (_req, res) => {
  res.json({ tierRouting: TIER_ROUTING });
});

router.get('/health', async (_req, res, next) => {
  try {
    const checks = await healthCheckAll();
    res.json({ integrations: checks });
  } catch (err) {
    next(err);
  }
});

router.post('/enrich', async (req, res, next) => {
  try {
    const { account, tier } = req.body;
    if (!account?.companyName) {
      return res.status(400).json({ error: 'account.companyName is required' });
    }
    const result = await routeEnrichment(account, tier || 'Warm');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
