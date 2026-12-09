// Quem pode mexer em qual turma: professor só nas turmas/disciplinas atribuídas a ele;
// a coordenação em todas; o aluno só na própria turma.
import { ProfessorResponsavelModelo } from '../models/DiarioModels.js';
import { MatriculaModelo } from '../models/MatriculaModels.js';
import AppError from '../utils/AppError.js';

export const AcessoService = {
  /**
   * Confere o acesso à turma/disciplina e devolve o ProfessorID que fica registrado
   * (o próprio professor, ou o responsável quando quem lança é a coordenação).
   */
  async professorDaTurmaDisciplina(usuario, turmaId, disciplinaId) {
    if (usuario.perfil === 'professor') {
      const atribuicoes = await ProfessorResponsavelModelo.vigentes({ professorId: usuario.pessoaId, turmaId });
      if (!atribuicoes.some((a) => a.DisciplinaID === Number(disciplinaId))) {
        throw AppError.proibido('Esta disciplina não está atribuída a você nesta turma.');
      }
      return usuario.pessoaId;
    }
    if (usuario.perfil === 'coordenador') {
      const resp = await ProfessorResponsavelModelo.responsavel(turmaId, disciplinaId);
      if (!resp) throw new AppError(422, 'Nenhum professor responsável por esta disciplina na turma. Atribua um em Turmas.');
      return resp.ProfessorID;
    }
    throw AppError.proibido();
  },

  /** Turmas que o usuário enxerga (null = todas). */
  async turmasVisiveis(usuario) {
    if (usuario.perfil === 'coordenador') return null;
    if (usuario.perfil === 'professor') {
      const atrib = await ProfessorResponsavelModelo.vigentes({ professorId: usuario.pessoaId });
      return [...new Set(atrib.map((a) => a.TurmaID))];
    }
    const m = await MatriculaModelo.ativaDoAluno(usuario.pessoaId);
    return m ? [m.TurmaID] : [];
  },

  async exigirTurmaVisivel(usuario, turmaId) {
    const turmas = await this.turmasVisiveis(usuario);
    if (turmas && !turmas.includes(Number(turmaId))) throw AppError.proibido('Você não tem acesso a esta turma.');
  },
};
