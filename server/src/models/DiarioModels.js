// Models do diário de classe: ProfessorResponsavel, PlanoDeAula, Aulas, Frequencia e Atividades (notas).
import BaseModel from './BaseModel.js';
import { db } from '../config/database.js';

class ProfessorResponsavelModel extends BaseModel {
  constructor() {
    super('ProfessorResponsavel', 'ID', ['ProfessorID', 'DisciplinaID', 'TurmaID', 'PeriodoInicial', 'PeriodoFinal']);
  }

  #select = `
    SELECT pr.*, t.Nome AS Turma, t.AnoLetivo, d.Nome AS Disciplina, p.Nome AS Professor, c.Nome AS Curso, pe.Nome AS Periodo,
           (SELECT COUNT(*) FROM Matriculas m WHERE m.TurmaID = pr.TurmaID AND m.Status = 'ativa') AS QtdAlunos
      FROM ProfessorResponsavel pr
      JOIN Turmas t ON t.TurmaID = pr.TurmaID
      JOIN Cursos c ON c.CursoID = t.CursoID
      JOIN Periodos pe ON pe.PeriodoID = t.PeriodoID
      JOIN Disciplinas d ON d.DisciplinaID = pr.DisciplinaID
      JOIN Professores p ON p.ProfessorID = pr.ProfessorID`;

  /** Turmas e disciplinas vigentes. Sem professorId traz todas (visão da coordenação). */
  vigentes({ professorId, turmaId } = {}, ex = db) {
    const filtros = ["t.Status = 'ativa'", '(pr.PeriodoFinal IS NULL OR pr.PeriodoFinal >= CURDATE())'];
    const params = [];
    if (professorId) { filtros.push('pr.ProfessorID = ?'); params.push(professorId); }
    if (turmaId) { filtros.push('pr.TurmaID = ?'); params.push(turmaId); }
    return ex.query(`${this.#select} WHERE ${filtros.join(' AND ')} ORDER BY t.Nome, d.Nome`, params);
  }

  daTurma(turmaId, ex = db) {
    return ex.query(`${this.#select} WHERE pr.TurmaID = ? ORDER BY d.Nome, pr.PeriodoInicial DESC`, [turmaId]);
  }

  /** Professor responsável hoje pela disciplina na turma. */
  async responsavel(turmaId, disciplinaId, ex = db) {
    const [r] = await ex.query(
      `${this.#select} WHERE pr.TurmaID = ? AND pr.DisciplinaID = ?
          AND pr.PeriodoInicial <= CURDATE() AND (pr.PeriodoFinal IS NULL OR pr.PeriodoFinal >= CURDATE())
        ORDER BY pr.PeriodoInicial DESC LIMIT 1`,
      [turmaId, disciplinaId]
    );
    return r ?? null;
  }
}

class PlanoAulaModel extends BaseModel {
  constructor() {
    super('PlanoDeAula', 'PlanoID', [
      'DisciplinaID', 'TurmaID', 'ProfessorID', 'Data', 'Bimestre', 'AssuntoAula', 'Objetivos', 'Conteudo', 'Metodologia', 'Recursos', 'Avaliacao',
    ]);
  }

  #select = `
    SELECT pl.*, t.Nome AS Turma, d.Nome AS Disciplina, p.Nome AS Professor,
           (SELECT a.AulaDada FROM Aulas a WHERE a.TurmaID = pl.TurmaID AND a.DisciplinaID = pl.DisciplinaID AND a.DataAula = pl.Data) AS AulaDada
      FROM PlanoDeAula pl
      JOIN Turmas t ON t.TurmaID = pl.TurmaID
      JOIN Disciplinas d ON d.DisciplinaID = pl.DisciplinaID
      JOIN Professores p ON p.ProfessorID = pl.ProfessorID`;

  listarDetalhado({ turmaId, disciplinaId, professorId, de, ate } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (turmaId) { filtros.push('pl.TurmaID = ?'); params.push(turmaId); }
    if (disciplinaId) { filtros.push('pl.DisciplinaID = ?'); params.push(disciplinaId); }
    if (professorId) { filtros.push('pl.ProfessorID = ?'); params.push(professorId); }
    if (de) { filtros.push('pl.Data >= ?'); params.push(de); }
    if (ate) { filtros.push('pl.Data <= ?'); params.push(ate); }
    return ex.query(`${this.#select} ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''} ORDER BY pl.Data DESC, t.Nome`, params);
  }

  async buscarDetalhado(id, ex = db) {
    const [p] = await ex.query(`${this.#select} WHERE pl.PlanoID = ?`, [id]);
    return p ?? null;
  }

