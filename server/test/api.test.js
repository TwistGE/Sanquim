// Testes de integração da API contra um banco de teste (sanquim_teste), recriado a cada execução.
// Requer o MySQL/MariaDB ligado. Uso: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const pastaUploads = mkdtempSync(join(tmpdir(), 'sanquim-teste-'));
process.env.DB_NAME = 'sanquim_teste';
process.env.UPLOAD_DIR = pastaUploads;

let servidor;
let base;
let db;
let hoje;
let bimestreDaData;

before(async () => {
  const r = spawnSync(process.execPath, ['src/scripts/setupDatabase.js'], { cwd: raiz, env: process.env, encoding: 'utf8' });
  assert.equal(r.status, 0, `Falha ao criar o banco de teste: ${r.stderr || r.stdout}`);
  const { criarApp } = await import('../src/app.js');
  ({ db } = await import('../src/config/database.js'));
  ({ hoje, bimestreDaData } = await import('../src/config/calendario.js'));
  await new Promise((ok) => { servidor = criarApp().listen(0, ok); });
  base = `http://localhost:${servidor.address().port}/api`;
});

after(async () => {
  servidor?.close();
  await db?.close();
  rmSync(pastaUploads, { recursive: true, force: true });
});

/** Cliente simples que guarda o cookie de sessão. */
function cliente() {
  let cookie = '';
  const req = async (metodo, url, corpo) => {
    const headers = cookie ? { cookie } : {};
    let body;
    if (corpo instanceof FormData) body = corpo;
    else if (corpo !== undefined) { headers['content-type'] = 'application/json'; body = JSON.stringify(corpo); }
    const r = await fetch(base + url, { method: metodo, headers, body });
    const set = r.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const json = r.status === 204 ? null : await r.json().catch(() => null);
    return { status: r.status, corpo: json };
  };
  return {
    get: (u) => req('GET', u), post: (u, c) => req('POST', u, c), put: (u, c) => req('PUT', u, c),
    patch: (u, c) => req('PATCH', u, c), del: (u, c) => req('DELETE', u, c),
    login: async (login, senha = 'sanquim123') => req('POST', '/auth/login', { login, senha }),
  };
}

const pdf = () => new Blob(['%PDF-1.4 teste'], { type: 'application/pdf' });
function formPreMatricula(dados = {}) {
  const fd = new FormData();
  const base = {
    Nome: 'Candidato Teste', DataNascimento: '2010-03-10', Cpf: '529.982.247-25', Rg: '123456', Endereco: 'Rua A, 1', Cidade: 'Mogi Mirim',
    Telefone: '(19) 99999-0000', Email: 'cand@teste.com', NomeResponsavel: 'Mãe Teste', TelefoneResponsavel: '19988887777',
    EscolaOrigem: 'Escola X', SerieDesejada: '1º ano', CursoID: '3', ...dados,
  };
  Object.entries(base).forEach(([k, v]) => fd.append(k, v));
  return fd;
}
const comDocumentos = (fd) => {
  fd.append('docRg', pdf(), 'rg.pdf');
  fd.append('docComprovante', pdf(), 'comp.pdf');
  fd.append('docHistorico', pdf(), 'hist.pdf');
  return fd;
};

test('login: senha errada é recusada e cada perfil entra na sua área', async () => {
  const c = cliente();
  assert.equal((await c.login('secretaria', 'errada')).status, 401);
  const r = await c.login('secretaria');
  assert.equal(r.status, 200);
  assert.equal(r.corpo.usuario.perfil, 'coordenador');
  assert.equal((await c.get('/painel/secretaria')).status, 200);
  assert.equal((await cliente().get('/painel/secretaria')).status, 401);
});

test('permissões: aluno não acessa a secretaria e professor só suas disciplinas', async () => {
  const aluno = cliente();
  await aluno.login('20260001');
  assert.equal((await aluno.get('/turmas')).status, 403);
  assert.equal((await aluno.get('/aluno/boletim')).status, 200);

  const prof = cliente();
  await prof.login('maria.prado');
  assert.equal((await prof.get('/notas?turmaId=1&disciplinaId=1&bimestre=1')).status, 200);
  assert.equal((await prof.get('/notas?turmaId=2&disciplinaId=7&bimestre=1')).status, 403);
});

