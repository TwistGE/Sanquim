// Cálculo de médias, frequência e situação final (usa o padrão Strategy para a média).
import { env } from '../config/env.js';
import { calendario, hoje } from '../config/calendario.js';
import { criarEstrategiaMedia } from '../patterns/mediaStrategy.js';
import { AtividadeModelo, FrequenciaModelo, ProfessorResponsavelModelo } from '../models/DiarioModels.js';
import { DisciplinaModelo, TurmaModelo } from '../models/EstruturaModels.js';
import { MatriculaModelo } from '../models/MatriculaModels.js';
import AppError from '../utils/AppError.js';

const estrategia = criarEstrategiaMedia(env.mediaEstrategia);
const arred = (n) => Math.round(n * 10) / 10;

function anoEncerrado() {
  return hoje() > calendario.bimestres.at(-1).fim;
}

/** Junta notas e faltas de um aluno numa disciplina. */
function calcular(atividades, freq) {
  const bimestres = [1, 2, 3, 4].map((b) => {
    const doBim = atividades.filter((a) => a.Bimestre === b);
    return {
      bimestre: b,
      media: estrategia.calcular(doBim),
      avaliacoes: doBim.map((a) => ({ descricao: a.Descricao, tipo: a.Tipo, nota: Number(a.Nota), data: a.Data })),
    };
  });
  const medias = bimestres.map((b) => b.media).filter((m) => m !== null);
  const mediaFinal = medias.length ? arred(medias.reduce((s, m) => s + m, 0) / medias.length) : null;

  const aulasDadas = Number(freq?.AulasDadas ?? 0);
  const faltas = Number(freq?.Faltas ?? 0);
  const frequencia = aulasDadas ? arred(((aulasDadas - faltas) / aulasDadas) * 100) : null;

  return { bimestres, mediaFinal, aulasDadas, faltas, frequencia, situacao: situacao(mediaFinal, medias.length, frequencia) };
}

export function situacao(mediaFinal, qtdBimestres, frequencia) {
  const { mediaMinima, frequenciaMinima } = calendario.regras;
  const abaixoMedia = mediaFinal !== null && mediaFinal < mediaMinima;
  const abaixoFreq = frequencia !== null && frequencia < frequenciaMinima;
  if (mediaFinal === null) return { codigo: 'sem_notas', rotulo: 'Sem notas', alerta: abaixoFreq };
  if (qtdBimestres < 4 || !anoEncerrado()) {
    return {
      codigo: 'em_andamento',
      rotulo: abaixoMedia || abaixoFreq ? 'Em andamento (atenção)' : 'Em andamento',
      alerta: abaixoMedia || abaixoFreq,
      motivos: [abaixoMedia && 'média abaixo de ' + mediaMinima, abaixoFreq && `frequência abaixo de ${frequenciaMinima}%`].filter(Boolean),
    };
  }
  if (abaixoFreq) return { codigo: 'reprovado_falta', rotulo: 'Reprovado por falta', alerta: true };
  if (abaixoMedia) return { codigo: 'reprovado_nota', rotulo: 'Reprovado por nota', alerta: true };
  return { codigo: 'aprovado', rotulo: 'Aprovado', alerta: false };
}

export const BoletimService = {
  regras() {
    return { ...calendario.regras, estrategiaMedia: estrategia.nome, bimestres: calendario.bimestres, anoLetivo: calendario.anoLetivo };
  },

  /** Boletim completo do aluno (todas as disciplinas do curso). */
  async doAluno(alunoId) {
    const matricula = await MatriculaModelo.ativaDoAluno(alunoId);
    if (!matricula) throw AppError.naoEncontrado('Matrícula ativa');
    const [disciplinas, atribuicoes, atividades, freqs] = await Promise.all([
      DisciplinaModelo.listarDetalhado({ cursoId: matricula.CursoID }),
      ProfessorResponsavelModelo.vigentes({ turmaId: matricula.TurmaID }),
      AtividadeModelo.notas({ turmaId: matricula.TurmaID, alunoId }),
      FrequenciaModelo.resumo({ turmaId: matricula.TurmaID, alunoId }),
    ]);
    const linhas = disciplinas
      .filter((d) => d.Status === 'ativa')
      .map((d) => ({
        disciplinaId: d.DisciplinaID,
        disciplina: d.Nome,
        cargaHoraria: d.CargaHoraria,
        professor: atribuicoes.find((a) => a.DisciplinaID === d.DisciplinaID)?.Professor ?? null,
        ...calcular(
          atividades.filter((a) => a.DisciplinaID === d.DisciplinaID),
          freqs.find((f) => f.DisciplinaID === d.DisciplinaID)
        ),
      }));
    return { matricula, regras: this.regras(), disciplinas: linhas };
  },

  /** Médias e frequência de todos os alunos de uma turma numa disciplina. */
  async daTurma(turmaId, disciplinaId) {
    const [turma, alunos, atividades, freqs] = await Promise.all([
      TurmaModelo.buscarDetalhado(turmaId),
      TurmaModelo.alunosAtivos(turmaId),
      AtividadeModelo.notas({ turmaId, disciplinaId }),
      FrequenciaModelo.resumo({ turmaId, disciplinaId }),
    ]);
    if (!turma) throw AppError.naoEncontrado('Turma');
    return {
      turma,
      regras: this.regras(),
      alunos: alunos.map((a) => ({
        alunoId: a.AlunoID,
        ra: a.RA,
        nome: a.Nome,
        ...calcular(
          atividades.filter((x) => x.AlunoID === a.AlunoID),
          freqs.find((f) => f.AlunoID === a.AlunoID)
        ),
      })),
    };
  },
};
