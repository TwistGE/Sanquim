// Padrão Chain of Responsibility: cada middleware trata uma parte do pedido e passa adiante (next).
// autenticar -> permitir(perfis) -> validar(schema) -> controller
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UsuarioModelo } from '../models/PessoaModels.js';
import { UsuarioFactory } from '../patterns/UsuarioFactory.js';
import AppError from '../utils/AppError.js';

export const COOKIE_SESSAO = 'sanquim_sessao';

export function gerarToken(usuario) {
  return jwt.sign({ sub: usuario.id, perfil: usuario.perfil }, env.jwtSecret, { expiresIn: `${env.sessaoHoras}h` });
}

export function opcoesCookie() {
  return {
    httpOnly: true, // o JavaScript da página não consegue ler o token
    sameSite: 'lax',
    secure: env.producao,
    maxAge: env.sessaoHoras * 3600 * 1000,
    path: '/',
  };
}

/** Lê o cookie de sessão, confere o token e carrega o usuário do banco. */
export async function autenticar(req, _res, next) {
  const token = req.cookies?.[COOKIE_SESSAO];
  if (!token) throw new AppError(401, 'Faça login para continuar.');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(401, 'Sua sessão expirou. Faça login novamente.');
  }
  const linha = await UsuarioModelo.buscarSessao(payload.sub);
  if (!linha || linha.Status !== 'ativo') throw new AppError(401, 'Acesso bloqueado. Procure a secretaria.');
  req.usuario = UsuarioFactory.criar(linha);
  next();
}

/** Libera a rota só para os perfis informados. */
export function permitir(...perfis) {
  return (req, _res, next) => {
    if (!perfis.includes(req.usuario?.perfil)) throw AppError.proibido();
    next();
  };
}

/** Enquanto a senha provisória não for trocada, só as rotas de conta ficam liberadas. */
export function exigirSenhaDefinitiva(req, _res, next) {
  if (req.usuario?.trocarSenha) throw new AppError(428, 'Troque sua senha provisória para continuar.');
  next();
}
