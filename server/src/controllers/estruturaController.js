// Controller da estrutura acadêmica: períodos, cursos, disciplinas, turmas e atribuição de professores.
import { z } from 'zod';
import { PeriodoModelo, CursoModelo, DisciplinaModelo, TurmaModelo } from '../models/EstruturaModels.js';
import { ProfessorResponsavelModelo } from '../models/DiarioModels.js';
import { ProfessorModelo } from '../models/PessoaModels.js';
import { calendario } from '../config/calendario.js';
import AppError from '../utils/AppError.js';
import { texto, textoOpcional, id, idOpcional, data, dataOpcional } from '../utils/validacao.js';

export const schemas = {
  curso: z.object({
    Nome: texto(100),
    CargaHoraria: z.coerce.number().int().min(0, 'Carga horária inválida').max(10000),
    Status: z.enum(['ativo', 'inativo']).default('ativo'),
    Descricao: textoOpcional(500),
    PeriodoID: idOpcional,
  }),
  disciplina: z.object({
    Nome: texto(100),
    CursoID: id,
    CargaHoraria: z.coerce.number().int().min(0).max(2000).default(0),
    Status: z.enum(['ativa', 'inativa']).default('ativa'),
  }),
  turma: z.object({
    Nome: texto(60),
    CursoID: id,
    PeriodoID: id,
    AnoLetivo: z.coerce.number().int().min(2000).max(2100).default(calendario.anoLetivo),
    Vagas: z.coerce.number().int().min(1, 'Informe ao menos 1 vaga').max(200),
    Status: z.enum(['ativa', 'encerrada']).default('ativa'),
  }),
  atribuicao: z
    .object({ ProfessorID: id, DisciplinaID: id, PeriodoInicial: data, PeriodoFinal: dataOpcional })
    .refine((d) => !d.PeriodoFinal || d.PeriodoFinal >= d.PeriodoInicial, { message: 'O fim deve ser depois do início', path: ['PeriodoFinal'] }),
  filtroCurso: z.object({ cursoId: idOpcional.optional() }),
};

const exigir = (registro, oQue) => {
  if (!registro) throw AppError.naoEncontrado(oQue);
  return registro;
};

export const estruturaController = {
  async periodos(_req, res) {
    res.json(await PeriodoModelo.listar('PeriodoID'));
  },

  // ---------- Cursos ----------
  async listarCursos(_req, res) {
    res.json(await CursoModelo.listarDetalhado());
  },
  async criarCurso(req, res) {
    const id = await CursoModelo.criar(req.dados);
    res.status(201).json(await CursoModelo.buscarPorId(id));
  },
  async atualizarCurso(req, res) {
    exigir(await CursoModelo.buscarPorId(req.params.id), 'Curso');
    await CursoModelo.atualizar(req.params.id, req.dados);
    res.json(await CursoModelo.buscarPorId(req.params.id));
  },
  async removerCurso(req, res) {
    exigir(await CursoModelo.buscarPorId(req.params.id), 'Curso');
    await CursoModelo.remover(req.params.id);
    res.status(204).end();
  },

  // ---------- Disciplinas ----------
  async listarDisciplinas(req, res) {
    res.json(await DisciplinaModelo.listarDetalhado({ cursoId: req.filtros.cursoId }));
  },
  async criarDisciplina(req, res) {
    exigir(await CursoModelo.buscarPorId(req.dados.CursoID), 'Curso');
    const id = await DisciplinaModelo.criar(req.dados);
    res.status(201).json(await DisciplinaModelo.buscarPorId(id));
  },
  async atualizarDisciplina(req, res) {
    exigir(await DisciplinaModelo.buscarPorId(req.params.id), 'Disciplina');
    await DisciplinaModelo.atualizar(req.params.id, req.dados);
    res.json(await DisciplinaModelo.buscarPorId(req.params.id));
  },
  async removerDisciplina(req, res) {
    exigir(await DisciplinaModelo.buscarPorId(req.params.id), 'Disciplina');
    await DisciplinaModelo.remover(req.params.id);
    res.status(204).end();
  },

  // ---------- Turmas ----------
  async listarTurmas(req, res) {
    res.json(await TurmaModelo.listarDetalhado({ cursoId: req.filtros.cursoId }));
  },
  async detalharTurma(req, res) {
    const turma = exigir(await TurmaModelo.buscarDetalhado(req.params.id), 'Turma');
    const [alunos, professores, disciplinas] = await Promise.all([
      TurmaModelo.alunosAtivos(turma.TurmaID),
      ProfessorResponsavelModelo.daTurma(turma.TurmaID),
      DisciplinaModelo.listarDetalhado({ cursoId: turma.CursoID }),
    ]);
    res.json({ ...turma, alunos, professores, disciplinas });
  },
  async criarTurma(req, res) {
    const id = await TurmaModelo.criar(req.dados);
    res.status(201).json(await TurmaModelo.buscarDetalhado(id));
  },
  async atualizarTurma(req, res) {
    const turma = exigir(await TurmaModelo.buscarDetalhado(req.params.id), 'Turma');
    if (req.dados.Vagas < turma.Matriculados) {
      throw new AppError(400, `A turma já tem ${turma.Matriculados} alunos matriculados; as vagas não podem ficar abaixo disso.`);
    }
    if (req.dados.CursoID !== turma.CursoID && turma.Matriculados > 0) {
      throw AppError.conflito('Não é possível trocar o curso de uma turma com alunos matriculados.');
    }
    await TurmaModelo.atualizar(req.params.id, req.dados);
    res.json(await TurmaModelo.buscarDetalhado(req.params.id));
  },
  async removerTurma(req, res) {
    exigir(await TurmaModelo.buscarPorId(req.params.id), 'Turma');
    await TurmaModelo.remover(req.params.id);
    res.status(204).end();
  },

  // ---------- Professor responsável ----------
  async atribuirProfessor(req, res) {
    const turma = exigir(await TurmaModelo.buscarPorId(req.params.id), 'Turma');
    const disciplina = exigir(await DisciplinaModelo.buscarPorId(req.dados.DisciplinaID), 'Disciplina');
    const professor = exigir(await ProfessorModelo.buscarPorId(req.dados.ProfessorID), 'Professor');
    if (disciplina.CursoID !== turma.CursoID) throw new AppError(422, 'A disciplina não pertence ao curso da turma.');
    if (professor.Status !== 'ativo') throw new AppError(422, 'Este professor está inativo.');
    // Encerra a atribuição anterior da mesma disciplina, se houver
    const anterior = await ProfessorResponsavelModelo.responsavel(turma.TurmaID, disciplina.DisciplinaID);
    if (anterior && anterior.PeriodoInicial < req.dados.PeriodoInicial) {
      const fim = new Date(new Date(req.dados.PeriodoInicial).getTime() - 86400000).toISOString().slice(0, 10);
      await ProfessorResponsavelModelo.atualizar(anterior.ID, { PeriodoFinal: fim });
    } else if (anterior) {
      await ProfessorResponsavelModelo.remover(anterior.ID);
    }
    const novoId = await ProfessorResponsavelModelo.criar({ ...req.dados, TurmaID: turma.TurmaID });
    res.status(201).json({ ID: novoId });
  },
  async removerAtribuicao(req, res) {
    const r = exigir(await ProfessorResponsavelModelo.buscarPorId(req.params.atribuicaoId), 'Atribuição');
    if (r.TurmaID !== Number(req.params.id)) throw AppError.naoEncontrado('Atribuição');
    await ProfessorResponsavelModelo.remover(r.ID);
    res.status(204).end();
  },
};
