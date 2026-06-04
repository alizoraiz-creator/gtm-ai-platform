import { Router } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { config } from '../config/index.js';
import { listTemplates } from '../pipeline/templates.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const templates = listTemplates();
    const playbooks = await Promise.all(
      templates.map(async (t) => {
        const docPath = path.join(config.paths.root, 'docs', 'playbooks', `${t.id}.md`);
        let content = '';
        try {
          content = await fs.readFile(docPath, 'utf-8');
        } catch {
          content = `# ${t.name}\n\n${t.description}\n\n_Playbook file not found — see docs/playbooks/_`;
        }
        return { id: t.id, name: t.name, markdown: content };
      })
    );
    res.json({ playbooks });
  } catch (err) {
    next(err);
  }
});

router.get('/:templateId', async (req, res, next) => {
  try {
    const docPath = path.join(
      config.paths.root,
      'docs',
      'playbooks',
      `${req.params.templateId}.md`
    );
    const content = await fs.readFile(docPath, 'utf-8');
    res.type('text/markdown').send(content);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return res.status(404).json({ error: 'Playbook not found' });
    }
    next(err);
  }
});

router.get('/:templateId/n8n', async (req, res, next) => {
  try {
    const workflowPath = path.join(
      config.paths.workflows,
      `n8n-${req.params.templateId}.json`
    );
    const raw = await fs.readFile(workflowPath, 'utf-8');
    res.json(JSON.parse(raw));
  } catch (err) {
    if (err.code === 'ENOENT') {
      return res.status(404).json({ error: 'n8n workflow export not found' });
    }
    next(err);
  }
});

export default router;
