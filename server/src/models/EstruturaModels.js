// Models da estrutura acadêmica: Periodos, Cursos, Disciplinas e Turmas.
import BaseModel from './BaseModel.js';
import { db } from '../config/database.js';

class PeriodoModel extends BaseModel {
  constructor() {
    super('Periodos', 'PeriodoID', ['Nome']);
  }
}

class CursoModel extends BaseModel {
  constructor() {
    super('Cursos', 'CursoID', ['Nome', 'CargaHoraria', 'Status', 'Descricao', 'PeriodoID']);
  }

  listarDetalhado({ somenteAtivos = false } = {}, ex = db) {
    return ex.query(
      `SELECT c.*, p.Nome AS Periodo,
              (SELECT COUNT(*) FROM Disciplinas d WHERE d.CursoID = c.CursoID) AS QtdDisciplinas,
              (SELECT COUNT(*) FROM Turmas t WHERE t.CursoID = c.CursoID) AS QtdTurmas
         FROM Cursos c LEFT JOIN Periodos p ON p.PeriodoID = c.PeriodoID
        ${somenteAtivos ? "WHERE c.Status = 'ativo'" : ''}
        ORDER BY c.Nome`
    );
  }
}

class DisciplinaModel extends BaseModel {
  constructor() {
    super('Disciplinas', 'DisciplinaID', ['Nome', 'CursoID', 'CargaHoraria', 'Status']);
  }

  listarDetalhado({ cursoId } = {}, ex = db) {
    return ex.query(
      `SELECT d.*, c.Nome AS Curso
         FROM Disciplinas d JOIN Cursos c ON c.CursoID = d.CursoID
        ${cursoId ? 'WHERE d.CursoID = ?' : ''}
        ORDER BY c.Nome, d.Nome`,
      cursoId ? [cursoId] : []
    );
  }
}

class TurmaModel extends BaseModel {
  constructor() {
    super('Turmas', 'TurmaID', ['Nome', 'CursoID', 'PeriodoID', 'AnoLetivo', 'Vagas', 'Status']);
  }

  listarDetalhado({ cursoId, somenteAtivas } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (cursoId) { filtros.push('t.CursoID = ?'); params.push(cursoId); }
    if (somenteAtivas) filtros.push("t.Status = 'ativa'");
    return ex.query(
      `SELECT t.*, c.Nome AS Curso, p.Nome AS Periodo,
              (SELECT COUNT(*) FROM Matriculas m WHERE m.TurmaID = t.TurmaID AND m.Status = 'ativa') AS Matriculados
         FROM Turmas t
         JOIN Cursos c ON c.CursoID = t.CursoID
         JOIN Periodos p ON p.PeriodoID = t.PeriodoID
        ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
        ORDER BY t.AnoLetivo DESC, t.Nome`,
      params
    );
  }

  async buscarDetalhado(id, ex = db) {
    const [t] = await ex.query(
      `SELECT t.*, c.Nome AS Curso, p.Nome AS Periodo,
              (SELECT COUNT(*) FROM Matriculas m WHERE m.TurmaID = t.TurmaID AND m.Status = 'ativa') AS Matriculados
         FROM Turmas t JOIN Cursos c ON c.CursoID = t.CursoID JOIN Periodos p ON p.PeriodoID = t.PeriodoID
        WHERE t.TurmaID = ?`,
      [id]
    );
    return t ?? null;
  }

  /** Alunos com matrícula ativa na turma, em ordem alfabética (caso de uso Registrar Frequência). */
  alunosAtivos(turmaId, ex = db) {
    return ex.query(
      `SELECT a.AlunoID, a.RA, a.Nome, a.Email, a.Telefone, m.MatriculaID, m.NumeroMatricula
         FROM Matriculas m JOIN Alunos a ON a.AlunoID = m.AlunoID
        WHERE m.TurmaID = ? AND m.Status = 'ativa'
        ORDER BY a.Nome`,
      [turmaId]
    );
  }

  /** Conta matrículas ativas travando a turma (evita passar do limite de vagas em pedidos simultâneos). */
  async ocupacaoComTrava(turmaId, ex) {
    const [t] = await ex.query('SELECT TurmaID, Vagas, Status, CursoID FROM Turmas WHERE TurmaID = ? FOR UPDATE', [turmaId]);
    if (!t) return null;
    const [{ total }] = await ex.query("SELECT COUNT(*) AS total FROM Matriculas WHERE TurmaID = ? AND Status = 'ativa'", [turmaId]);
    return { ...t, ocupadas: total, livres: t.Vagas - total };
  }
}

export const PeriodoModelo = new PeriodoModel();
export const CursoModelo = new CursoModel();
export const DisciplinaModelo = new DisciplinaModel();
export const TurmaModelo = new TurmaModel();
