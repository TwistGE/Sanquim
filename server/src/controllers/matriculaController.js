// Controller de matrículas: pré-matrícula online (público), análise pela secretaria,
// matrícula direta, troca de turma, cancelamento e declaração de matrícula.
import { z } from 'zod';
import { existsSync } from 'node:fs';
import { MatriculaService } from '../services/MatriculaService.js';
import { MatriculaModelo, PreMatriculaModelo, DocumentoModelo } from '../models/MatriculaModels.js';
import { AlunoModelo } from '../models/PessoaModels.js';
import { CursoModelo, PeriodoModelo } from '../models/EstruturaModels.js';
import { estadoDe, rotulosPreMatricula } from '../patterns/PreMatriculaState.js';
import { schemas as pessoaSchemas } from './pessoaController.js';
import { caminhoDoArquivo } from '../middlewares/upload.js';
import { hoje } from '../config/calendario.js';
import AppError from '../utils/AppError.js';
import {
  texto, textoOpcional, cpf, telefone, telefoneObrigatorio, cep, email, data, id, idOpcional,
} from '../utils/validacao.js';

const idade = (nasc) => {
  const h = new Date(hoje());
  const n = new Date(nasc);
  let anos = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) anos--;
  return anos;
};

export const TIPOS_DOCUMENTO = {
  docRg: 'RG',
  docComprovante: 'Comprovante de residência',
  docHistorico: 'Histórico escolar',
  docCertidao: 'Certidão de nascimento',
};
const OBRIGATORIOS = ['docRg', 'docComprovante', 'docHistorico'];

export const schemas = {
  preMatricula: z
    .object({
      Nome: texto(120),
      DataNascimento: data.refine((d) => d < hoje(), 'Data de nascimento inválida'),
      Cpf: cpf,
      Rg: texto(15),
      Endereco: texto(150),
      Bairro: textoOpcional(80),
      Cidade: texto(80),
      Cep: cep,
      Telefone: telefoneObrigatorio,
      Email: email,
      NomeResponsavel: textoOpcional(120),
      TelefoneResponsavel: telefone,
      EscolaOrigem: texto(120),
      SerieDesejada: z.enum(['1º ano', '2º ano', '3º ano'], { error: 'Escolha a série' }),
      CursoID: id,
      PeriodoID: idOpcional,
    })
    .superRefine((d, ctx) => {
      const anos = idade(d.DataNascimento);
      if (anos < 10 || anos > 100) ctx.addIssue({ code: 'custom', path: ['DataNascimento'], message: 'Data de nascimento inválida' });
      if (anos < 18 && !d.NomeResponsavel) ctx.addIssue({ code: 'custom', path: ['NomeResponsavel'], message: 'Obrigatório para menores de 18 anos' });
      if (anos < 18 && !d.TelefoneResponsavel) ctx.addIssue({ code: 'custom', path: ['TelefoneResponsavel'], message: 'Obrigatório para menores de 18 anos' });
    }),
  consulta: z.object({ cpf }),
  filtroPre: z.object({ status: z.enum(['pendente', 'complemento', 'lista_espera', 'aprovada', 'recusada']).optional() }),
  aprovar: z.object({ turmaId: id }),
  justificativa: z.object({ justificativa: texto(500, 'Escreva a justificativa') }),
  filtroMatricula: z.object({
    status: z.enum(['ativa', 'cancelada', 'concluida']).optional(),
    turmaId: idOpcional.optional(),
    busca: z.string().trim().max(60).optional(),
  }),
  novaMatricula: z
    .object({ turmaId: id, alunoId: idOpcional.optional(), aluno: pessoaSchemas.aluno.optional() })
    .refine((d) => d.alunoId || d.aluno, { message: 'Escolha um aluno ou cadastre um novo', path: ['alunoId'] }),
  transferir: z.object({ turmaId: id }),
  cancelar: z.object({ senha: z.string().min(1, 'Confirme sua senha'), motivo: texto(300, 'Informe o motivo') }),
};

/** Converte os arquivos recebidos pelo multer em linhas da tabela Documentos. */
function documentosDoUpload(files = {}) {
  return Object.entries(files).flatMap(([campo, lista]) =>
    lista.map((f) => ({ TipoDocumento: TIPOS_DOCUMENTO[campo] ?? 'Outro', NomeArquivo: f.originalname, CaminhoArquivo: f.filename, Tamanho: f.size }))
  );
}

