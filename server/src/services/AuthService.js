// Regras de acesso: login, troca de senha e redefinição de senha pela secretaria.
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { UsuarioModelo } from '../models/PessoaModels.js';
import { UsuarioFactory } from '../patterns/UsuarioFactory.js';
import AppError from '../utils/AppError.js';
import { db } from '../config/database.js';

const CUSTO_BCRYPT = 10;
const HASH_FALSO = bcrypt.hashSync('usuario-inexistente', CUSTO_BCRYPT);

export const AuthService = {
  hash(senha) {
    return bcrypt.hash(senha, CUSTO_BCRYPT);
  },

  /** Senha provisória fácil de ditar (sem 0/O, 1/l/I). */
  gerarSenhaProvisoria() {
    const letras = 'abcdefghjkmnpqrstuvwxyz';
    const numeros = '23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += letras[randomInt(letras.length)];
    for (let i = 0; i < 4; i++) s += numeros[randomInt(numeros.length)];
    return s;
  },

  async login(login, senha) {
    const linha = await UsuarioModelo.buscarPorLogin(login.trim());
    // Mesmo tempo de resposta e mesma mensagem para usuário inexistente ou senha errada
    const ok = await bcrypt.compare(senha, linha?.SenhaHash ?? HASH_FALSO);
    if (!linha || !ok) throw new AppError(401, 'Usuário ou senha inválidos.');
    if (linha.Status !== 'ativo') throw new AppError(403, 'Seu acesso está bloqueado. Procure a secretaria.');
    if (linha.Perfil === 'aluno' && linha.StatusAluno !== 'ativo') {
      throw new AppError(403, 'Matrícula inativa. Procure a secretaria.');
    }
    await UsuarioModelo.atualizar(linha.UsuarioID, { UltimoAcesso: new Date() });
    return UsuarioFactory.criar(linha);
  },

  async conferirSenha(usuarioId, senha) {
    const linha = await UsuarioModelo.buscarPorId(usuarioId);
    return Boolean(linha) && bcrypt.compare(senha, linha.SenhaHash);
  },

  async trocarSenha(usuario, senhaAtual, novaSenha) {
    if (!(await this.conferirSenha(usuario.id, senhaAtual))) throw new AppError(400, 'A senha atual está incorreta.');
    if (senhaAtual === novaSenha) throw new AppError(400, 'A nova senha precisa ser diferente da atual.');
    await UsuarioModelo.atualizar(usuario.id, { SenhaHash: await this.hash(novaSenha), TrocarSenha: 0 });
  },

  /** A secretaria define uma senha provisória; o usuário troca no próximo login. */
  async redefinirSenha(usuarioId, novaSenha) {
    const alvo = await UsuarioModelo.buscarPorId(usuarioId);
    if (!alvo) throw AppError.naoEncontrado('Usuário');
    const senha = novaSenha || this.gerarSenhaProvisoria();
    await UsuarioModelo.atualizar(usuarioId, { SenhaHash: await this.hash(senha), TrocarSenha: 1 });
    return { login: alvo.Login, senhaProvisoria: senha };
  },

  /** Cria o login de uma pessoa (aluno, professor ou coordenador) com senha provisória. */
  async criarLogin({ perfil, pessoaId, login, senha }, ex = db) {
    const coluna = UsuarioFactory.colunaPessoa(perfil);
    if (!coluna) throw new AppError(400, 'Perfil inválido.');
    const [existe] = await ex.query(`SELECT UsuarioID FROM Usuarios WHERE ${coluna} = ?`, [pessoaId]);
    if (existe) throw AppError.conflito('Esta pessoa já possui login.');
    const [loginUsado] = await ex.query('SELECT UsuarioID FROM Usuarios WHERE Login = ?', [login]);
    if (loginUsado) throw AppError.conflito(`O login "${login}" já está em uso.`);
    const senhaProvisoria = senha || this.gerarSenhaProvisoria();
    const id = await UsuarioModelo.criar(
      { Login: login, SenhaHash: await this.hash(senhaProvisoria), Perfil: perfil, [coluna]: pessoaId, TrocarSenha: 1 },
      ex
    );
    return { usuarioId: id, login, senhaProvisoria };
  },
};
