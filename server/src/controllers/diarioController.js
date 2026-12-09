// Controller do diário de classe: turmas do professor, chamada, aulas ministradas,
// planos de aula, lançamento de notas e médias da turma.
import { z } from 'zod';
import { db } from '../config/database.js';
import { bimestreDaData, calendario, hoje } from '../config/calendario.js';
import { ProfessorResponsavelModelo, PlanoAulaModelo, AulaModelo, FrequenciaModelo, AtividadeModelo } from '../models/DiarioModels.js';
import { TurmaModelo } from '../models/EstruturaModels.js';
import { AcessoService } from '../services/AcessoService.js';
import { BoletimService } from '../services/BoletimService.js';
import AppError from '../utils/AppError.js';
import { texto, textoOpcional, id, idOpcional, data, bimestre } from '../utils/validacao.js';

const turmaDisciplina = { turmaId: id, disciplinaId: id };

export const schemas = {
  turmaDisciplina: z.object(turmaDisciplina),
  turmaDisciplinaData: z.object({ ...turmaDisciplina, data }),
  turmaDisciplinaBimestre: z.object({ ...turmaDisciplina, bimestre }),
  filtroHistorico: z.object({ turmaId: idOpcional.optional(), disciplinaId: idOpcional.optional() }),
  chamada: z.object({
    ...turmaDisciplina,
    data,
    qtdAulas: z.coerce.number().int().min(1, 'Mínimo 1 aula').max(10, 'Máximo 10 aulas'),
    faltas: z.array(z.object({ alunoId: id, faltas: z.coerce.number().int().min(0) })),
  }),
  aulaMinistrada: z.object({
    ...turmaDisciplina,
    data,
    tema: texto(150, 'Informe o tema da aula'),
    conteudoMinistrado: texto(5000, 'Descreva o conteúdo ministrado'),
    observacoes: textoOpcional(2000),
    ocorrencias: textoOpcional(2000),
    planoId: idOpcional.optional(),
  }),
  plano: z.object({
    TurmaID: id,
    DisciplinaID: id,
    Data: data,
    AssuntoAula: texto(150, 'Informe o assunto da aula'),
    Objetivos: texto(3000, 'Descreva os objetivos'),
    Conteudo: texto(5000, 'Descreva o conteúdo programático'),
    Metodologia: textoOpcional(3000),
    Recursos: textoOpcional(2000),
    Avaliacao: textoOpcional(2000),
  }),
  filtroPlanos: z.object({ turmaId: idOpcional.optional(), disciplinaId: idOpcional.optional(), de: data.optional(), ate: data.optional() }),
  notas: z.object({
    ...turmaDisciplina,
    bimestre,
    tipo: z.enum(['prova', 'trabalho', 'atividade', 'recuperacao'], { error: 'Escolha o tipo' }),
    descricao: texto(120, 'Dê um nome à avaliação'),
    descricaoOriginal: textoOpcional(120),
    data,
    notas: z
      .array(
        z.object({
          alunoId: id,
          nota: z.preprocess(
            (v) => (v === '' || v === null || v === undefined ? null : typeof v === 'string' ? v.replace(',', '.') : v),
            z.coerce.number({ error: 'Nota inválida' }).min(0, 'A nota vai de 0 a 10').max(10, 'A nota vai de 0 a 10').nullable()
          ),
        })
      )
      .min(1, 'Nenhum aluno na lista'),
  }),
  removerAvaliacao: z.object({ ...turmaDisciplina, bimestre, descricao: texto(120) }),
};

/** Data precisa estar dentro de um bimestre e não pode ser futura (chamada e aula ministrada). */
function exigirDataLetiva(dataAula, { permitirFutura = false } = {}) {
  if (!permitirFutura && dataAula > hoje()) throw new AppError(422, 'Não é possível registrar uma data futura.');
  const bim = bimestreDaData(dataAula);
  if (!bim) throw new AppError(422, 'A data está fora do calendário letivo (férias ou recesso).');
  return bim;
}

async function alunosDaTurma(turmaId) {
  const alunos = await TurmaModelo.alunosAtivos(turmaId);
  return { alunos, ids: new Set(alunos.map((a) => a.AlunoID)) };
}

