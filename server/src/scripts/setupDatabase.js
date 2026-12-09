// Cria o banco do zero (schema.sql), carrega os dados de exemplo (seed.sql)
// e copia os arquivos de exemplo para a pasta de uploads.
// ATENÇÃO: apaga o banco "sanquim" existente.  Uso: npm run db:setup  (ou --sem-seed)
import mysql from 'mysql2/promise';
import { readFileSync, readdirSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';

const pastaBanco = resolve(dirname(fileURLToPath(import.meta.url)), '../../../database');
const semSeed = process.argv.includes('--sem-seed');

const conexao = await mysql.createConnection({
  host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password,
  multipleStatements: true, charset: 'utf8mb4',
});

const ler = (arq) => readFileSync(join(pastaBanco, arq), 'utf8').replaceAll(/(DROP DATABASE IF EXISTS|CREATE DATABASE|USE) sanquim\b/g, `$1 \`${env.db.database}\``);

try {
  console.log(`Criando o banco "${env.db.database}"...`);
  await conexao.query(ler('schema.sql'));
  if (!semSeed) {
    console.log('Carregando dados de exemplo...');
    await conexao.query(ler('seed.sql'));
    const origem = join(pastaBanco, 'seed-files');
    mkdirSync(env.uploadDir, { recursive: true });
    if (existsSync(origem)) for (const f of readdirSync(origem)) copyFileSync(join(origem, f), join(env.uploadDir, f));
  }
  console.log('Pronto! Banco configurado.');
} catch (erro) {
  console.error('Falha ao configurar o banco:', erro.message);
  process.exitCode = 1;
} finally {
  await conexao.end();
}
