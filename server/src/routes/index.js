// Rotas da API: ligam cada URL à cadeia de middlewares e ao método do Controller.
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { autenticar, permitir, exigirSenhaDefinitiva } from '../middlewares/auth.js';
import { validar, validarFiltros } from '../middlewares/validar.js';
import { uploadDocumentos, uploadMateriais } from '../middlewares/upload.js';
import { authController, schemas as sAuth } from '../controllers/authController.js';
import { estruturaController as estrutura, schemas as sEst } from '../controllers/estruturaController.js';
import { pessoaController as pessoas, schemas as sPes } from '../controllers/pessoaController.js';
import { matriculaController as matriculas, schemas as sMat } from '../controllers/matriculaController.js';
import { diarioController as diario, schemas as sDia } from '../controllers/diarioController.js';
import { comunicacaoController as comunicacao, schemas as sCom } from '../controllers/comunicacaoController.js';
import { painelController as painel } from '../controllers/painelController.js';

const router = Router();

const COORD = permitir('coordenador');
const DOCENTE = permitir('professor', 'coordenador');
const ALUNO = permitir('aluno');

const limiteLogin = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, message: { erro: 'Muitas tentativas. Aguarde alguns minutos.' } });
const limitePublico = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, message: { erro: 'Muitas requisições. Aguarde alguns minutos.' } });

const camposDocumentos = uploadDocumentos.fields(
  ['docRg', 'docComprovante', 'docHistorico', 'docCertidao'].map((name) => ({ name, maxCount: 1 }))
);

router.get('/saude', (_req, res) => res.json({ ok: true }));

// ---------- Público ----------
router.post('/auth/login', limiteLogin, validar(sAuth.login), authController.login);
router.post('/auth/logout', authController.logout);
router.get('/publico/opcoes', matriculas.opcoesPublicas);
router.post('/publico/pre-matriculas', limitePublico, camposDocumentos, validar(sMat.preMatricula), matriculas.criarPreMatricula);
router.get('/publico/pre-matriculas/:protocolo', limitePublico, validarFiltros(sMat.consulta), matriculas.consultarProtocolo);
router.post('/publico/pre-matriculas/:protocolo/documentos', limitePublico, camposDocumentos, matriculas.reenviarDocumentos);

// ---------- Conta (qualquer usuário logado, mesmo com senha provisória) ----------
router.use(autenticar);
router.get('/auth/me', authController.me);
router.post('/auth/trocar-senha', validar(sAuth.trocarSenha), authController.trocarSenha);

// Daqui para baixo é preciso ter trocado a senha provisória
router.use(exigirSenhaDefinitiva);
router.get('/calendario', diario.calendario);

// ---------- Painéis ----------
router.get('/painel/secretaria', COORD, painel.secretaria);
router.get('/painel/professor', permitir('professor'), painel.professor);
router.get('/painel/aluno', ALUNO, painel.aluno);
router.get('/aluno/disciplinas', ALUNO, painel.alunoDisciplinas);
router.get('/aluno/boletim', ALUNO, painel.alunoBoletim);
router.get('/aluno/faltas', ALUNO, painel.alunoFaltas);

// ---------- Estrutura acadêmica ----------
router.get('/periodos', DOCENTE, estrutura.periodos);
router.get('/cursos', DOCENTE, estrutura.listarCursos);
router.post('/cursos', COORD, validar(sEst.curso), estrutura.criarCurso);
router.put('/cursos/:id', COORD, validar(sEst.curso), estrutura.atualizarCurso);
router.delete('/cursos/:id', COORD, estrutura.removerCurso);

router.get('/disciplinas', DOCENTE, validarFiltros(sEst.filtroCurso), estrutura.listarDisciplinas);
router.post('/disciplinas', COORD, validar(sEst.disciplina), estrutura.criarDisciplina);
router.put('/disciplinas/:id', COORD, validar(sEst.disciplina), estrutura.atualizarDisciplina);
router.delete('/disciplinas/:id', COORD, estrutura.removerDisciplina);

router.get('/turmas', COORD, validarFiltros(sEst.filtroCurso), estrutura.listarTurmas);
router.get('/turmas/:id', COORD, estrutura.detalharTurma);
router.post('/turmas', COORD, validar(sEst.turma), estrutura.criarTurma);
router.put('/turmas/:id', COORD, validar(sEst.turma), estrutura.atualizarTurma);
router.delete('/turmas/:id', COORD, estrutura.removerTurma);
router.post('/turmas/:id/professores', COORD, validar(sEst.atribuicao), estrutura.atribuirProfessor);
router.delete('/turmas/:id/professores/:atribuicaoId', COORD, estrutura.removerAtribuicao);