test('pré-matrícula: documentos obrigatórios, protocolo e consulta pelo CPF', async () => {
  const pub = cliente();
  const sem = await pub.post('/publico/pre-matriculas', formPreMatricula());
  assert.equal(sem.status, 400);
  const invalida = await pub.post('/publico/pre-matriculas', comDocumentos(formPreMatricula({ Cpf: '111.111.111-11' })));
  assert.equal(invalida.status, 400);
  assert.ok(invalida.corpo.campos.Cpf);

  const ok = await pub.post('/publico/pre-matriculas', comDocumentos(formPreMatricula()));
  assert.equal(ok.status, 201, JSON.stringify(ok.corpo));
  const { protocolo } = ok.corpo;
  assert.match(protocolo, /^PM\d{10}$/);

  assert.equal((await pub.get(`/publico/pre-matriculas/${protocolo}?cpf=12345678909`)).status, 404);
  const consulta = await pub.get(`/publico/pre-matriculas/${protocolo}?cpf=52998224725`);
  assert.equal(consulta.corpo.status, 'pendente');
  assert.equal(consulta.corpo.documentos.length, 3);

  const repetida = await pub.post('/publico/pre-matriculas', comDocumentos(formPreMatricula()));
  assert.equal(repetida.status, 409);
});

test('matrícula: aprovar cria aluno e login provisório; turma lotada é bloqueada', async () => {
  const sec = cliente();
  await sec.login('secretaria');
  const pendentes = (await sec.get('/pre-matriculas?status=pendente')).corpo;
  const minha = pendentes.find((p) => p.Cpf === '52998224725');

  const aprovada = await sec.post(`/pre-matriculas/${minha.PreMatriculaID}/aprovar`, { turmaId: 3 });
  assert.equal(aprovada.status, 200, JSON.stringify(aprovada.corpo));
  assert.ok(aprovada.corpo.acesso.senhaProvisoria);
  assert.equal((await sec.post(`/pre-matriculas/${minha.PreMatriculaID}/aprovar`, { turmaId: 3 })).status, 409);

  // Aluno novo: senha provisória obriga a troca antes de usar o sistema
  const novo = cliente();
  const l = await novo.login(aprovada.corpo.acesso.login, aprovada.corpo.acesso.senhaProvisoria);
  assert.equal(l.corpo.usuario.trocarSenha, true);
  assert.equal((await novo.get('/painel/aluno')).status, 428);
  const troca = await novo.post('/auth/trocar-senha', { senhaAtual: aprovada.corpo.acesso.senhaProvisoria, novaSenha: 'nova-senha-1', confirmacao: 'nova-senha-1' });
  assert.equal(troca.status, 200);
  assert.equal((await novo.get('/painel/aluno')).status, 200);

  // Turma 3 tem 10 vagas: 8 do seed + 1 acima. Ocupa a última e tenta mais uma.
  const pub = cliente();
  const cpfs = ['100.000.000-19', '100.007.919-89'];
  const ids = [];
  for (const cpf of cpfs) {
    const r = await pub.post('/publico/pre-matriculas', comDocumentos(formPreMatricula({ Cpf: cpf, Nome: `Cand ${cpf}` })));
    assert.equal(r.status, 201, JSON.stringify(r.corpo));
  }
  for (const p of (await sec.get('/pre-matriculas?status=pendente')).corpo) if (cpfs.map((c) => c.replace(/\D/g, '')).includes(p.Cpf)) ids.push(p.PreMatriculaID);
  assert.equal((await sec.post(`/pre-matriculas/${ids[0]}/aprovar`, { turmaId: 3 })).status, 200);
  const lotada = await sec.post(`/pre-matriculas/${ids[1]}/aprovar`, { turmaId: 3 });
  assert.equal(lotada.status, 409);
  assert.ok(Array.isArray(lotada.corpo.detalhes.turmasComVaga));
  assert.equal((await sec.post(`/pre-matriculas/${ids[1]}/aprovar`, { turmaId: 1 })).status, 422); // curso diferente
  assert.equal((await sec.post(`/pre-matriculas/${ids[1]}/lista-espera`)).corpo.status, 'lista_espera');
});

