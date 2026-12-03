import express from 'express';

const app = express();
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

const port = Number(process.env.PORT ?? 3333);
app.listen(port, () => console.info(`API ouvindo na porta ${port}`));
