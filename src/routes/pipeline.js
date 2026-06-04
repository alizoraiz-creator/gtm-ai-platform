import { Router } from 'express';
import { runPipeline } from '../pipeline/orchestrator.js';
import { listTemplates, getTemplate } from '../pipeline/templates.js';
import { AppError } from '../utils/errors.js';

const router = Router();

router.get('/templates', (_req, res) => {
  res.json({ templates: listTemplates() });
});

router.get('/templates/:id', (req, res, next) => {
  try {
    const template = getTemplate(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json({ template });
  } catch (err) {
    next(err);
  }
});

router.post('/run', async (req, res, next) => {
  try {
    const { templateId, accounts, promptVariant, skipEnrichment } = req.body;
    const result = await runPipeline({
      templateId,
      accounts,
      promptVariant,
      skipEnrichment: Boolean(skipEnrichment),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/run/:templateId', async (req, res, next) => {
  try {
    const result = await runPipeline({
      templateId: req.params.templateId,
      accounts: req.body.accounts,
      promptVariant: req.body.promptVariant,
      skipEnrichment: Boolean(req.body.skipEnrichment),
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
