import { Router } from 'express';
import { promptLibrary } from '../services/promptLibrary.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const prompts = await promptLibrary.list();
    res.json({ prompts });
  } catch (err) {
    next(err);
  }
});

router.get('/ab-test/results', async (req, res, next) => {
  try {
    const results = await promptLibrary.getAbTestResults({
      promptId: req.query.promptId,
      limit: parseInt(req.query.limit || '50', 10),
    });
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

router.post('/ab-test', async (req, res, next) => {
  try {
    const result = await promptLibrary.runAbTest(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const prompt = await promptLibrary.get(req.params.id);
    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    res.json({ prompt });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const prompt = await promptLibrary.update(req.params.id, req.body);
    res.json({ prompt });
  } catch (err) {
    next(err);
  }
});

export default router;
