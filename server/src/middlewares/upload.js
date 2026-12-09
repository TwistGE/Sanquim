// Upload de arquivos (documentos da pré-matrícula, materiais didáticos, anexos de mensagens).
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync, unlink } from 'node:fs';
import { extname, join, basename } from 'node:path';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';

mkdirSync(env.uploadDir, { recursive: true });

const extensoes = {
  documentos: ['.pdf', '.jpg', '.jpeg', '.png'],
  materiais: ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.zip', '.jpg', '.jpeg', '.png'],
};

function criarUpload(tipo) {
  return multer({
    storage: multer.diskStorage({
      destination: env.uploadDir,
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: env.uploadMaxMb * 1024 * 1024, files: 6 },
    fileFilter: (_req, file, cb) => {
      // multer entrega o nome em latin1; converte para manter acentos
      file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
      const ext = extname(file.originalname).toLowerCase();
      if (!extensoes[tipo].includes(ext)) {
        return cb(new AppError(400, `Formato não suportado (${ext || 'sem extensão'}). Use: ${extensoes[tipo].join(', ')}.`));
      }
      cb(null, true);
    },
  });
}

export const uploadDocumentos = criarUpload('documentos');
export const uploadMateriais = criarUpload('materiais');

/** Apaga arquivos enviados quando o pedido falha depois do upload. */
export function descartarArquivos(req) {
  const arquivos = req.file ? [req.file] : Object.values(req.files ?? {}).flat();
  for (const f of arquivos) unlink(f.path, () => {});
}

export function caminhoDoArquivo(nomeGravado) {
  return join(env.uploadDir, basename(nomeGravado));
}
