// Controller de autenticação: login, logout, sessão atual e troca de senha.
import { z } from 'zod';
import { AuthService } from '../services/AuthService.js';
import { COOKIE_SESSAO, gerarToken, opcoesCookie } from '../middlewares/auth.js';
import { senha } from '../utils/validacao.js';

export const schemas = {
  login: z.object({
    login: z.string({ error: 'Informe o usuário' }).trim().min(1, 'Informe o usuário').max(60),
    senha: z.string({ error: 'Informe a senha' }).min(1, 'Informe a senha').max(72),
  }),
  trocarSenha: z
    .object({
      senhaAtual: z.string().min(1, 'Informe a senha atual'),
      novaSenha: senha,
      confirmacao: z.string(),
    })
    .refine((d) => d.novaSenha === d.confirmacao, { message: 'As senhas não conferem', path: ['confirmacao'] }),
};

export const authController = {
  async login(req, res) {
    const usuario = await AuthService.login(req.dados.login, req.dados.senha);
    res.cookie(COOKIE_SESSAO, gerarToken(usuario), opcoesCookie());
    res.json({ usuario });
  },

  logout(_req, res) {
    const { maxAge, ...opcoes } = opcoesCookie();
    res.clearCookie(COOKIE_SESSAO, opcoes);
    res.status(204).end();
  },

  me(req, res) {
    res.json({ usuario: req.usuario });
  },

  async trocarSenha(req, res) {
    await AuthService.trocarSenha(req.usuario, req.dados.senhaAtual, req.dados.novaSenha);
    res.json({ mensagem: 'Senha alterada com sucesso.' });
  },
};
