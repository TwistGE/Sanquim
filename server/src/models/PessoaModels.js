// Models de pessoas e acesso: Alunos, Professores, Coordenadores e Usuarios.
import BaseModel from './BaseModel.js';
import { db } from '../config/database.js';

const camposPessoa = ['Nome', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Email', 'Telefone', 'Status'];

class AlunoModel extends BaseModel {
  constructor() {
    super('Alunos', 'AlunoID', ['RA', 'DataNascimento', 'NomeResponsavel', 'TelefoneResponsavel', ...camposPessoa]);
  }

  listarDetalhado({ busca, status } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (busca) {
      filtros.push('(a.Nome LIKE ? OR a.RA LIKE ? OR a.Cpf LIKE ?)');
      params.push(`%${busca}%`, `%${busca}%`, `%${busca.replace(/\D/g, '') || busca}%`);
    }
    if (status) { filtros.push('a.Status = ?'); params.push(status); }
    return ex.query(
      `SELECT a.*, t.Nome AS Turma, c.Nome AS Curso, m.MatriculaID, u.UsuarioID, u.Login
         FROM Alunos a
         LEFT JOIN Matriculas m ON m.AlunoID = a.AlunoID AND m.Status = 'ativa'
         LEFT JOIN Turmas t ON t.TurmaID = m.TurmaID
         LEFT JOIN Cursos c ON c.CursoID = m.CursoID
         LEFT JOIN Usuarios u ON u.AlunoID = a.AlunoID
        ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
        ORDER BY a.Nome`,
      params
    );
  }

  async buscarPorCpf(cpf, ex = db) {
    const [a] = await ex.query('SELECT * FROM Alunos WHERE Cpf = ?', [cpf]);
    return a ?? null;
  }

  /** Próximo RA no formato AAAA + sequência de 4 dígitos. */
  async proximoRA(ano, ex = db) {
    const [{ ultimo }] = await ex.query('SELECT MAX(RA) AS ultimo FROM Alunos WHERE RA LIKE ?', [`${ano}%`]);
    const seq = ultimo ? Number(String(ultimo).slice(4)) + 1 : 1;
    return `${ano}${String(seq).padStart(4, '0')}`;
  }
}

class ProfessorModel extends BaseModel {
  constructor() {
    super('Professores', 'ProfessorID', camposPessoa);
  }

  listarDetalhado({ busca } = {}, ex = db) {
    return ex.query(
      `SELECT p.*, u.UsuarioID, u.Login,
              (SELECT COUNT(*) FROM ProfessorResponsavel pr WHERE pr.ProfessorID = p.ProfessorID
                  AND (pr.PeriodoFinal IS NULL OR pr.PeriodoFinal >= CURDATE())) AS QtdAtribuicoes
         FROM Professores p LEFT JOIN Usuarios u ON u.ProfessorID = p.ProfessorID
        ${busca ? 'WHERE p.Nome LIKE ? OR p.Cpf LIKE ?' : ''}
        ORDER BY p.Nome`,
      busca ? [`%${busca}%`, `%${busca}%`] : []
    );
  }
}

class CoordenadorModel extends BaseModel {
  constructor() {
    super('Coordenadores', 'CoordenadorID', ['Nome', 'Email']);
  }
}

class UsuarioModel extends BaseModel {
  constructor() {
    super('Usuarios', 'UsuarioID', ['Login', 'SenhaHash', 'Perfil', 'AlunoID', 'ProfessorID', 'CoordenadorID', 'Status', 'TrocarSenha', 'UltimoAcesso']);
  }

  #selectSessao = `
    SELECT u.*, COALESCE(a.Nome, p.Nome, c.Nome) AS Nome, COALESCE(a.Email, p.Email, c.Email) AS Email,
           a.Status AS StatusAluno
      FROM Usuarios u
      LEFT JOIN Alunos a ON a.AlunoID = u.AlunoID
      LEFT JOIN Professores p ON p.ProfessorID = u.ProfessorID
      LEFT JOIN Coordenadores c ON c.CoordenadorID = u.CoordenadorID`;

  async buscarPorLogin(login, ex = db) {
    const [u] = await ex.query(`${this.#selectSessao} WHERE u.Login = ?`, [login]);
    return u ?? null;
  }

  async buscarSessao(id, ex = db) {
    const [u] = await ex.query(`${this.#selectSessao} WHERE u.UsuarioID = ?`, [id]);
    return u ?? null;
  }

  listarDetalhado({ busca, perfil } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (perfil) { filtros.push('u.Perfil = ?'); params.push(perfil); }
    if (busca) {
      filtros.push('(u.Login LIKE ? OR COALESCE(a.Nome, p.Nome, c.Nome) LIKE ?)');
      params.push(`%${busca}%`, `%${busca}%`);
    }
    return ex.query(
      `SELECT u.UsuarioID, u.Login, u.Perfil, u.Status, u.TrocarSenha, u.UltimoAcesso, u.CriadoEm,
              COALESCE(a.Nome, p.Nome, c.Nome) AS Nome
         FROM Usuarios u
         LEFT JOIN Alunos a ON a.AlunoID = u.AlunoID
         LEFT JOIN Professores p ON p.ProfessorID = u.ProfessorID
         LEFT JOIN Coordenadores c ON c.CoordenadorID = u.CoordenadorID
        ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
        ORDER BY u.Perfil, Nome`,
      params
    );
  }

  /** Pessoas que ainda não têm login, para o formulário de novo usuário. */
  pessoasSemLogin(ex = db) {
    return ex.query(
      `SELECT 'aluno' AS Perfil, a.AlunoID AS PessoaID, a.Nome, a.RA AS Sugestao FROM Alunos a
        WHERE a.Status = 'ativo' AND NOT EXISTS (SELECT 1 FROM Usuarios u WHERE u.AlunoID = a.AlunoID)
       UNION ALL
       SELECT 'professor', p.ProfessorID, p.Nome, NULL FROM Professores p
        WHERE p.Status = 'ativo' AND NOT EXISTS (SELECT 1 FROM Usuarios u WHERE u.ProfessorID = p.ProfessorID)
       ORDER BY Perfil, Nome`
    );
  }
}

export const AlunoModelo = new AlunoModel();
export const ProfessorModelo = new ProfessorModel();
export const CoordenadorModelo = new CoordenadorModel();
export const UsuarioModelo = new UsuarioModel();
