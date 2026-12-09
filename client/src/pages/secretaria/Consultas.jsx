// Consulta detalhada (protótipo "Tela de consulta" do documento): escolhe a categoria e vê a tabela completa.
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Botao, Busca, Card, Estado, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';
import { cpf, data, telefone, cep } from '../../utils/formato';

const CATEGORIAS = {
  alunos: {
    rotulo: 'Alunos', url: '/alunos', chave: 'AlunoID', busca: (l) => `${l.Nome} ${l.RA} ${l.Cpf}`,
    colunas: [
      { chave: 'RA', titulo: 'RA', ordenar: true },
      { chave: 'Nome', titulo: 'Nome', ordenar: true },
      { chave: 'DataNascimento', titulo: 'Nascimento', render: (l) => data(l.DataNascimento) },
      { chave: 'Cpf', titulo: 'CPF', classe: 'nowrap', render: (l) => cpf(l.Cpf) },
      { chave: 'Rg', titulo: 'RG' },
      { chave: 'Endereco', titulo: 'Endereço', render: (l) => [l.Endereco, l.Bairro, l.Cidade].filter(Boolean).join(', ') },
      { chave: 'Cep', titulo: 'CEP', render: (l) => cep(l.Cep) },
      { chave: 'Telefone', titulo: 'Telefone', classe: 'nowrap', render: (l) => telefone(l.Telefone) },
      { chave: 'Turma', titulo: 'Turma', ordenar: true },
      { chave: 'Status', titulo: 'Matrícula', render: (l) => <StatusBadge status={l.Status} /> },
    ],
  },
  professores: {
    rotulo: 'Professores', url: '/professores', chave: 'ProfessorID', busca: (l) => `${l.Nome} ${l.Cpf}`,
    colunas: [
      { chave: 'Nome', titulo: 'Nome', ordenar: true },
      { chave: 'Cpf', titulo: 'CPF', classe: 'nowrap', render: (l) => cpf(l.Cpf) },
      { chave: 'Rg', titulo: 'RG' },
      { chave: 'Endereco', titulo: 'Endereço', render: (l) => [l.Endereco, l.Bairro, l.Cidade].filter(Boolean).join(', ') },
      { chave: 'Telefone', titulo: 'Telefone', classe: 'nowrap', render: (l) => telefone(l.Telefone) },
      { chave: 'Email', titulo: 'E-mail' },
      { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
    ],
  },
  matriculas: {
    rotulo: 'Matrículas', url: '/matriculas', chave: 'MatriculaID', busca: (l) => `${l.Aluno} ${l.RA} ${l.NumeroMatricula}`,
    colunas: [
      { chave: 'NumeroMatricula', titulo: 'Número', ordenar: true },
      { chave: 'RA', titulo: 'RA', ordenar: true },
      { chave: 'Aluno', titulo: 'Aluno', ordenar: true },
      { chave: 'Curso', titulo: 'Curso', ordenar: true },
      { chave: 'Turma', titulo: 'Turma', ordenar: true },
      { chave: 'Periodo', titulo: 'Período' },
      { chave: 'DataMatricula', titulo: 'Data', render: (l) => data(l.DataMatricula) },
      { chave: 'Status', titulo: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
    ],
  },
  turmas: {
    rotulo: 'Turmas', url: '/turmas', chave: 'TurmaID', busca: (l) => `${l.Nome} ${l.Curso}`,
    colunas: [
      { chave: 'Nome', titulo: 'Turma', ordenar: true },
      { chave: 'Curso', titulo: 'Curso', ordenar: true },
      { chave: 'Periodo', titulo: 'Período' },
      { chave: 'AnoLetivo', titulo: 'Ano' },
      { chave: 'Matriculados', titulo: 'Alunos', ordenar: true },
      { chave: 'Vagas', titulo: 'Vagas' },
      { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
    ],
  },
};

export default function Consultas() {
  const [categoria, setCategoria] = useState('alunos');
  const [busca, setBusca] = useState('');
  const cfg = CATEGORIAS[categoria];
  const lista = useApi(cfg.url);
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((l) => !termo || cfg.busca(l).toLowerCase().includes(termo));

  return (
    <>
      <PageHeader titulo="Consultas" descricao="Dados completos para conferência e impressão."
        acoes={<Botao icone={Printer} onClick={() => window.print()}>Imprimir</Botao>} />
      <div className="filtros nao-imprimir">
        <Selecao rotulo="Categoria" vazio={false} value={categoria} onChange={(e) => { setCategoria(e.target.value); setBusca(''); }}
          opcoes={Object.entries(CATEGORIAS).map(([valor, c]) => ({ valor, rotulo: c.rotulo }))} />
        <Busca valor={busca} onChange={setBusca} placeholder={`Buscar em ${cfg.rotulo.toLowerCase()}`} />
      </div>
      <Card flush>
        <Estado {...lista}>
          <Tabela key={categoria} chave={cfg.chave} linhas={linhas} colunas={cfg.colunas} />
        </Estado>
      </Card>
    </>
  );
}
