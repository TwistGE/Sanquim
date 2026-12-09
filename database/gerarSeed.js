// Gera database/seed.sql (dados de exemplo) e os arquivos de exemplo em database/seed-files.
// Uso: node database/gerarSeed.js
// O seed.sql já vem pronto no projeto; este script só é necessário para mudar os dados.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Senha de todos os usuários de exemplo: sanquim123 (hash bcrypt)
const HASH = '$2b$10$w4hKA0kHVQWezH0rqxcYAuZaJyqKyqyCzkVbMgpMblAdhcD6ZzCQ2';

// Gerador pseudoaleatório fixo: o seed sai igual toda vez.
let semente = 20261208;
const rand = () => ((semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const insert = (tabela, cols, rows) =>
  `INSERT INTO ${tabela} (${cols.join(', ')}) VALUES\n` + rows.map((r) => '  (' + r.map(q).join(', ') + ')').join(',\n') + ';\n';

function cpfValido(base9) {
  const d = base9.split('').map(Number);
  const dv = (n) => {
    const s = d.slice(0, n).reduce((acc, x, i) => acc + x * (n + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  d.push(dv(9));
  d.push(dv(10));
  return d.join('');
}
let cpfSeq = 123456780;
const novoCpf = () => cpfValido(String(cpfSeq++ * 7 % 999999999).padStart(9, '3'));

const fmt = (d) => d.toISOString().slice(0, 10);
const addDias = (d, n) => new Date(d.getTime() + n * 86400000);

let sql = `-- Dados de exemplo gerados por database/gerarSeed.js\n-- Senha de todos os usuários: sanquim123\nUSE sanquim;\nSET NAMES utf8mb4;\n\n`;

// ---------------- Estrutura -----------------
sql += insert('Periodos', ['PeriodoID', 'Nome'], [[1, 'Manhã'], [2, 'Tarde'], [3, 'Noite']]);

const cursos = [
  [1, 'Técnico em Informática', 1200, 'ativo', 'Formação em programação, banco de dados, redes e desenvolvimento web.', 1],
  [2, 'Técnico em Administração', 1000, 'ativo', 'Gestão de pessoas, finanças, marketing e rotinas administrativas.', 3],
  [3, 'Técnico em Enfermagem', 1800, 'ativo', 'Cuidados de enfermagem, saúde coletiva e primeiros socorros.', 2],
];
sql += insert('Cursos', ['CursoID', 'Nome', 'CargaHoraria', 'Status', 'Descricao', 'PeriodoID'], cursos);

const disciplinas = [
  [1, 'Lógica de Programação', 1, 120], [2, 'Banco de Dados', 1, 120], [3, 'Desenvolvimento Web', 1, 120],
  [4, 'Redes de Computadores', 1, 80], [5, 'Língua Portuguesa', 1, 80], [6, 'Matemática', 1, 80],
  [7, 'Gestão de Pessoas', 2, 80], [8, 'Contabilidade', 2, 80], [9, 'Marketing', 2, 80],
  [10, 'Matemática Financeira', 2, 80], [11, 'Língua Portuguesa', 2, 80],
  [12, 'Anatomia e Fisiologia', 3, 120], [13, 'Fundamentos de Enfermagem', 3, 160], [14, 'Saúde Coletiva', 3, 80],
  [15, 'Ética Profissional', 3, 40], [16, 'Primeiros Socorros', 3, 80],
];
sql += insert('Disciplinas', ['DisciplinaID', 'Nome', 'CursoID', 'CargaHoraria', 'Status'], disciplinas.map((d) => [...d, 'ativa']));

const turmas = [
  [1, '1º A - Informática', 1, 1, 2026, 30],
  [2, '2º A - Administração', 2, 3, 2026, 30],
  [3, '1º B - Enfermagem', 3, 2, 2026, 10],
];
sql += insert('Turmas', ['TurmaID', 'Nome', 'CursoID', 'PeriodoID', 'AnoLetivo', 'Vagas', 'Status'], turmas.map((t) => [...t, 'ativa']));

// ---------------- Pessoas -----------------
const cidades = [['Mogi Mirim', '13800'], ['Mogi Guaçu', '13840'], ['Itapira', '13970']];
const ruas = ['Rua Padre Roque', 'Av. Brasil', 'Rua José Bonifácio', 'Rua Santa Cruz', 'Rua XV de Novembro', 'Av. Adib Chaib', 'Rua Conde de Parnaíba'];
const bairros = ['Centro', 'Jardim Santa Helena', 'Vila São José', 'Parque da Imprensa', 'Jardim Planalto', 'Mirante'];

const professores = [
  [1, 'Maria Aparecida Prado', 'maria.prado'],
  [2, 'Ricardo Nogueira', 'ricardo.nogueira'],
  [3, 'Fernanda Lopes', 'fernanda.lopes'],
  [4, 'Carlos Eduardo Ramos', 'carlos.ramos'],
  [5, 'Juliana Batista', 'juliana.batista'],
];
const endereco = () => {
  const [cid, cep] = pick(cidades);
  return [`${pick(ruas)}, ${Math.floor(rand() * 900) + 10}`, pick(bairros), cid, cep + String(Math.floor(rand() * 900) + 100)];
};
const fone = () => `199${String(Math.floor(rand() * 90000000) + 10000000)}`;
sql += insert(
  'Professores',
  ['ProfessorID', 'Nome', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Email', 'Telefone', 'Status'],
  professores.map(([id, nome, login]) => [id, nome, novoCpf(), String(30000000 + id * 1234567), ...endereco(), `${login}@sanquim.edu.br`, fone(), 'ativo'])
);
sql += insert('Coordenadores', ['CoordenadorID', 'Nome', 'Email'], [[1, 'Ana Beatriz Souza', 'secretaria@sanquim.edu.br']]);

const nomesAlunos = [
  'João Silva', 'Ana Clara Martins', 'Bruno Oliveira', 'Camila Ferreira', 'Diego Santos', 'Eduarda Costa', 'Felipe Almeida', 'Gabriela Rocha',
  'Henrique Barbosa', 'Isabela Ribeiro', 'Lucas Carvalho', 'Mariana Gomes', 'Nicolas Pereira', 'Olívia Mendes', 'Pedro Henrique Dias', 'Rafaela Teixeira',
  'Samuel Cardoso', 'Tainá Moreira', 'Vinícius Araújo', 'Yasmin Correia', 'Arthur Lima', 'Beatriz Nunes', 'Caio Monteiro', 'Débora Castro',
  'Leandro Vieira',
];
const responsaveis = ['Cláudia', 'Roberto', 'Sandra', 'Marcos', 'Patrícia', 'Antônio', 'Regina', 'Paulo'];
const alunos = nomesAlunos.map((nome, i) => {
  const id = i + 1;
  const ano = id <= 8 || id > 16 ? 2010 : 2009;
  const nasc = `${ano}-${String((id % 12) + 1).padStart(2, '0')}-${String((id * 3) % 27 + 1).padStart(2, '0')}`;
  const sobrenome = nome.split(' ').slice(-1)[0];
  const ra = `2026${String(id).padStart(4, '0')}`;
  const email = nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ /g, '.') + '@aluno.sanquim.edu.br';
  return [id, ra, nome, nasc, novoCpf(), String(40000000 + id * 765432), ...endereco(), email, fone(), `${pick(responsaveis)} ${sobrenome}`, fone(), id === 25 ? 'inativo' : 'ativo'];
});
sql += insert(
  'Alunos',
  ['AlunoID', 'RA', 'Nome', 'DataNascimento', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Email', 'Telefone', 'NomeResponsavel', 'TelefoneResponsavel', 'Status'],
  alunos
);

const usuarios = [[1, 'secretaria', HASH, 'coordenador', null, null, 1]];
professores.forEach(([id, , login]) => usuarios.push([usuarios.length + 1, login, HASH, 'professor', null, id, null]));
alunos.forEach((a) => usuarios.push([usuarios.length + 1, a[1], HASH, 'aluno', a[0], null, null]));
sql += insert(
  'Usuarios',
  ['UsuarioID', 'Login', 'SenhaHash', 'Perfil', 'AlunoID', 'ProfessorID', 'CoordenadorID', 'Status'],
  usuarios.map((u) => [...u, u[4] === 25 ? 'bloqueado' : 'ativo'])
);
const usuarioDoProfessor = (pid) => usuarios.find((u) => u[5] === pid)[0];
const usuarioDoAluno = (aid) => usuarios.find((u) => u[4] === aid)[0];

// ---------------- Matrículas -----------------
const turmaDoAluno = (id) => (id <= 8 ? 1 : id <= 16 ? 2 : id <= 24 ? 3 : 1);
const matriculas = alunos.map((a) => {
  const id = a[0];
  const t = turmaDoAluno(id);
  return [id, `M2026-${String(id).padStart(4, '0')}`, id, turmas[t - 1][2], t, '2026-02-02',
    id === 25 ? 'cancelada' : 'ativa', id === 25 ? '2026-06-15 10:30:00' : null, id === 25 ? 'Transferência para outra rede de ensino.' : null];
});
sql += insert('Matriculas', ['MatriculaID', 'NumeroMatricula', 'AlunoID', 'CursoID', 'TurmaID', 'DataMatricula', 'Status', 'DataCancelamento', 'MotivoCancelamento'], matriculas);

// ---------------- Professor responsável -----------------
const atribuicoes = [
  // [turma, disciplina, professor]
  [1, 1, 1], [1, 2, 1], [1, 3, 2], [1, 4, 2], [1, 5, 3], [1, 6, 3],
  [2, 7, 4], [2, 8, 4], [2, 9, 4], [2, 10, 3], [2, 11, 3],
  [3, 12, 5], [3, 13, 5], [3, 14, 5], [3, 15, 5], [3, 16, 5],
];
sql += insert('ProfessorResponsavel', ['ID', 'ProfessorID', 'DisciplinaID', 'TurmaID', 'PeriodoInicial', 'PeriodoFinal'],
  atribuicoes.map(([t, d, p], i) => [i + 1, p, d, t, '2026-02-01', '2026-12-18']));

// ---------------- Planos, aulas e frequência -----------------
const temas = {
  1: ['Algoritmos e fluxogramas', 'Estruturas condicionais', 'Laços de repetição', 'Vetores e matrizes', 'Funções e parâmetros', 'Revisão para avaliação', 'Recursão', 'Projeto final'],
  2: ['Modelo conceitual', 'Modelo lógico e normalização', 'Comandos DDL', 'SELECT com JOIN', 'Funções de agregação', 'Revisão para avaliação', 'Views e índices', 'Projeto do banco'],
  3: ['HTML semântico', 'CSS Flexbox', 'CSS Grid e responsividade', 'JavaScript e DOM', 'Requisições com fetch', 'Revisão para avaliação', 'Introdução ao React', 'Projeto final'],
  4: ['Modelo OSI', 'Protocolo TCP/IP', 'Endereçamento IPv4', 'Sub-redes', 'Cabeamento estruturado', 'Revisão para avaliação', 'Redes sem fio', 'Segurança de redes'],
  5: ['Gêneros textuais', 'Coesão e coerência', 'Concordância verbal', 'Redação dissertativa', 'Interpretação de texto', 'Revisão para avaliação', 'Literatura modernista', 'Produção de texto'],
  6: ['Funções do 1º grau', 'Funções do 2º grau', 'Progressão aritmética', 'Progressão geométrica', 'Trigonometria', 'Revisão para avaliação', 'Matrizes', 'Estatística básica'],
  7: ['Recrutamento e seleção', 'Treinamento e desenvolvimento', 'Avaliação de desempenho', 'Clima organizacional', 'Liderança', 'Revisão para avaliação', 'Legislação trabalhista', 'Estudo de caso'],
  8: ['Patrimônio e balanço', 'Plano de contas', 'Lançamentos contábeis', 'DRE', 'Custos', 'Revisão para avaliação', 'Fluxo de caixa', 'Estudo de caso'],
  9: ['Mix de marketing', 'Pesquisa de mercado', 'Segmentação', 'Marketing digital', 'Comportamento do consumidor', 'Revisão para avaliação', 'Branding', 'Plano de marketing'],
  10: ['Porcentagem', 'Juros simples', 'Juros compostos', 'Descontos', 'Sistemas de amortização', 'Revisão para avaliação', 'Investimentos', 'Estudo de caso'],
  11: ['Comunicação empresarial', 'Redação oficial', 'Concordância nominal', 'Ofícios e e-mails', 'Argumentação', 'Revisão para avaliação', 'Apresentações orais', 'Produção de relatório'],
  12: ['Sistema esquelético', 'Sistema muscular', 'Sistema circulatório', 'Sistema respiratório', 'Sistema nervoso', 'Revisão para avaliação', 'Sistema digestório', 'Sistema endócrino'],
  13: ['Sinais vitais', 'Higiene e conforto', 'Administração de medicamentos', 'Curativos', 'Biossegurança', 'Revisão para avaliação', 'Prevenção de lesões', 'Prática supervisionada'],
  14: ['SUS: princípios', 'Vigilância epidemiológica', 'Imunização', 'Saúde da família', 'Educação em saúde', 'Revisão para avaliação', 'Doenças transmissíveis', 'Indicadores de saúde'],
  15: ['Código de ética', 'Sigilo profissional', 'Direitos do paciente', 'Responsabilidade legal', 'Bioética', 'Revisão para avaliação', 'Relações de trabalho', 'Estudo de caso'],
  16: ['Avaliação da cena', 'Suporte básico de vida', 'Hemorragias', 'Fraturas', 'Queimaduras', 'Revisão para avaliação', 'Engasgo', 'Simulação prática'],
};

// Aulas semanais: 6 já dadas (26/10 a 04/12) + 2 futuras (planejadas)
const inicio = new Date('2026-10-26T12:00:00Z'); // segunda-feira
const planos = [];
const aulas = [];
const freq = [];
atribuicoes.forEach(([t, d, p], idx) => {
  const diaSemana = idx % 5; // segunda a sexta
  for (let s = 0; s < 8; s++) {
    const data = fmt(addDias(inicio, s * 7 + diaSemana));
    const tema = temas[d][s];
    const planoId = planos.length + 1;
    planos.push([planoId, d, t, p, data, 4, tema,
      `Compreender ${tema.toLowerCase()} e aplicar o conteúdo em exercícios.`,
      `${tema}: conceitos, exemplos e exercícios guiados.`,
      'Aula expositiva dialogada seguida de atividade prática em grupo.',
      'Quadro, projetor e material impresso.',
      'Participação e exercícios entregues ao final da aula.']);
    if (data < '2026-12-08') {
      const aulaId = aulas.length + 1;
      const ocorrencia = s === 2 && idx % 4 === 0 ? 'Aula iniciada com 15 minutos de atraso por falta de energia.' : null;
      aulas.push([aulaId, t, d, p, planoId, data, 2, tema, `${tema}: conteúdo previsto foi ministrado conforme o plano.`, s === 5 ? 'Turma participativa; revisar o tema na próxima aula.' : null, ocorrencia, 1, 1]);
      alunos.filter((a) => turmaDoAluno(a[0]) === t && a[0] !== 25).forEach((a) => {
        let faltas = rand() < 0.1 ? (rand() < 0.5 ? 1 : 2) : 0;
        if (a[0] === 13) faltas = rand() < 0.6 ? 2 : faltas; // aluno com muitas faltas
        freq.push([aulaId, a[0], faltas]);
      });
    }
  }
});
sql += insert('PlanoDeAula', ['PlanoID', 'DisciplinaID', 'TurmaID', 'ProfessorID', 'Data', 'Bimestre', 'AssuntoAula', 'Objetivos', 'Conteudo', 'Metodologia', 'Recursos', 'Avaliacao'], planos);
sql += insert('Aulas', ['AulaID', 'TurmaID', 'DisciplinaID', 'ProfessorID', 'PlanoID', 'DataAula', 'QtdAulas', 'Tema', 'ConteudoMinistrado', 'Observacoes', 'Ocorrencias', 'AulaDada', 'ChamadaFeita'], aulas);
sql += insert('Frequencia', ['AulaID', 'AlunoID', 'Faltas'], freq);

// ---------------- Notas -----------------
const avaliacoes = [
  [1, 'prova', 'Prova bimestral', '2026-04-08'], [1, 'trabalho', 'Trabalho em grupo', '2026-03-25'],
  [2, 'prova', 'Prova bimestral', '2026-06-24'], [2, 'trabalho', 'Trabalho em grupo', '2026-06-10'],
  [3, 'prova', 'Prova bimestral', '2026-09-23'], [3, 'trabalho', 'Trabalho em grupo', '2026-09-09'],
  [4, 'trabalho', 'Trabalho em grupo', '2026-11-18'],
];
const notas = [];
atribuicoes.forEach(([t, d, p]) => {
  alunos.filter((a) => turmaDoAluno(a[0]) === t && a[0] !== 25).forEach((a) => {
    const base = a[0] === 13 ? 5 : a[0] % 5 === 0 ? 5.5 : 6.5 + (a[0] % 3);
    avaliacoes.forEach(([bim, tipo, desc, data]) => {
      const nota = Math.max(0, Math.min(10, base + (rand() * 3 - 1.2)));
      notas.push([d, t, p, a[0], bim, tipo, desc, Math.round(nota * 2) / 2, data]);
    });
  });
});
sql += insert('Atividades', ['DisciplinaID', 'TurmaID', 'ProfessorID', 'AlunoID', 'Bimestre', 'Tipo', 'Descricao', 'Nota', 'Data'], notas);

// ---------------- Pré-matrículas -----------------
const pre = [
  [1, 'PM2026000101', 'Laura Fernandes', '2011-05-14', novoCpf(), '51234567', 'Rua das Flores, 120', 'Centro', 'Mogi Mirim', '13800120', '19991234567', 'laura.fernandes@email.com', 'Regina Fernandes', '19998887766', 'E.E. Monsenhor Nora', '1º ano', 1, 1, 'pendente', null, '2026-12-01 09:15:00'],
  [2, 'PM2026000102', 'Gustavo Henrique Pires', '2011-02-03', novoCpf(), '52345678', 'Av. Brasil, 845', 'Jardim Planalto', 'Mogi Guaçu', '13840300', '19992345678', 'gustavo.pires@email.com', 'Marcos Pires', '19997776655', 'E.M. Professora Ana Isabel', '1º ano', 3, 2, 'pendente', null, '2026-12-03 14:40:00'],
  [3, 'PM2026000103', 'Sofia Andrade', '2010-11-22', novoCpf(), '53456789', 'Rua Santa Cruz, 77', 'Vila São José', 'Mogi Mirim', '13800450', '19993456789', 'sofia.andrade@email.com', 'Paula Andrade', '19996665544', 'Colégio Objetivo', '2º ano', 2, 3, 'complemento', 'Falta o histórico escolar. Envie o documento pela consulta do protocolo.', '2026-11-25 10:05:00'],
  [4, 'PM2026000104', 'Rodrigo Matos', '2011-07-09', novoCpf(), '54567890', 'Rua XV de Novembro, 300', 'Centro', 'Itapira', '13970100', '19994567890', 'rodrigo.matos@email.com', 'Sílvia Matos', '19995554433', 'E.E. Elias Mello Ayres', '1º ano', 1, 1, 'recusada', 'Documentação de outro candidato anexada por engano. Faça uma nova pré-matrícula.', '2026-11-20 16:20:00'],
];
sql += insert('PreMatriculas', ['PreMatriculaID', 'Protocolo', 'Nome', 'DataNascimento', 'Cpf', 'Rg', 'Endereco', 'Bairro', 'Cidade', 'Cep', 'Telefone', 'Email', 'NomeResponsavel', 'TelefoneResponsavel', 'EscolaOrigem', 'SerieDesejada', 'CursoID', 'PeriodoID', 'Status', 'Justificativa', 'DataSolicitacao'], pre);
sql += `UPDATE PreMatriculas SET DataAnalise = DATE_ADD(DataSolicitacao, INTERVAL 2 DAY), AnalisadoPor = 1 WHERE Status IN ('complemento','recusada');\n`;

// Arquivos de exemplo (PDF simples de uma página)
const pdf = (texto) => {
  const conteudo = `BT /F1 18 Tf 60 760 Td (${texto.replace(/[()\\]/g, '')}) Tj ET`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
};
const arquivosDir = join(here, 'seed-files');
mkdirSync(arquivosDir, { recursive: true });
const arquivo = (nome, texto) => { const c = pdf(texto); writeFileSync(join(arquivosDir, nome), c, 'latin1'); return c.length; };

const docs = [];
const tiposDoc = [['RG', 'rg'], ['Comprovante de residência', 'comprovante'], ['Histórico escolar', 'historico']];
pre.forEach(([id, protocolo, nome]) => {
  tiposDoc.forEach(([tipo, slug]) => {
    if (id === 3 && slug === 'historico') return;
    const fname = `seed-${protocolo}-${slug}.pdf`;
    docs.push([id, tipo, `${slug}.pdf`, fname, arquivo(fname, `${tipo} - ${nome} (documento de exemplo)`)]);
  });
});
sql += insert('Documentos', ['PreMatriculaID', 'TipoDocumento', 'NomeArquivo', 'CaminhoArquivo', 'Tamanho'], docs);

// ---------------- Materiais e mensagens -----------------
const materiais = [
  [1, 2, 'Lista de exercícios - SQL com JOIN', 'Exercícios para praticar consultas com INNER e LEFT JOIN.', 'lista-sql-join.pdf', 'seed-material-1.pdf', usuarioDoProfessor(1), '2026-11-17 19:00:00'],
  [1, 3, 'Apostila de CSS Grid', 'Resumo com exemplos de layouts responsivos.', 'apostila-css-grid.pdf', 'seed-material-2.pdf', usuarioDoProfessor(2), '2026-11-04 08:30:00'],
  [2, 8, 'Modelo de DRE', 'Planilha-modelo explicada em aula.', 'modelo-dre.pdf', 'seed-material-3.pdf', usuarioDoProfessor(4), '2026-11-20 20:10:00'],
  [3, 16, 'Protocolo de suporte básico de vida', 'Passo a passo revisado em aula prática.', 'protocolo-sbv.pdf', 'seed-material-4.pdf', usuarioDoProfessor(5), '2026-11-12 14:00:00'],
];
sql += insert('Materiais', ['TurmaID', 'DisciplinaID', 'Titulo', 'Descricao', 'NomeArquivo', 'CaminhoArquivo', 'Tamanho', 'EnviadoPor', 'CriadoEm'],
  materiais.map((m) => [m[0], m[1], m[2], m[3], m[4], m[5], arquivo(m[5], m[2]), m[6], m[7]]));

const msgs = [
  [usuarioDoAluno(1), 'Documentos', 'Declaração de matrícula', 'Preciso da declaração de matrícula para o transporte escolar.', 'respondida', 'Sua declaração está pronta. Retire na secretaria ou peça ao coordenador uma cópia impressa.', 1, '2026-11-28 10:00:00', '2026-11-28 15:20:00'],
  [usuarioDoAluno(13), 'Frequência', 'Justificativa de faltas', 'Estive doente nas últimas semanas e tenho atestado médico. Como faço para justificar as faltas?', 'aberta', null, null, '2026-12-04 08:45:00', null],
  [usuarioDoProfessor(3), 'Sala de aula', 'Projetor da sala 4', 'O projetor da sala 4 não está ligando. Podem verificar antes da aula de quinta?', 'aberta', null, null, '2026-12-07 13:10:00', null],
];
sql += insert('Mensagens', ['RemetenteID', 'Topico', 'Assunto', 'Conteudo', 'Status', 'Resposta', 'RespondidoPor', 'CriadoEm', 'RespondidoEm'], msgs);

writeFileSync(join(here, 'seed.sql'), sql, 'utf8');
console.log(`seed.sql gerado: ${planos.length} planos, ${aulas.length} aulas, ${freq.length} frequências, ${notas.length} notas.`);