export const diarioController = {
  calendario(_req, res) {
    res.json({ ...BoletimService.regras(), hoje: hoje(), bimestreAtual: bimestreDaData(hoje()) });
  },

  /** Turmas e disciplinas do professor (ou todas, para a coordenação). */
  async minhasTurmas(req, res) {
    const professorId = req.usuario.perfil === 'professor' ? req.usuario.pessoaId : undefined;
    res.json(await ProfessorResponsavelModelo.vigentes({ professorId }));
  },

  // ---------------- Chamada (Registrar Frequência) ----------------
  async obterChamada(req, res) {
    const { turmaId, disciplinaId, data: dia } = req.filtros;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, turmaId, disciplinaId);
    const [aula, { alunos }] = await Promise.all([AulaModelo.doDia(turmaId, disciplinaId, dia), alunosDaTurma(turmaId)]);
    const faltas = aula ? await FrequenciaModelo.daAula(aula.AulaID) : [];
    res.json({
      aula,
      bimestre: bimestreDaData(dia),
      alunos: alunos.map((a) => ({ ...a, Faltas: faltas.find((f) => f.AlunoID === a.AlunoID)?.Faltas ?? 0 })),
    });
  },

  async salvarChamada(req, res) {
    const { turmaId, disciplinaId, data: dia, qtdAulas, faltas } = req.dados;
    const professorId = await AcessoService.professorDaTurmaDisciplina(req.usuario, turmaId, disciplinaId);
    exigirDataLetiva(dia);
    const { ids } = await alunosDaTurma(turmaId);
    if (!ids.size) throw new AppError(422, 'A turma não tem alunos matriculados.');
    const estranhos = faltas.filter((f) => !ids.has(f.alunoId));
    if (estranhos.length) throw new AppError(400, 'A lista contém alunos que não estão matriculados na turma.');
    const excedidas = faltas.filter((f) => f.faltas > qtdAulas);
    if (excedidas.length) throw new AppError(400, `As faltas de um aluno não podem passar de ${qtdAulas} (quantidade de aulas).`);

    // Quem não veio na lista fica com 0 faltas (presente)
    const registros = [...ids].map((alunoId) => ({ alunoId, faltas: faltas.find((f) => f.alunoId === alunoId)?.faltas ?? 0 }));
    const plano = await PlanoAulaModelo.doDia(turmaId, disciplinaId, dia);
    const aulaId = await db.transaction(async (ex) => {
      const existente = await AulaModelo.doDia(turmaId, disciplinaId, dia, ex);
      const idAula = await AulaModelo.salvarDoDia(
        {
          TurmaID: turmaId, DisciplinaID: disciplinaId, DataAula: dia, QtdAulas: qtdAulas, ChamadaFeita: 1,
          ProfessorID: existente?.ProfessorID ?? professorId, PlanoID: existente?.PlanoID ?? plano?.PlanoID ?? null,
        },
        ex
      );
      await FrequenciaModelo.salvarDaAula(idAula, registros, ex);
      return idAula;
    });
    const totalFaltas = registros.reduce((s, r) => s + r.faltas, 0);
    res.json({ aulaId, mensagem: `Chamada salva: ${registros.length} alunos, ${totalFaltas} falta(s).` });
  },

  // ---------------- Aulas ministradas ----------------
  /** Aula já registrada no dia e o plano daquele dia, para sugerir o conteúdo. */
  async sugestaoAula(req, res) {
    const { turmaId, disciplinaId, data: dia } = req.filtros;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, turmaId, disciplinaId);
    const [aula, plano] = await Promise.all([AulaModelo.doDia(turmaId, disciplinaId, dia), PlanoAulaModelo.doDia(turmaId, disciplinaId, dia)]);
    res.json({ aula, plano, bimestre: bimestreDaData(dia) });
  },

  async registrarAula(req, res) {
    const d = req.dados;
    const professorId = await AcessoService.professorDaTurmaDisciplina(req.usuario, d.turmaId, d.disciplinaId);
    exigirDataLetiva(d.data);
    if (d.planoId) {
      const plano = await PlanoAulaModelo.buscarPorId(d.planoId);
      if (!plano || plano.TurmaID !== d.turmaId || plano.DisciplinaID !== d.disciplinaId) throw new AppError(400, 'Plano de aula inválido para esta turma.');
    }
    const existente = await AulaModelo.doDia(d.turmaId, d.disciplinaId, d.data);
    const aulaId = await AulaModelo.salvarDoDia({
      TurmaID: d.turmaId, DisciplinaID: d.disciplinaId, DataAula: d.data, Tema: d.tema, ConteudoMinistrado: d.conteudoMinistrado,
      Observacoes: d.observacoes, Ocorrencias: d.ocorrencias, PlanoID: d.planoId ?? existente?.PlanoID ?? null, AulaDada: 1,
      ProfessorID: existente?.ProfessorID ?? professorId,
    });
    res.json({ aulaId, mensagem: existente?.AulaDada ? 'Registro da aula atualizado.' : 'Aula registrada.' });
  },

  async historicoAulas(req, res) {
    const filtros = { ...req.filtros };
    if (req.usuario.perfil === 'professor') filtros.professorId = req.usuario.pessoaId;
    res.json(await AulaModelo.historico(filtros));
  },

  // ---------------- Planos de aula ----------------
  async listarPlanos(req, res) {
    const filtros = { ...req.filtros };
    if (req.usuario.perfil === 'professor') filtros.professorId = req.usuario.pessoaId;
    res.json(await PlanoAulaModelo.listarDetalhado(filtros));
  },

  async criarPlano(req, res) {
    const d = req.dados;
    const professorId = await AcessoService.professorDaTurmaDisciplina(req.usuario, d.TurmaID, d.DisciplinaID);
    const bim = exigirDataLetiva(d.Data, { permitirFutura: true });
    const id = await PlanoAulaModelo.criar({ ...d, ProfessorID: professorId, Bimestre: bim });
    res.status(201).json(await PlanoAulaModelo.buscarDetalhado(id));
  },

  async atualizarPlano(req, res) {
    const plano = await PlanoAulaModelo.buscarPorId(req.params.id);
    if (!plano) throw AppError.naoEncontrado('Plano de aula');
    if (req.usuario.perfil === 'professor' && plano.ProfessorID !== req.usuario.pessoaId) throw AppError.proibido('Este plano é de outro professor.');
    const d = req.dados;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, d.TurmaID, d.DisciplinaID);
    const bim = exigirDataLetiva(d.Data, { permitirFutura: true });
    await PlanoAulaModelo.atualizar(plano.PlanoID, { ...d, Bimestre: bim });
    res.json(await PlanoAulaModelo.buscarDetalhado(plano.PlanoID));
  },

  async removerPlano(req, res) {
    const plano = await PlanoAulaModelo.buscarPorId(req.params.id);
    if (!plano) throw AppError.naoEncontrado('Plano de aula');
    if (req.usuario.perfil === 'professor' && plano.ProfessorID !== req.usuario.pessoaId) throw AppError.proibido('Este plano é de outro professor.');
    await PlanoAulaModelo.remover(plano.PlanoID);
    res.status(204).end();
  },

  // ---------------- Notas (Registrar Notas) ----------------
  async obterNotas(req, res) {
    const { turmaId, disciplinaId, bimestre: bim } = req.filtros;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, turmaId, disciplinaId);
    const [avaliacoes, notas, { alunos }] = await Promise.all([
      AtividadeModelo.avaliacoes({ turmaId, disciplinaId, bimestre: bim }),
      AtividadeModelo.notas({ turmaId, disciplinaId, bimestre: bim }),
      alunosDaTurma(turmaId),
    ]);
    res.json({
      avaliacoes,
      alunos: alunos.map((a) => ({
        ...a,
        notas: Object.fromEntries(notas.filter((n) => n.AlunoID === a.AlunoID).map((n) => [n.Descricao, Number(n.Nota)])),
      })),
    });
  },

  async salvarNotas(req, res) {
    const d = req.dados;
    const professorId = await AcessoService.professorDaTurmaDisciplina(req.usuario, d.turmaId, d.disciplinaId);
    const b = calendario.bimestres[d.bimestre - 1];
    if (d.data < b.inicio || d.data > b.fim) throw new AppError(422, `A data da avaliação deve estar no ${d.bimestre}º bimestre (${b.inicio} a ${b.fim}).`);
    if (d.data > hoje()) throw new AppError(422, 'A data da avaliação não pode ser futura.');
    const { ids } = await alunosDaTurma(d.turmaId);
    if (d.notas.some((n) => !ids.has(n.alunoId))) throw new AppError(400, 'A lista contém alunos que não estão matriculados na turma.');
    await db.transaction((ex) => AtividadeModelo.salvarAvaliacao({ ...d, professorId }, ex));
    const lancadas = d.notas.filter((n) => n.nota !== null).length;
    res.json({ mensagem: `Notas salvas: ${lancadas} de ${d.notas.length} alunos.` });
  },

  async removerAvaliacao(req, res) {
    const d = req.dados;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, d.turmaId, d.disciplinaId);
    const n = await AtividadeModelo.removerAvaliacao(d);
    if (!n) throw AppError.naoEncontrado('Avaliação');
    res.status(204).end();
  },

  /** Médias, frequência e situação de cada aluno da turma na disciplina. */
  async boletimTurma(req, res) {
    const { turmaId, disciplinaId } = req.filtros;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, turmaId, disciplinaId);
    res.json(await BoletimService.daTurma(turmaId, disciplinaId));
  },
};
