// Configuração lida das variáveis de ambiente (arquivo server/.env).
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const producao = process.env.NODE_ENV === 'production';

if (producao && !process.env.JWT_SECRET) {
  throw new Error('Defina JWT_SECRET no ambiente de produção.');
}

export const env = {
  producao,
  porta: Number(process.env.PORT || 3001),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sanquim',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-sanquim-troque-este-segredo',
  sessaoHoras: Number(process.env.SESSAO_HORAS || 8),
  uploadDir: resolve(raiz, process.env.UPLOAD_DIR || 'uploads'),
  uploadMaxMb: Number(process.env.UPLOAD_MAX_MB || 5),
  clientDist: resolve(raiz, '../client/dist'),
  // Estratégia de média (padrão Strategy): aritmetica | ponderada | recuperacao
  mediaEstrategia: process.env.MEDIA_ESTRATEGIA || 'recuperacao',
};