  async doDia(turmaId, disciplinaId, data, ex = db) {
    const [p] = await ex.query(`${this.#select} WHERE pl.TurmaID = ? AND pl.DisciplinaID = ? AND pl.Data = ? LIMIT 1`, [turmaId, disciplinaId, data]);
    return p ?? null;
  }

  /** Próximas aulas planejadas (painel do aluno e do professor). */
  proximos({ turmaId, professorId, limite = 8 }, ex = db) {
    const filtros = ['pl.Data >= CURDATE()'];
    const params = [];
    if (turmaId) { filtros.push('pl.TurmaID = ?'); params.push(turmaId); }
    if (professorId) { filtros.push('pl.ProfessorID = ?'); params.push(professorId); }
    params.push(limite);
    return ex.query(`${this.#select} WHERE ${filtros.join(' AND ')} ORDER BY pl.Data, d.Nome LIMIT ?`, params);
  }
}

class AulaModel extends BaseModel {
  constructor() {
    super('Aulas', 'AulaID', [
      'TurmaID', 'DisciplinaID', 'ProfessorID', 'PlanoID', 'DataAula', 'QtdAulas', 'Tema', 'ConteudoMinistrado',
      'Observacoes', 'Ocorrencias', 'AulaDada', 'ChamadaFeita',
    ]);
  }

  #select = `
    SELECT au.*, t.Nome AS Turma, d.Nome AS Disciplina, p.Nome AS Professor, pl.AssuntoAula AS AssuntoPlanejado,
           (SELECT COALESCE(SUM(f.Faltas), 0) FROM Frequencia f WHERE f.AulaID = au.AulaID) AS TotalFaltas
      FROM Aulas au
      JOIN Turmas t ON t.TurmaID = au.TurmaID
      JOIN Disciplinas d ON d.DisciplinaID = au.DisciplinaID
      JOIN Professores p ON p.ProfessorID = au.ProfessorID
      LEFT JOIN PlanoDeAula pl ON pl.PlanoID = au.PlanoID`;

  async doDia(turmaId, disciplinaId, data, ex = db) {
    const [a] = await ex.query(`${this.#select} WHERE au.TurmaID = ? AND au.DisciplinaID = ? AND au.DataAula = ?`, [turmaId, disciplinaId, data]);
    return a ?? null;
  }

  historico({ turmaId, disciplinaId, professorId, limite = 200 } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (turmaId) { filtros.push('au.TurmaID = ?'); params.push(turmaId); }
    if (disciplinaId) { filtros.push('au.DisciplinaID = ?'); params.push(disciplinaId); }
    if (professorId) { filtros.push('au.ProfessorID = ?'); params.push(professorId); }
    params.push(limite);
    return ex.query(
      `${this.#select} ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''} ORDER BY au.DataAula DESC, t.Nome LIMIT ?`,
      params
    );
  }

  /** Cria a aula do dia ou atualiza a existente (chamada e registro de conteúdo usam a mesma linha). */
  async salvarDoDia(dados, ex = db) {
    const existente = await this.doDia(dados.TurmaID, dados.DisciplinaID, dados.DataAula, ex);
    if (existente) {
      await this.atualizar(existente.AulaID, dados, ex);
      return existente.AulaID;
    }
    return this.criar(dados, ex);
  }
}

class FrequenciaModel extends BaseModel {
  constructor() {
    super('Frequencia', 'FrequenciaID', ['AulaID', 'AlunoID', 'Faltas']);
  }

  daAula(aulaId, ex = db) {
    return ex.query('SELECT AlunoID, Faltas FROM Frequencia WHERE AulaID = ?', [aulaId]);
  }

  async salvarDaAula(aulaId, registros, ex = db) {
    if (!registros.length) return;
    await ex.query(
      `INSERT INTO Frequencia (AulaID, AlunoID, Faltas) VALUES ?
       ON DUPLICATE KEY UPDATE Faltas = VALUES(Faltas)`,
      [registros.map((r) => [aulaId, r.alunoId, r.faltas])]
    );
  }

  /** Total de aulas dadas e faltas por aluno e disciplina. */
  resumo({ turmaId, disciplinaId, alunoId } = {}, ex = db) {
    const filtros = ['au.ChamadaFeita = 1'];
    const params = [];
    if (turmaId) { filtros.push('au.TurmaID = ?'); params.push(turmaId); }
    if (disciplinaId) { filtros.push('au.DisciplinaID = ?'); params.push(disciplinaId); }
    if (alunoId) { filtros.push('f.AlunoID = ?'); params.push(alunoId); }
    return ex.query(
      `SELECT f.AlunoID, au.DisciplinaID, SUM(au.QtdAulas) AS AulasDadas, SUM(f.Faltas) AS Faltas
         FROM Frequencia f JOIN Aulas au ON au.AulaID = f.AulaID
        WHERE ${filtros.join(' AND ')}
        GROUP BY f.AlunoID, au.DisciplinaID`,
      params
    );
  }