// ---------- Pessoas e acessos ----------
router.get('/alunos', COORD, validarFiltros(sPes.busca), pessoas.listarAlunos);
router.get('/alunos/:id', COORD, pessoas.detalharAluno);
router.put('/alunos/:id', COORD, validar(sPes.aluno), pessoas.atualizarAluno);

router.get('/professores', COORD, validarFiltros(sPes.busca), pessoas.listarProfessores);
router.post('/professores', COORD, validar(sPes.professor), pessoas.criarProfessor);
router.put('/professores/:id', COORD, validar(sPes.professor), pessoas.atualizarProfessor);

router.get('/usuarios', COORD, validarFiltros(sPes.busca), pessoas.listarUsuarios);
router.get('/usuarios/sem-login', COORD, pessoas.pessoasSemLogin);
router.post('/usuarios', COORD, validar(sPes.novoUsuario), pessoas.criarUsuario);
router.patch('/usuarios/:id/status', COORD, validar(sPes.status), pessoas.alterarStatusUsuario);
router.post('/usuarios/:id/redefinir-senha', COORD, validar(sPes.redefinir), pessoas.redefinirSenha);

// ---------- Pré-matrículas e matrículas ----------
router.get('/pre-matriculas', COORD, validarFiltros(sMat.filtroPre), matriculas.listarPre);
router.get('/pre-matriculas/:id', COORD, matriculas.detalharPre);
router.post('/pre-matriculas/:id/aprovar', COORD, validar(sMat.aprovar), matriculas.aprovarPre);
router.post('/pre-matriculas/:id/recusar', COORD, validar(sMat.justificativa), matriculas.recusarPre);
router.post('/pre-matriculas/:id/complemento', COORD, validar(sMat.justificativa), matriculas.complementoPre);
router.post('/pre-matriculas/:id/lista-espera', COORD, matriculas.esperaPre);
router.get('/documentos/:id/arquivo', COORD, matriculas.baixarDocumento);

router.get('/matriculas', COORD, validarFiltros(sMat.filtroMatricula), matriculas.listar);
router.post('/matriculas', COORD, validar(sMat.novaMatricula), matriculas.criar);
router.patch('/matriculas/:id/turma', COORD, validar(sMat.transferir), matriculas.transferir);
router.post('/matriculas/:id/cancelar', COORD, validar(sMat.cancelar), matriculas.cancelar);
router.get('/declaracoes/:alunoId', COORD, matriculas.declaracao);

// ---------- Diário de classe ----------
router.get('/minhas-turmas', DOCENTE, diario.minhasTurmas);
router.get('/chamadas', DOCENTE, validarFiltros(sDia.turmaDisciplinaData), diario.obterChamada);
router.put('/chamadas', DOCENTE, validar(sDia.chamada), diario.salvarChamada);
router.get('/aulas', DOCENTE, validarFiltros(sDia.filtroHistorico), diario.historicoAulas);
router.get('/aulas/sugestao', DOCENTE, validarFiltros(sDia.turmaDisciplinaData), diario.sugestaoAula);
router.put('/aulas', DOCENTE, validar(sDia.aulaMinistrada), diario.registrarAula);
router.get('/planos', DOCENTE, validarFiltros(sDia.filtroPlanos), diario.listarPlanos);
router.post('/planos', DOCENTE, validar(sDia.plano), diario.criarPlano);
router.put('/planos/:id', DOCENTE, validar(sDia.plano), diario.atualizarPlano);
router.delete('/planos/:id', DOCENTE, diario.removerPlano);
router.get('/notas', DOCENTE, validarFiltros(sDia.turmaDisciplinaBimestre), diario.obterNotas);
router.put('/notas', DOCENTE, validar(sDia.notas), diario.salvarNotas);
router.delete('/notas', DOCENTE, validar(sDia.removerAvaliacao), diario.removerAvaliacao);
router.get('/boletim/turma', DOCENTE, validarFiltros(sDia.turmaDisciplina), diario.boletimTurma);

// ---------- Materiais e mensagens ----------
router.get('/materiais', validarFiltros(sCom.filtroMaterial), comunicacao.listarMateriais);
router.post('/materiais', DOCENTE, uploadMateriais.single('arquivo'), validar(sCom.material), comunicacao.enviarMaterial);
router.get('/materiais/:id/arquivo', comunicacao.baixarMaterial);
router.delete('/materiais/:id', DOCENTE, comunicacao.removerMaterial);

router.get('/mensagens', validarFiltros(sCom.filtroMensagem), comunicacao.listarMensagens);
router.post('/mensagens', permitir('aluno', 'professor'), uploadMateriais.single('anexo'), validar(sCom.mensagem), comunicacao.enviarMensagem);
router.post('/mensagens/:id/responder', COORD, validar(sCom.resposta), comunicacao.responderMensagem);
router.get('/mensagens/:id/anexo', comunicacao.baixarAnexo);

export default router;
