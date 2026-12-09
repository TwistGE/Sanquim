// Monta a aplicação Express (separado de server.js para poder testar sem abrir porta).
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { env } from './config/env.js';
import rotas from './routes/index.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

export function criarApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: env.producao ? undefined : false }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api', rotas);
  app.use('/api', rotaNaoEncontrada);

  // Em produção o próprio Node entrega o React compilado (client/dist)
  if (existsSync(env.clientDist)) {
    app.use(express.static(env.clientDist, { index: false, maxAge: '1h' }));
    app.get('/{*caminho}', (_req, res) => res.sendFile(join(env.clientDist, 'index.html')));
  }

  app.use(tratarErros);
  return app;
}
