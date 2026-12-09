import { criarApp } from './app.js';
import { env } from './config/env.js';
import { db } from './config/database.js';

const app = criarApp();

try {
  await db.query('SELECT 1');
  console.log(`[banco] conectado em ${env.db.host}:${env.db.port}/${env.db.database}`);
} catch (erro) {
  console.warn(`[banco] não foi possível conectar (${erro.code ?? erro.message}). Ligue o MySQL e rode "npm run db:setup".`);
}

app.listen(env.porta, () => {
  console.log(`[api] ClassLogs rodando em http://localhost:${env.porta}`);
});
