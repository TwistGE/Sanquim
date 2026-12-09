// Último elo da cadeia: transforma qualquer erro em uma resposta JSON clara para a View.
import { ZodError } from 'zod';
import multer from 'multer';
import AppError from '../utils/AppError.js';
import { env } from '../config/env.js';
import { descartarArquivos } from './upload.js';

export function rotaNaoEncontrada(_req, _res, next) {
  next(new AppError(404, 'Rota não encontrada.'));
}

// eslint-disable-next-line no-unused-vars
export function tratarErros(erro, req, res, _next) {
  descartarArquivos(req);

  if (erro instanceof ZodError) {
    const campos = {};
    for (const issue of erro.issues) {
      const chave = issue.path.join('.') || '_';
      campos[chave] ??= issue.message;
    }
    return res.status(400).json({ erro: 'Confira os campos destacados.', campos });
  }
  if (erro instanceof AppError) {
    return res.status(erro.status).json({ erro: erro.message, ...(erro.detalhes ? { detalhes: erro.detalhes } : {}) });
  }
  if (erro instanceof multer.MulterError) {
    const msg = erro.code === 'LIMIT_FILE_SIZE' ? `Arquivo maior que ${env.uploadMaxMb} MB.` : 'Falha no envio do arquivo.';
    return res.status(400).json({ erro: msg });
  }
  if (erro?.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido.' });
  }
  if (erro?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ erro: 'Já existe um registro com esses dados (valor duplicado).' });
  }
  if (erro?.code === 'ER_ROW_IS_REFERENCED_2' || erro?.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ erro: 'Não é possível excluir: este registro está em uso. Prefira inativá-lo.' });
  }
  if (erro?.code === 'ECONNREFUSED' || erro?.code === 'ER_ACCESS_DENIED_ERROR' || erro?.code === 'ER_BAD_DB_ERROR') {
    console.error('[banco]', erro.message);
    return res.status(503).json({ erro: 'Banco de dados indisponível. Verifique se o MySQL está ligado.' });
  }

  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor.' });
}
