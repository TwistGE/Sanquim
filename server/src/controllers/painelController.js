// Controller dos painéis iniciais (secretaria, professor, aluno) e das telas do aluno.
import { db } from '../config/database.js';
import { hoje, bimestreDaData } from '../config/calendario.js';
import { ProfessorResponsavelModelo, PlanoAulaModelo, FrequenciaModelo } from '../models/DiarioModels.js';
import { TurmaModelo } from '../models/EstruturaModels.js';
import { PreMatriculaModelo, MatriculaModelo } from '../models/MatriculaModels.js';
import { MensagemModelo } from '../models/ComunicacaoModels.js';
import { AlunoModelo } from '../models/PessoaModels.js';
import { BoletimService } from '../services/BoletimService.js';
import AppError from '../utils/AppError.js';

/** Aulas planejadas que já passaram e ainda não têm chamada ou conteúdo registrado. */
function pendenciasDiario(professorId) {
  return db.query(
    `SELECT pl.PlanoID, pl.Data, pl.AssuntoAula, pl.TurmaID, pl.DisciplinaID, t.Nome AS Turma, d.Nome AS Disciplina, p.Nome AS Professor,
            COALESCE(au.ChamadaFeita, 0) AS ChamadaFeita, COALESCE(au.AulaDada, 0) AS AulaDada
       FROM PlanoDeAula pl
       JOIN Turmas t ON t.TurmaID = pl.TurmaID
       JOIN Disciplinas d ON d.DisciplinaID = pl.DisciplinaID
       JOIN Professores p ON p.ProfessorID = pl.ProfessorID
       LEFT JOIN Aulas au ON au.TurmaID = pl.TurmaID AND au.DisciplinaID = pl.DisciplinaID AND au.DataAula = pl.Data
      WHERE pl.Data < CURDATE() AND (au.AulaID IS NULL OR au.ChamadaFeita = 0 OR au.AulaDada = 0)
        ${professorId ? 'AND pl.ProfessorID = ?' : ''}
      ORDER BY pl.Data DESC LIMIT 20`,
    professorId ? [professorId] : []
  );
}

export const painelController = {
  async secretaria(_req, res) {
    const [[totais], turmas, preStatus, pendentes, mensagens, pendencias] = await Promise.all([
      db.query(`SELECT
          (SELECT COUNT(*) FROM Alunos WHERE Status = 'ativo') AS alunos,
          (SELECT COUNT(*) FROM Professores WHERE Status = 'ativo') AS professores,
          (SELECT COUNT(*) FROM Turmas WHERE Status = 'ativa') AS turmas,
          (SELECT COUNT(*) FROM Matriculas WHERE Status = 'ativa') AS matriculas,
          (SELECT COUNT(*) FROM Mensagens WHERE Status = 'aberta') AS mensagensAbertas`),
      TurmaModelo.listarDetalhado({ somenteAtivas: true }),
      PreMatriculaModelo.contarPorStatus(),
      PreMatriculaModelo.listarDetalhado({ status: 'pendente' }),
      MensagemModelo.listarDetalhado({ status: 'aberta' }),
      pendenciasDiario(),
    ]);
    res.json({
      totais,
      preMatriculas: Object.fromEntries(preStatus.map((s) => [s.Status, s.total])),
      turmas,
      preMatriculasPendentes: pendentes.slice(0, 5),
      mensagensAbertas: mensagens.slice(0, 5),
      pendenciasDiario: pendencias,
      hoje: hoje(),
      bimestreAtual: bimestreDaData(hoje()),
    });
  },

  async professor(req, res) {
    const professorId = req.usuario.pessoaId;
    const [turmas, proximas, pendencias, mensagens] = await Promise.all([
      ProfessorResponsavelModelo.vigentes({ professorId }),
      PlanoAulaModelo.proximos({ professorId, limite: 6 }),
      pendenciasDiario(professorId),
      MensagemModelo.listarDetalhado({ remetenteId: req.usuario.id }),
    ]);
    res.json({ turmas, proximasAulas: proximas, pendencias, mensagens: mensagens.slice(0, 3), hoje: hoje(), bimestreAtual: bimestreDaData(hoje()) });
  },

  // ---------------- Aluno ----------------
  async aluno(req, res) {
    const alunoId = req.usuario.pessoaId;
    const [aluno, matricula] = await Promise.all([AlunoModelo.buscarPorId(alunoId), MatriculaModelo.ativaDoAluno(alunoId)]);
    if (!matricula) throw new AppError(404, 'Você não possui matrícula ativa. Procure a secretaria.');
    const [proximas, boletim] = await Promise.all([PlanoAulaModelo.proximos({ turmaId: matricula.TurmaID, limite: 8 }), BoletimService.doAluno(alunoId)]);
    const aulas = boletim.disciplinas.reduce((s, d) => s + d.aulasDadas, 0);
    const faltas = boletim.disciplinas.reduce((s, d) => s + d.faltas, 0);
    const medias = boletim.disciplinas.map((d) => d.mediaFinal).filter((m) => m !== null);
    res.json({
      aluno,
      matricula,
      proximasAulas: proximas.map(({ PlanoID, Data, AssuntoAula, Disciplina, Professor }) => ({ PlanoID, Data, AssuntoAula, Disciplina, Professor })),
      resumo: {
        frequencia: aulas ? Math.round(((aulas - faltas) / aulas) * 1000) / 10 : null,
        faltas,
        mediaGeral: medias.length ? Math.round((medias.reduce((s, m) => s + m, 0) / medias.length) * 10) / 10 : null,
        disciplinasEmAlerta: boletim.disciplinas.filter((d) => d.situacao.alerta).map((d) => d.disciplina),
      },
      bimestreAtual: bimestreDaData(hoje()),
    });
  },

  async alunoDisciplinas(req, res) {
    const matricula = await MatriculaModelo.ativaDoAluno(req.usuario.pessoaId);
    if (!matricula) throw AppError.naoEncontrado('Matrícula ativa');
    const [boletim, proximos] = await Promise.all([
      BoletimService.doAluno(req.usuario.pessoaId),
      PlanoAulaModelo.proximos({ turmaId: matricula.TurmaID, limite: 50 }),
    ]);
    res.json(
      boletim.disciplinas.map((d) => ({
        disciplinaId: d.disciplinaId,
        disciplina: d.disciplina,
        professor: d.professor,
        cargaHoraria: d.cargaHoraria,
        proximaAula: proximos.find((p) => p.DisciplinaID === d.disciplinaId) ?? null,
      }))
    );
  },

  async alunoBoletim(req, res) {
    res.json(await BoletimService.doAluno(req.usuario.pessoaId));
  },

  async alunoFaltas(req, res) {
    const boletim = await BoletimService.doAluno(req.usuario.pessoaId);
    const detalhes = await FrequenciaModelo.faltasDoAluno(req.usuario.pessoaId);
    res.json({
      regras: boletim.regras,
      disciplinas: boletim.disciplinas.map(({ disciplinaId, disciplina, aulasDadas, faltas, frequencia, cargaHoraria }) => ({
        disciplinaId, disciplina, aulasDadas, faltas, frequencia, cargaHoraria,
        faltasPermitidas: Math.floor(cargaHoraria * (1 - boletim.regras.frequenciaMinima / 100)),
      })),
      detalhes,
    });
  },
};
