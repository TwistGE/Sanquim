// Controller de materiais didáticos e mensagens com a secretaria.
import { z } from 'zod';
import { existsSync, unlink } from 'node:fs';
import { MaterialModelo, MensagemModelo } from '../models/ComunicacaoModels.js';
import { AcessoService } from '../services/AcessoService.js';
import { caminhoDoArquivo } from '../middlewares/upload.js';
import AppError from '../utils/AppError.js';
import { texto, textoOpcional, id, idOpcional } from '../utils/validacao.js';

export const schemas = {
  material: z.object({ turmaId: id, disciplinaId: id, titulo: texto(150, 'Informe o título'), descricao: textoOpcional(500) }),
  filtroMaterial: z.object({ turmaId: idOpcional.optional(), disciplinaId: idOpcional.optional() }),
  mensagem: z.object({
    topico: z.enum(['Documentos', 'Frequência', 'Notas', 'Matrícula', 'Sala de aula', 'Outros'], { error: 'Escolha o tópico' }),
    assunto: texto(150, 'Informe o assunto'),
    conteudo: texto(3000, 'Escreva a mensagem'),
  }),
  resposta: z.object({ resposta: texto(3000, 'Escreva a resposta') }),
  filtroMensagem: z.object({ status: z.enum(['aberta', 'respondida']).optional() }),
};

function enviarArquivo(res, nomeGravado, nomeOriginal) {
  const caminho = caminhoDoArquivo(nomeGravado);
  if (!existsSync(caminho)) throw new AppError(404, 'Arquivo não encontrado no servidor.');
  res.download(caminho, nomeOriginal);
}

export const comunicacaoController = {
  // ---------------- Materiais ----------------
  async listarMateriais(req, res) {
    const turmaIds = await AcessoService.turmasVisiveis(req.usuario);
    res.json(await MaterialModelo.listarDetalhado({ turmaIds, ...req.filtros }));
  },

  async enviarMaterial(req, res) {
    if (!req.file) throw new AppError(400, 'Escolha o arquivo do material.');
    const d = req.dados;
    await AcessoService.professorDaTurmaDisciplina(req.usuario, d.turmaId, d.disciplinaId);
    const id = await MaterialModelo.criar({
      TurmaID: d.turmaId, DisciplinaID: d.disciplinaId, Titulo: d.titulo, Descricao: d.descricao,
      NomeArquivo: req.file.originalname, CaminhoArquivo: req.file.filename, Tamanho: req.file.size, EnviadoPor: req.usuario.id,
    });
    res.status(201).json({ MaterialID: id, mensagem: 'Material publicado para a turma.' });
  },

  async baixarMaterial(req, res) {
    const m = await MaterialModelo.buscarPorId(req.params.id);
    if (!m) throw AppError.naoEncontrado('Material');
    await AcessoService.exigirTurmaVisivel(req.usuario, m.TurmaID);
    enviarArquivo(res, m.CaminhoArquivo, m.NomeArquivo);
  },

  async removerMaterial(req, res) {
    const m = await MaterialModelo.buscarPorId(req.params.id);
    if (!m) throw AppError.naoEncontrado('Material');
    if (req.usuario.perfil !== 'coordenador' && m.EnviadoPor !== req.usuario.id) throw AppError.proibido('Só quem enviou pode remover o material.');
    await MaterialModelo.remover(m.MaterialID);
    unlink(caminhoDoArquivo(m.CaminhoArquivo), () => {});
    res.status(204).end();
  },

  // ---------------- Mensagens ----------------
  async listarMensagens(req, res) {
    const remetenteId = req.usuario.perfil === 'coordenador' ? undefined : req.usuario.id;
    res.json(await MensagemModelo.listarDetalhado({ remetenteId, ...req.filtros }));
  },

  async enviarMensagem(req, res) {
    const d = req.dados;
    const id = await MensagemModelo.criar({
      RemetenteID: req.usuario.id, Topico: d.topico, Assunto: d.assunto, Conteudo: d.conteudo,
      NomeArquivo: req.file?.originalname ?? null, CaminhoArquivo: req.file?.filename ?? null,
    });
    res.status(201).json({ MensagemID: id, mensagem: 'Mensagem enviada à secretaria.' });
  },

  async responderMensagem(req, res) {
    const m = await MensagemModelo.buscarPorId(req.params.id);
    if (!m) throw AppError.naoEncontrado('Mensagem');
    await MensagemModelo.atualizar(m.MensagemID, {
      Resposta: req.dados.resposta, Status: 'respondida', RespondidoPor: req.usuario.id, RespondidoEm: new Date(),
    });
    res.json({ mensagem: 'Resposta enviada.' });
  },

  async baixarAnexo(req, res) {
    const m = await MensagemModelo.buscarPorId(req.params.id);
    if (!m || !m.CaminhoArquivo) throw AppError.naoEncontrado('Anexo');
    if (req.usuario.perfil !== 'coordenador' && m.RemetenteID !== req.usuario.id) throw AppError.proibido();
    enviarArquivo(res, m.CaminhoArquivo, m.NomeArquivo);
  },
};
