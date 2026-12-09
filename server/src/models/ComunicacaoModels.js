// Models de comunicação: Materiais didáticos e Mensagens (fale com a secretaria).
import BaseModel from './BaseModel.js';
import { db } from '../config/database.js';

class MaterialModel extends BaseModel {
  constructor() {
    super('Materiais', 'MaterialID', ['TurmaID', 'DisciplinaID', 'Titulo', 'Descricao', 'NomeArquivo', 'CaminhoArquivo', 'Tamanho', 'EnviadoPor']);
  }

  /** turmaIds: limita às turmas visíveis para o usuário (null = todas). */
  listarDetalhado({ turmaIds = null, turmaId, disciplinaId } = {}, ex = db) {
    if (Array.isArray(turmaIds) && !turmaIds.length) return [];
    const filtros = [];
    const params = [];
    if (turmaIds) { filtros.push('m.TurmaID IN (?)'); params.push(turmaIds); }
    if (turmaId) { filtros.push('m.TurmaID = ?'); params.push(turmaId); }
    if (disciplinaId) { filtros.push('m.DisciplinaID = ?'); params.push(disciplinaId); }
    return ex.query(
      `SELECT m.MaterialID, m.TurmaID, m.DisciplinaID, m.Titulo, m.Descricao, m.NomeArquivo, m.Tamanho, m.CriadoEm, m.EnviadoPor,
              t.Nome AS Turma, d.Nome AS Disciplina, COALESCE(p.Nome, c.Nome) AS Autor
         FROM Materiais m
         JOIN Turmas t ON t.TurmaID = m.TurmaID
         JOIN Disciplinas d ON d.DisciplinaID = m.DisciplinaID
         JOIN Usuarios u ON u.UsuarioID = m.EnviadoPor
         LEFT JOIN Professores p ON p.ProfessorID = u.ProfessorID
         LEFT JOIN Coordenadores c ON c.CoordenadorID = u.CoordenadorID
        ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
        ORDER BY m.CriadoEm DESC`,
      params
    );
  }
}

class MensagemModel extends BaseModel {
  constructor() {
    super('Mensagens', 'MensagemID', [
      'RemetenteID', 'Topico', 'Assunto', 'Conteudo', 'NomeArquivo', 'CaminhoArquivo', 'Status', 'Resposta', 'RespondidoPor', 'RespondidoEm',
    ]);
  }

  listarDetalhado({ remetenteId, status } = {}, ex = db) {
    const filtros = [];
    const params = [];
    if (remetenteId) { filtros.push('m.RemetenteID = ?'); params.push(remetenteId); }
    if (status) { filtros.push('m.Status = ?'); params.push(status); }
    return ex.query(
      `SELECT m.MensagemID, m.RemetenteID, m.Topico, m.Assunto, m.Conteudo, m.NomeArquivo, m.Status, m.Resposta,
              m.CriadoEm, m.RespondidoEm, u.Login, u.Perfil,
              COALESCE(a.Nome, p.Nome) AS Remetente, t.Nome AS Turma, rc.Nome AS RespondidoPorNome
         FROM Mensagens m
         JOIN Usuarios u ON u.UsuarioID = m.RemetenteID
         LEFT JOIN Alunos a ON a.AlunoID = u.AlunoID
         LEFT JOIN Professores p ON p.ProfessorID = u.ProfessorID
         LEFT JOIN Matriculas mt ON mt.AlunoID = a.AlunoID AND mt.Status = 'ativa'
         LEFT JOIN Turmas t ON t.TurmaID = mt.TurmaID
         LEFT JOIN Usuarios ur ON ur.UsuarioID = m.RespondidoPor
         LEFT JOIN Coordenadores rc ON rc.CoordenadorID = ur.CoordenadorID
        ${filtros.length ? 'WHERE ' + filtros.join(' AND ') : ''}
        ORDER BY m.Status = 'respondida', m.CriadoEm DESC`,
      params
    );
  }
}

export const MaterialModelo = new MaterialModel();
export const MensagemModelo = new MensagemModel();