  /** Aulas em que o aluno teve falta (tela "Faltas" do aluno). */
  faltasDoAluno(alunoId, ex = db) {
    return ex.query(
      `SELECT au.DataAula, au.QtdAulas, au.Tema, d.Nome AS Disciplina, f.Faltas
         FROM Frequencia f JOIN Aulas au ON au.AulaID = f.AulaID JOIN Disciplinas d ON d.DisciplinaID = au.DisciplinaID
        WHERE f.AlunoID = ? AND f.Faltas > 0
        ORDER BY au.DataAula DESC`,
      [alunoId]
    );
  }
}

class AtividadeModel extends BaseModel {
  constructor() {
    super('Atividades', 'AtividadeID', ['DisciplinaID', 'TurmaID', 'ProfessorID', 'AlunoID', 'Bimestre', 'Tipo', 'Descricao', 'Nota', 'Data']);
  }

  /** Avaliações (agrupadas) lançadas numa turma/disciplina/bimestre. */
  avaliacoes({ turmaId, disciplinaId, bimestre }, ex = db) {
    return ex.query(
      `SELECT Descricao, Tipo, MIN(Data) AS Data, COUNT(*) AS QtdNotas, ROUND(AVG(Nota), 1) AS MediaTurma
         FROM Atividades WHERE TurmaID = ? AND DisciplinaID = ? AND Bimestre = ?
        GROUP BY Descricao, Tipo ORDER BY Data`,
      [turmaId, disciplinaId, bimestre]
    );
  }

  notas({ turmaId, disciplinaId, alunoId, bimestre }, ex = db) {
    const filtros = [];
    const params = [];
    if (turmaId) { filtros.push('at.TurmaID = ?'); params.push(turmaId); }
    if (disciplinaId) { filtros.push('at.DisciplinaID = ?'); params.push(disciplinaId); }
    if (alunoId) { filtros.push('at.AlunoID = ?'); params.push(alunoId); }
    if (bimestre) { filtros.push('at.Bimestre = ?'); params.push(bimestre); }
    return ex.query(
      `SELECT at.*, d.Nome AS Disciplina FROM Atividades at JOIN Disciplinas d ON d.DisciplinaID = at.DisciplinaID
        WHERE ${filtros.join(' AND ')} ORDER BY at.Bimestre, at.Data`,
      params
    );
  }

  async salvarAvaliacao({ turmaId, disciplinaId, professorId, bimestre, tipo, descricao, data, notas, descricaoOriginal }, ex = db) {
    if (descricaoOriginal && descricaoOriginal !== descricao) {
      await ex.query('UPDATE Atividades SET Descricao = ? WHERE TurmaID = ? AND DisciplinaID = ? AND Bimestre = ? AND Descricao = ?',
        [descricao, turmaId, disciplinaId, bimestre, descricaoOriginal]);
    }
    const comNota = notas.filter((n) => n.nota !== null);
    const semNota = notas.filter((n) => n.nota === null).map((n) => n.alunoId);
    if (comNota.length) {
      await ex.query(
        `INSERT INTO Atividades (DisciplinaID, TurmaID, ProfessorID, AlunoID, Bimestre, Tipo, Descricao, Nota, Data) VALUES ?
         ON DUPLICATE KEY UPDATE Nota = VALUES(Nota), Tipo = VALUES(Tipo), Data = VALUES(Data), ProfessorID = VALUES(ProfessorID)`,
        [comNota.map((n) => [disciplinaId, turmaId, professorId, n.alunoId, bimestre, tipo, descricao, n.nota, data])]
      );
    }
    if (semNota.length) {
      await ex.query('DELETE FROM Atividades WHERE TurmaID = ? AND DisciplinaID = ? AND Bimestre = ? AND Descricao = ? AND AlunoID IN (?)',
        [turmaId, disciplinaId, bimestre, descricao, semNota]);
    }
  }

  async removerAvaliacao({ turmaId, disciplinaId, bimestre, descricao }, ex = db) {
    const r = await ex.query('DELETE FROM Atividades WHERE TurmaID = ? AND DisciplinaID = ? AND Bimestre = ? AND Descricao = ?',
      [turmaId, disciplinaId, bimestre, descricao]);
    return r.affectedRows;
  }
}

export const ProfessorResponsavelModelo = new ProfessorResponsavelModel();
export const PlanoAulaModelo = new PlanoAulaModel();
export const AulaModelo = new AulaModel();
export const FrequenciaModelo = new FrequenciaModel();
export const AtividadeModelo = new AtividadeModel();
