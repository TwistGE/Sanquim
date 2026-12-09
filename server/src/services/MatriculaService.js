// Regras dos casos de uso de matrícula:
// Realizar Pré-matrícula Online, Matricular Aluno (confirmação) e Cancelar Matrícula.
import { randomInt } from 'node:crypto';
import { db } from '../config/database.js';
import { calendario, hoje } from '../config/calendario.js';
import { AlunoModelo, UsuarioModelo } from '../models/PessoaModels.js';
import { TurmaModelo } from '../models/EstruturaModels.js';
import { MatriculaModelo, PreMatriculaModelo, DocumentoModelo } from '../models/MatriculaModels.js';
import { estadoDe } from '../patterns/PreMatriculaState.js';
import { AuthService } from './AuthService.js';
import AppError from '../utils/AppError.js';

const camposAluno = ['Nome', 'DataNascimento', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Email', 'Telefone', 'NomeResponsavel', 'TelefoneResponsavel'];

async function gerarProtocolo(ex) {
  for (;;) {
    // PM + ano + 6 dígitos = 12 caracteres (coluna CHAR(12))
    const protocolo = `PM${calendario.anoLetivo}${String(randomInt(0, 1000000)).padStart(6, '0')}`;
    const [existe] = await ex.query('SELECT 1 FROM PreMatriculas WHERE Protocolo = ?', [protocolo]);
    if (!existe) return protocolo;
  }
}

/** Confere vagas e curso da turma (fluxo alternativo 7.1: turma lotada). */
async function reservarVaga(turmaId, cursoId, ex) {
  const turma = await TurmaModelo.ocupacaoComTrava(turmaId, ex);
  if (!turma) throw AppError.naoEncontrado('Turma');
  if (turma.Status !== 'ativa') throw AppError.conflito('Esta turma está encerrada.');
  if (cursoId && turma.CursoID !== cursoId) throw new AppError(422, 'A turma escolhida não é do curso desejado.');
  if (turma.livres <= 0) {
    const outras = (await TurmaModelo.listarDetalhado({ cursoId: turma.CursoID, somenteAtivas: true }, ex))
      .filter((t) => t.TurmaID !== turma.TurmaID && t.Vagas > t.Matriculados)
      .map((t) => ({ turmaId: t.TurmaID, nome: t.Nome, livres: t.Vagas - t.Matriculados }));
    throw new AppError(409, 'Turma lotada. Escolha outra turma ou coloque o candidato na lista de espera.', { turmasComVaga: outras });
  }
  return turma;
}

/** Cria o aluno (ou reaproveita pelo CPF), a matrícula e o login com senha provisória. */
async function matricular({ dadosAluno, alunoId, turmaId, cursoId, preMatriculaId = null }, ex) {
  const turma = await reservarVaga(turmaId, cursoId, ex);
  let aluno = alunoId ? await AlunoModelo.buscarPorId(alunoId, ex) : await AlunoModelo.buscarPorCpf(dadosAluno.Cpf, ex);
  if (alunoId && !aluno) throw AppError.naoEncontrado('Aluno');

  if (aluno) {
    if (await MatriculaModelo.ativaDoAluno(aluno.AlunoID, ex)) {
      throw AppError.conflito(`${aluno.Nome} já possui matrícula ativa.`);
    }
    await AlunoModelo.atualizar(aluno.AlunoID, { ...(dadosAluno ?? {}), Status: 'ativo' }, ex);
  } else {
    const ra = await AlunoModelo.proximoRA(calendario.anoLetivo, ex);
    const novoId = await AlunoModelo.criar({ ...dadosAluno, RA: ra, Status: 'ativo' }, ex);
    aluno = await AlunoModelo.buscarPorId(novoId, ex);
  }

  const numero = await MatriculaModelo.proximoNumero(calendario.anoLetivo, ex);
  const matriculaId = await MatriculaModelo.criar(
    { NumeroMatricula: numero, AlunoID: aluno.AlunoID, CursoID: turma.CursoID, TurmaID: turmaId, DataMatricula: hoje(), Status: 'ativa', PreMatriculaID: preMatriculaId },
    ex
  );

  // Login do aluno = RA. Se já existia (aluno voltando), é reativado com nova senha provisória.
  const [usuario] = await ex.query('SELECT UsuarioID FROM Usuarios WHERE AlunoID = ?', [aluno.AlunoID]);
  let acesso;
  if (usuario) {
    const senha = AuthService.gerarSenhaProvisoria();
    await UsuarioModelo.atualizar(usuario.UsuarioID, { Status: 'ativo', SenhaHash: await AuthService.hash(senha), TrocarSenha: 1 }, ex);
    acesso = { login: aluno.RA, senhaProvisoria: senha };
  } else {
    acesso = await AuthService.criarLogin({ perfil: 'aluno', pessoaId: aluno.AlunoID, login: aluno.RA }, ex);
  }
  return { alunoId: aluno.AlunoID, ra: aluno.RA, nome: aluno.Nome, matriculaId, numeroMatricula: numero, acesso };
}

async function transicao(preId, acao, campos, usuario) {
  return db.transaction(async (ex) => {
    const [pm] = await ex.query('SELECT * FROM PreMatriculas WHERE PreMatriculaID = ? FOR UPDATE', [preId]);
    if (!pm) throw AppError.naoEncontrado('Pré-matrícula');
    const novoStatus = estadoDe(pm.Status)[acao]();
    await PreMatriculaModelo.atualizar(preId, { ...campos, Status: novoStatus, DataAnalise: new Date(), AnalisadoPor: usuario.id }, ex);
    return { status: novoStatus };
  });
}

export const MatriculaService = {
  // ------------------------- Pré-matrícula (público) -------------------------
  async criarPreMatricula(dados, documentos) {
    const emAndamento = await PreMatriculaModelo.emAndamentoPorCpf(dados.Cpf);
    if (emAndamento) throw AppError.conflito(`Já existe uma pré-matrícula em análise para este CPF (protocolo ${emAndamento.Protocolo}).`);
    const aluno = await AlunoModelo.buscarPorCpf(dados.Cpf);
    if (aluno && (await MatriculaModelo.ativaDoAluno(aluno.AlunoID))) {
      throw AppError.conflito('Este CPF já possui matrícula ativa no colégio.');
    }
    return db.transaction(async (ex) => {
      const protocolo = await gerarProtocolo(ex);
      const id = await PreMatriculaModelo.criar({ ...dados, Protocolo: protocolo, Status: 'pendente' }, ex);
      for (const d of documentos) await DocumentoModelo.criar({ ...d, PreMatriculaID: id }, ex);
      return { protocolo };
    });
  },

  /** Consulta pública: exige protocolo + CPF para não expor dados de terceiros. */
  async consultarProtocolo(protocolo, cpf) {
    const pm = await PreMatriculaModelo.buscarPorProtocolo(protocolo);
    if (!pm || pm.Cpf !== cpf) throw new AppError(404, 'Protocolo não encontrado para este CPF.');
    const docs = await DocumentoModelo.daPreMatricula(pm.PreMatriculaID);
    return {
      protocolo: pm.Protocolo,
      nome: pm.Nome,
      curso: pm.Curso,
      periodo: pm.Periodo,
      status: pm.Status,
      justificativa: pm.Justificativa,
      dataSolicitacao: pm.DataSolicitacao,
      dataAnalise: pm.DataAnalise,
      documentos: docs.map((d) => ({ tipo: d.TipoDocumento, nome: d.NomeArquivo, enviadoEm: d.EnviadoEm })),
    };
  },

  async reenviarDocumentos(protocolo, cpf, documentos) {
    const pm = await PreMatriculaModelo.buscarPorProtocolo(protocolo);
    if (!pm || pm.Cpf !== cpf) throw new AppError(404, 'Protocolo não encontrado para este CPF.');
    const novoStatus = estadoDe(pm.Status).reenviarDocumentos();
    if (!documentos.length) throw new AppError(400, 'Anexe pelo menos um documento.');
    await db.transaction(async (ex) => {
      for (const d of documentos) await DocumentoModelo.criar({ ...d, PreMatriculaID: pm.PreMatriculaID }, ex);
      await PreMatriculaModelo.atualizar(pm.PreMatriculaID, { Status: novoStatus }, ex);
    });
    return { status: novoStatus };
  },

  // ------------------------- Análise pela secretaria -------------------------
  recusar(preId, justificativa, usuario) {
    return transicao(preId, 'recusar', { Justificativa: justificativa }, usuario);
  },

  solicitarComplemento(preId, justificativa, usuario) {
    return transicao(preId, 'solicitarComplemento', { Justificativa: justificativa }, usuario);
  },

  colocarEmEspera(preId, usuario) {
    return transicao(preId, 'colocarEmEspera', { Justificativa: 'Aguardando abertura de vaga.' }, usuario);
  },

  aprovar(preId, turmaId, usuario) {
    return db.transaction(async (ex) => {
      const [pm] = await ex.query('SELECT * FROM PreMatriculas WHERE PreMatriculaID = ? FOR UPDATE', [preId]);
      if (!pm) throw AppError.naoEncontrado('Pré-matrícula');
      const novoStatus = estadoDe(pm.Status).aprovar();
      const dadosAluno = Object.fromEntries(camposAluno.map((c) => [c, pm[c]]));
      const resultado = await matricular({ dadosAluno, turmaId, cursoId: pm.CursoID, preMatriculaId: pm.PreMatriculaID }, ex);
      await PreMatriculaModelo.atualizar(
        preId,
        { Status: novoStatus, AlunoID: resultado.alunoId, Justificativa: null, DataAnalise: new Date(), AnalisadoPor: usuario.id },
        ex
      );
      return resultado;
    });
  },

  // ------------------------- Matrícula direta e cancelamento -------------------------
  matricularDireto({ alunoId, aluno, turmaId }) {
    return db.transaction((ex) => matricular({ alunoId, dadosAluno: aluno, turmaId }, ex));
  },

  async transferirTurma(matriculaId, turmaId) {
    return db.transaction(async (ex) => {
      const [m] = await ex.query('SELECT * FROM Matriculas WHERE MatriculaID = ? FOR UPDATE', [matriculaId]);
      if (!m) throw AppError.naoEncontrado('Matrícula');
      if (m.Status !== 'ativa') throw AppError.conflito('Só é possível trocar a turma de uma matrícula ativa.');
      if (m.TurmaID === turmaId) throw AppError.conflito('O aluno já está nesta turma.');
      await reservarVaga(turmaId, m.CursoID, ex);
      await MatriculaModelo.atualizar(matriculaId, { TurmaID: turmaId }, ex);
    });
  },

  /** Caso de uso Cancelar Matrícula: confirma a senha do coordenador e inativa, sem excluir. */
  async cancelar(matriculaId, { senha, motivo }, usuario) {
    if (!(await AuthService.conferirSenha(usuario.id, senha))) {
      throw new AppError(400, 'Senha incorreta. O cancelamento não foi feito.');
    }
    return db.transaction(async (ex) => {
      const [m] = await ex.query('SELECT * FROM Matriculas WHERE MatriculaID = ? FOR UPDATE', [matriculaId]);
      if (!m) throw AppError.naoEncontrado('Matrícula');
      if (m.Status !== 'ativa') throw AppError.conflito('Esta matrícula não está ativa.');
      await MatriculaModelo.atualizar(matriculaId, { Status: 'cancelada', DataCancelamento: new Date(), MotivoCancelamento: motivo }, ex);
      const [{ ativas }] = await ex.query("SELECT COUNT(*) AS ativas FROM Matriculas WHERE AlunoID = ? AND Status = 'ativa'", [m.AlunoID]);
      if (ativas === 0) {
        await AlunoModelo.atualizar(m.AlunoID, { Status: 'inativo' }, ex);
        await ex.query("UPDATE Usuarios SET Status = 'bloqueado' WHERE AlunoID = ?", [m.AlunoID]);
      }
    });
  },
};