test('chamada: valida data e faltas, salva e recarrega', async (t) => {
  const dia = hoje();
  if (!bimestreDaData(dia)) return t.skip('hoje está fora do calendário letivo');
  const prof = cliente();
  await prof.login('maria.prado');
  const lista = (await prof.get(`/chamadas?turmaId=1&disciplinaId=1&data=${dia}`)).corpo.alunos;
  assert.ok(lista.length > 0);

  const futuro = await prof.put('/chamadas', { turmaId: 1, disciplinaId: 1, data: '2026-12-31', qtdAulas: 2, faltas: [] });
  assert.equal(futuro.status, 422);
  const demais = await prof.put('/chamadas', { turmaId: 1, disciplinaId: 1, data: dia, qtdAulas: 2, faltas: [{ alunoId: lista[0].AlunoID, faltas: 3 }] });
  assert.equal(demais.status, 400);
  const estranho = await prof.put('/chamadas', { turmaId: 1, disciplinaId: 1, data: dia, qtdAulas: 2, faltas: [{ alunoId: 9, faltas: 1 }] });
  assert.equal(estranho.status, 400);

  const ok = await prof.put('/chamadas', { turmaId: 1, disciplinaId: 1, data: dia, qtdAulas: 2, faltas: [{ alunoId: lista[0].AlunoID, faltas: 2 }] });
  assert.equal(ok.status, 200, JSON.stringify(ok.corpo));
  const depois = (await prof.get(`/chamadas?turmaId=1&disciplinaId=1&data=${dia}`)).corpo;
  assert.equal(depois.aula.ChamadaFeita, 1);
  assert.equal(depois.alunos.find((a) => a.AlunoID === lista[0].AlunoID).Faltas, 2);
});

test('notas: rejeita nota fora da escala e calcula a média da turma', async () => {
  const prof = cliente();
  await prof.login('maria.prado');
  const alunos = (await prof.get('/notas?turmaId=1&disciplinaId=1&bimestre=1')).corpo.alunos;
  const corpo = (nota) => ({
    turmaId: 1, disciplinaId: 1, bimestre: 1, tipo: 'recuperacao', descricao: 'Recuperação teste', data: '2026-04-10',
    notas: alunos.map((a, i) => ({ alunoId: a.AlunoID, nota: i === 0 ? nota : null })),
  });
  assert.equal((await prof.put('/notas', corpo(11))).status, 400);
  assert.equal((await prof.put('/notas', { ...corpo(10), data: '2026-06-01' })).status, 422); // fora do bimestre
  assert.equal((await prof.put('/notas', corpo('10'))).status, 200);
  const medias = (await prof.get('/boletim/turma?turmaId=1&disciplinaId=1')).corpo.alunos;
  assert.equal(medias.find((a) => a.alunoId === alunos[0].AlunoID).bimestres[0].media, 10);
});

test('cancelar matrícula: exige a senha do coordenador e inativa o aluno', async () => {
  const sec = cliente();
  await sec.login('secretaria');
  const m = (await sec.get('/matriculas?status=ativa&busca=20260002')).corpo[0];
  assert.equal((await sec.post(`/matriculas/${m.MatriculaID}/cancelar`, { senha: 'errada', motivo: 'Transferência' })).status, 400);
  assert.equal((await sec.post(`/matriculas/${m.MatriculaID}/cancelar`, { senha: 'sanquim123', motivo: 'Transferência' })).status, 200);
  assert.equal((await cliente().login('20260002')).status, 403);
  const aluno = (await sec.get(`/alunos/${m.AlunoID}`)).corpo;
  assert.equal(aluno.Status, 'inativo');
});

test('secretaria redefine senha sem e-mail', async () => {
  const sec = cliente();
  await sec.login('secretaria');
  const u = (await sec.get('/usuarios?busca=ricardo')).corpo[0];
  const r = await sec.post(`/usuarios/${u.UsuarioID}/redefinir-senha`, {});
  assert.equal(r.status, 200);
  assert.equal((await cliente().login('ricardo.nogueira')).status, 401);
  const l = await cliente().login('ricardo.nogueira', r.corpo.senhaProvisoria);
  assert.equal(l.status, 200);
  assert.equal(l.corpo.usuario.trocarSenha, true);
});
