// Controller de pessoas e acessos: alunos, professores e usuários (logins).
import { z } from 'zod';
import { db } from '../config/database.js';
import { AlunoModelo, ProfessorModelo, UsuarioModelo, CoordenadorModelo } from '../models/PessoaModels.js';
import { MatriculaModelo } from '../models/MatriculaModels.js';
import { AuthService } from '../services/AuthService.js';
import AppError from '../utils/AppError.js';
import {
  texto, textoOpcional, cpf, telefone, cep, emailOpcional, data, id, senha,
} from '../utils/validacao.js';

const pessoa = {
  Nome: texto(120),
  Cpf: cpf,
  Rg: textoOpcional(15),
  Endereco: textoOpcional(150),
  Bairro: textoOpcional(80),
  Cidade: textoOpcional(80),
  Cep: cep,
  Email: emailOpcional,
  Telefone: telefone,
};

export const schemas = {
  aluno: z.object({
    ...pessoa,
    DataNascimento: data,
    NomeResponsavel: textoOpcional(120),
    TelefoneResponsavel: telefone,
  }),
  professor: z.object({ ...pessoa, Status: z.enum(['ativo', 'inativo']).default('ativo') }),
  busca: z.object({
    busca: z.string().trim().max(60).optional(),
    status: z.enum(['ativo', 'inativo']).optional(),
    perfil: z.enum(['aluno', 'professor', 'coordenador']).optional(),
  }),
  novoUsuario: z.discriminatedUnion('perfil', [
    z.object({ perfil: z.literal('aluno'), pessoaId: id, login: texto(60), senha: senha.optional() }),
    z.object({ perfil: z.literal('professor'), pessoaId: id, login: texto(60), senha: senha.optional() }),
    z.object({
      perfil: z.literal('coordenador'), nome: texto(120), email: emailOpcional, login: texto(60), senha: senha.optional(),
    }),
  ]),
  status: z.object({ status: z.enum(['ativo', 'bloqueado']) }),
  redefinir: z.object({ novaSenha: senha.optional().or(z.literal('').transform(() => undefined)) }),
};

const exigir = (registro, oQue) => {
  if (!registro) throw AppError.naoEncontrado(oQue);
  return registro;
};

export const pessoaController = {
  // ---------- Alunos ----------
  async listarAlunos(req, res) {
    res.json(await AlunoModelo.listarDetalhado(req.filtros));
  },
  async detalharAluno(req, res) {
    const aluno = exigir(await AlunoModelo.buscarPorId(req.params.id), 'Aluno');
    const matriculas = await MatriculaModelo.listarDetalhado({ alunoId: aluno.AlunoID });
    res.json({ ...aluno, matriculas });
  },
  async atualizarAluno(req, res) {
    exigir(await AlunoModelo.buscarPorId(req.params.id), 'Aluno');
    await AlunoModelo.atualizar(req.params.id, req.dados);
    res.json(await AlunoModelo.buscarPorId(req.params.id));
  },

  // ---------- Professores ----------
  async listarProfessores(req, res) {
    res.json(await ProfessorModelo.listarDetalhado(req.filtros));
  },
  /** Cadastra o professor e já cria o login (nome.sobrenome) com senha provisória. */
  async criarProfessor(req, res) {
    const resultado = await db.transaction(async (ex) => {
      const professorId = await ProfessorModelo.criar(req.dados, ex);
      const partes = req.dados.Nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, '').split(/\s+/);
      let login = `${partes[0]}.${partes.at(-1)}`;
      const [usado] = await ex.query('SELECT 1 FROM Usuarios WHERE Login = ?', [login]);
      if (usado) login = `${login}${professorId}`;
      const acesso = await AuthService.criarLogin({ perfil: 'professor', pessoaId: professorId, login }, ex);
      return { professorId, acesso };
    });
    res.status(201).json(resultado);
  },
  async atualizarProfessor(req, res) {
    exigir(await ProfessorModelo.buscarPorId(req.params.id), 'Professor');
    await ProfessorModelo.atualizar(req.params.id, req.dados);
    if (req.dados.Status === 'inativo') {
      await db.query("UPDATE Usuarios SET Status = 'bloqueado' WHERE ProfessorID = ?", [req.params.id]);
    }
    res.json(await ProfessorModelo.buscarPorId(req.params.id));
  },

  // ---------- Usuários ----------
  async listarUsuarios(req, res) {
    res.json(await UsuarioModelo.listarDetalhado(req.filtros));
  },
  async pessoasSemLogin(_req, res) {
    res.json(await UsuarioModelo.pessoasSemLogin());
  },
  async criarUsuario(req, res) {
    const d = req.dados;
    const resultado = await db.transaction(async (ex) => {
      let pessoaId = d.pessoaId;
      if (d.perfil === 'coordenador') pessoaId = await CoordenadorModelo.criar({ Nome: d.nome, Email: d.email }, ex);
      else {
        const modelo = d.perfil === 'aluno' ? AlunoModelo : ProfessorModelo;
        exigir(await modelo.buscarPorId(pessoaId, ex), d.perfil === 'aluno' ? 'Aluno' : 'Professor');
      }
      return AuthService.criarLogin({ perfil: d.perfil, pessoaId, login: d.login, senha: d.senha }, ex);
    });
    res.status(201).json(resultado);
  },
  async alterarStatusUsuario(req, res) {
    exigir(await UsuarioModelo.buscarPorId(req.params.id), 'Usuário');
    if (Number(req.params.id) === req.usuario.id) throw new AppError(400, 'Você não pode bloquear o próprio acesso.');
    await UsuarioModelo.atualizar(req.params.id, { Status: req.dados.status });
    res.json({ status: req.dados.status });
  },
  /** A secretaria redefine a senha: gera (ou define) uma senha provisória e o usuário troca no próximo login. */
  async redefinirSenha(req, res) {
    res.json(await AuthService.redefinirSenha(Number(req.params.id), req.dados.novaSenha));
  },
};
