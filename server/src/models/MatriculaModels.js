// Models de matrícula: Matriculas, PreMatriculas e Documentos.
import BaseModel from './BaseModel.js';
import { db } from '../config/database.js';

class MatriculaModel extends BaseModel {
  constructor() {
    super('Matriculas', 'MatriculaID', [
      'NumeroMatricula', 'AlunoID', 'CursoID', 'TurmaID', 'DataMatricula', 'Status',
      'DataCancelamento', 'MotivoCancelamento', 'PreMatriculaID',
    ]);
  }

  #select = `
    SELECT m.*, a.Nome AS Aluno, a.RA, a.Cpf, c.Nome AS Curso, t.Nome AS Turma, p.Nome AS Periodo
      FROM Matriculas m
      JOIN Alunos a ON a.AlunoID = m.AlunoID
      JOIN Cursos c ON c.CursoID = m.CursoID
      JOIN Turmas t ON t.TurmaID = m.TurmaID
      JOIN Periodos p ON p.PeriodoID = t.PeriodoID`;

  listarDetalhado({ status, turmaId, alunoId, busca } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (alunoId) { filtros.push('m.AlunoID = ?'); params.push(alunoId); }
    if (status) { filtros.push('m.Status = ?'); params.push(status); }
    if (turmaId) { filtros.push('m.TurmaID = ?'); params.push(turmaId); }
    if (busca) {
      filtros.push('(a.Nome LIKE ? OR a.RA LIKE ? OR m.NumeroMatricula LIKE ?)');
      params.push(`%${busca}%`, `%${busca}%`, `%${busca}%`);
    }
    return ex.query(`${this.#select} ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''} ORDER BY a.Nome`, params);
  }

  async buscarDetalhado(id, ex = db) {
    const [m] = await ex.query(`${this.#select} WHERE m.MatriculaID = ?`, [id]);
    return m ?? null;
  }

  async ativaDoAluno(alunoId, ex = db) {
    const [m] = await ex.query(`${this.#select} WHERE m.AlunoID = ? AND m.Status = 'ativa' ORDER BY m.DataMatricula DESC LIMIT 1`, [alunoId]);
    return m ?? null;
  }

  async proximoNumero(ano, ex = db) {
    const [{ ultimo }] = await ex.query('SELECT MAX(NumeroMatricula) AS ultimo FROM Matriculas WHERE NumeroMatricula LIKE ?', [`M${ano}-%`]);
    const seq = ultimo ? Number(ultimo.split('-')[1]) + 1 : 1;
    return `M${ano}-${String(seq).padStart(4, '0')}`;
  }
}

class PreMatriculaModel extends BaseModel {
  constructor() {
    super('PreMatriculas', 'PreMatriculaID', [
      'Protocolo', 'Nome', 'DataNascimento', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Telefone', 'Email',
      'NomeResponsavel', 'TelefoneResponsavel', 'EscolaOrigem', 'SerieDesejada', 'CursoID', 'PeriodoID', 'Status',
      'Justificativa', 'DataAnalise', 'AnalisadoPor', 'AlunoID',
    ]);
  }

  #select = `
    SELECT pm.*, c.Nome AS Curso, p.Nome AS Periodo,
           (SELECT COUNT(*) FROM Documentos d WHERE d.PreMatriculaID = pm.PreMatriculaID) AS QtdDocumentos
      FROM PreMatriculas pm
      JOIN Cursos c ON c.CursoID = pm.CursoID
      LEFT JOIN Periodos p ON p.PeriodoID = pm.PeriodoID`;

  listarDetalhado({ status } = {}, ex = db) {
    return ex.query(
      `${this.#select} ${status ? 'WHERE pm.Status = ?' : ''}
       ORDER BY FIELD(pm.Status, 'pendente', 'lista_espera', 'complemento', 'aprovada', 'recusada'), pm.DataSolicitacao`,
      status ? [status] : []
    );
  }

  async buscarDetalhado(id, ex = db) {
    const [pm] = await ex.query(`${this.#select} WHERE pm.PreMatriculaID = ?`, [id]);
    return pm ?? null;
  }

  async buscarPorProtocolo(protocolo, ex = db) {
    const [pm] = await ex.query(`${this.#select} WHERE pm.Protocolo = ?`, [protocolo]);
    return pm ?? null;
  }

  /** Já existe pré-matrícula em andamento para o CPF? */
  async emAndamentoPorCpf(cpf, ex = db) {
    const [pm] = await ex.query(
      "SELECT Protocolo FROM PreMatriculas WHERE Cpf = ? AND Status IN ('pendente','complemento','lista_espera')",
      [cpf]
    );
    return pm ?? null;
  }

  async contarPorStatus(ex = db) {
    return ex.query('SELECT Status, COUNT(*) AS total FROM PreMatriculas GROUP BY Status');
  }
}

class DocumentoModel extends BaseModel {
  constructor() {
    super('Documentos', 'DocumentoID', ['PreMatriculaID', 'TipoDocumento', 'NomeArquivo', 'CaminhoArquivo', 'Tamanho']);
  }

  daPreMatricula(preMatriculaId, ex = db) {
    return ex.query(
      'SELECT DocumentoID, TipoDocumento, NomeArquivo, Tamanho, EnviadoEm FROM Documentos WHERE PreMatriculaID = ? ORDER BY EnviadoEm',
      [preMatriculaId]
    );
  }
}

export const MatriculaModelo = new MatriculaModel();
export const PreMatriculaModelo = new PreMatriculaModel();
export const DocumentoModelo = new DocumentoModel();