export const matriculaController = {
  // ------------------------- Público -------------------------
  async opcoesPublicas(_req, res) {
    const [cursos, periodos] = await Promise.all([CursoModelo.listarDetalhado({ somenteAtivos: true }), PeriodoModelo.listar('PeriodoID')]);
    res.json({
      cursos: cursos.map((c) => ({ CursoID: c.CursoID, Nome: c.Nome, Descricao: c.Descricao, CargaHoraria: c.CargaHoraria, Periodo: c.Periodo })),
      periodos,
      documentos: Object.entries(TIPOS_DOCUMENTO).map(([campo, nome]) => ({ campo, nome, obrigatorio: OBRIGATORIOS.includes(campo) })),
    });
  },

  async criarPreMatricula(req, res) {
    const faltando = OBRIGATORIOS.filter((c) => !req.files?.[c]?.length);
    if (faltando.length) {
      throw new AppError(400, 'Anexe os documentos obrigatórios.', Object.fromEntries(faltando.map((c) => [c, `Anexe: ${TIPOS_DOCUMENTO[c]}`])));
    }
    const curso = await CursoModelo.buscarPorId(req.dados.CursoID);
    if (!curso || curso.Status !== 'ativo') throw new AppError(400, 'Curso indisponível.');
    const r = await MatriculaService.criarPreMatricula(req.dados, documentosDoUpload(req.files));
    res.status(201).json({ ...r, mensagem: 'Pré-matrícula recebida! Guarde o número de protocolo para acompanhar a análise.' });
  },

  async consultarProtocolo(req, res) {
    res.json(await MatriculaService.consultarProtocolo(req.params.protocolo, req.filtros.cpf));
  },

  async reenviarDocumentos(req, res) {
    const { cpf: cpfInformado } = schemas.consulta.parse(req.body ?? {});
    res.json(await MatriculaService.reenviarDocumentos(req.params.protocolo, cpfInformado, documentosDoUpload(req.files)));
  },

  // ------------------------- Secretaria: pré-matrículas -------------------------
  async listarPre(req, res) {
    const lista = await PreMatriculaModelo.listarDetalhado(req.filtros);
    res.json(lista.map((p) => ({ ...p, StatusRotulo: rotulosPreMatricula[p.Status] })));
  },

  async detalharPre(req, res) {
    const pm = await PreMatriculaModelo.buscarDetalhado(req.params.id);
    if (!pm) throw AppError.naoEncontrado('Pré-matrícula');
    const documentos = await DocumentoModelo.daPreMatricula(pm.PreMatriculaID);
    res.json({ ...pm, StatusRotulo: rotulosPreMatricula[pm.Status], acoes: estadoDe(pm.Status).acoes, documentos });
  },

  async aprovarPre(req, res) {
    res.json(await MatriculaService.aprovar(Number(req.params.id), req.dados.turmaId, req.usuario));
  },
  async recusarPre(req, res) {
    res.json(await MatriculaService.recusar(Number(req.params.id), req.dados.justificativa, req.usuario));
  },
  async complementoPre(req, res) {
    res.json(await MatriculaService.solicitarComplemento(Number(req.params.id), req.dados.justificativa, req.usuario));
  },
  async esperaPre(req, res) {
    res.json(await MatriculaService.colocarEmEspera(Number(req.params.id), req.usuario));
  },

  async baixarDocumento(req, res) {
    const doc = await DocumentoModelo.buscarPorId(req.params.id);
    if (!doc) throw AppError.naoEncontrado('Documento');
    const caminho = caminhoDoArquivo(doc.CaminhoArquivo);
    if (!existsSync(caminho)) throw new AppError(404, 'Arquivo não encontrado no servidor.');
    res.download(caminho, doc.NomeArquivo);
  },

  // ------------------------- Secretaria: matrículas -------------------------
  async listar(req, res) {
    res.json(await MatriculaModelo.listarDetalhado(req.filtros));
  },
  async criar(req, res) {
    res.status(201).json(await MatriculaService.matricularDireto(req.dados));
  },
  async transferir(req, res) {
    await MatriculaService.transferirTurma(Number(req.params.id), req.dados.turmaId);
    res.json(await MatriculaModelo.buscarDetalhado(req.params.id));
  },
  async cancelar(req, res) {
    await MatriculaService.cancelar(Number(req.params.id), req.dados, req.usuario);
    res.json({ mensagem: 'Matrícula cancelada. O aluno foi marcado como inativo.' });
  },

  /** Dados para a declaração de matrícula (o texto formal é montado na View para impressão). */
  async declaracao(req, res) {
    const aluno = await AlunoModelo.buscarPorId(req.params.alunoId);
    if (!aluno) throw AppError.naoEncontrado('Aluno');
    const matricula = await MatriculaModelo.ativaDoAluno(aluno.AlunoID);
    if (!matricula) throw new AppError(422, 'O aluno não possui matrícula ativa; a declaração não pode ser emitida.');
    res.json({
      aluno,
      matricula,
      escola: { nome: 'Colégio Sanquim', cidade: 'Mogi Mirim - SP' },
      emitidaEm: hoje(),
      emitidaPor: req.usuario.nome,
    });
  },
};
