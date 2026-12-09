// Cadastro de alunos: lista com busca, ficha completa e edição.
import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Abas, Botao, Busca, Card, Carregando, Estado, Modal, PageHeader, StatusBadge, Tabela } from '../../components/ui';
import { cpf, data, telefone, cep } from '../../utils/formato';
import FormPessoa, { alunoVazio, paraFormulario } from './FormPessoa';

export default function Alunos() {
  const [status, setStatus] = useState('ativo');
  const [busca, setBusca] = useState('');
  const lista = useApi('/alunos', { status });
  const [ficha, setFicha] = useState(null);
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((a) => !termo || `${a.Nome} ${a.RA} ${a.Cpf}`.toLowerCase().includes(termo.replace(/[.-]/g, '')));

  return (
    <>
      <PageHeader
        titulo="Alunos"
        descricao="Novos alunos entram pela pré-matrícula ou pela tela Matrículas."
        acoes={<Link className="btn btn--primario" to="/secretaria/matriculas">Nova matrícula</Link>}
      />
      <Abas abas={[{ valor: 'ativo', rotulo: 'Ativos' }, { valor: 'inativo', rotulo: 'Inativos' }, { valor: '', rotulo: 'Todos' }]} ativa={status} onChange={setStatus} />
      <div className="filtros"><Busca valor={busca} onChange={setBusca} placeholder="Buscar por nome, RA ou CPF" /></div>
      <Card flush>
        <Estado {...lista}>
          <Tabela
            chave="AlunoID"
            linhas={linhas}
            aoClicar={(l) => setFicha(l.AlunoID)}
            colunas={[
              { chave: 'RA', titulo: 'RA', classe: 'num', ordenar: true },
              { chave: 'Nome', titulo: 'Nome', ordenar: true },
              { chave: 'Turma', titulo: 'Turma', ordenar: true, render: (l) => l.Turma ?? <span className="muted">sem matrícula</span> },
              { chave: 'Telefone', titulo: 'Telefone', render: (l) => telefone(l.Telefone) },
              { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
            ]}
          />
        </Estado>
      </Card>
      {ficha && <FichaAluno id={ficha} aoFechar={() => setFicha(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function FichaAluno({ id, aoFechar, aoSalvar }) {
  const toast = useToast();
  const aluno = useApi(`/alunos/${id}`);
  const [editando, setEditando] = useState(false);
  const form = useForm(alunoVazio);
  const a = aluno.dados;

  const editar = () => {
    form.setValores(paraFormulario(a, alunoVazio));
    setEditando(true);
  };
  const salvar = () =>
    form.enviar(async (v) => {
      await api.put(`/alunos/${id}`, v);
      toast.sucesso('Dados do aluno atualizados.');
      setEditando(false);
      aluno.recarregar();
      aoSalvar();
    });

  return (
    <Modal titulo={a ? a.Nome : 'Aluno'} aberto grande aoFechar={aoFechar}
      rodape={a && (editando
        ? <><Botao onClick={() => setEditando(false)}>Cancelar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar</Botao></>
        : <Botao icone={Pencil} onClick={editar}>Editar dados</Botao>)}>
      {aluno.carregando ? <Carregando /> : (
        <Estado {...aluno}>
          {a && (editando ? <FormPessoa campo={form.campo} aluno /> : (
            <div className="stack">
              <div className="grid grid-2">
                <dl className="dl">
                  <dt>RA</dt><dd>{a.RA}</dd>
                  <dt>Situação</dt><dd><StatusBadge status={a.Status} /></dd>
                  <dt>Nascimento</dt><dd>{data(a.DataNascimento)}</dd>
                  <dt>CPF</dt><dd>{cpf(a.Cpf)}</dd>
                  <dt>RG</dt><dd>{a.Rg ?? '—'}</dd>
                  <dt>Telefone</dt><dd>{telefone(a.Telefone)}</dd>
                  <dt>E-mail</dt><dd>{a.Email ?? '—'}</dd>
                </dl>
                <dl className="dl">
                  <dt>Endereço</dt><dd>{a.Endereco ?? '—'}</dd>
                  <dt>Bairro</dt><dd>{a.Bairro ?? '—'}</dd>
                  <dt>Cidade</dt><dd>{a.Cidade ?? '—'}</dd>
                  <dt>CEP</dt><dd>{cep(a.Cep)}</dd>
                  <dt>Responsável</dt><dd>{a.NomeResponsavel ?? '—'}</dd>
                  <dt>Tel. responsável</dt><dd>{telefone(a.TelefoneResponsavel)}</dd>
                </dl>
              </div>
              <h3>Histórico de matrículas</h3>
              <div className="card">
                <Tabela chave="MatriculaID" linhas={a.matriculas} rodape={false} vazio="Sem matrículas."
                  colunas={[
                    { chave: 'NumeroMatricula', titulo: 'Número' },
                    { chave: 'Turma', titulo: 'Turma' },
                    { chave: 'DataMatricula', titulo: 'Data', render: (l) => data(l.DataMatricula) },
                    { chave: 'Status', titulo: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
                    { chave: 'MotivoCancelamento', titulo: 'Observação', render: (l) => l.MotivoCancelamento ?? '—' },
                  ]} />
              </div>
            </div>
          ))}
        </Estado>
      )}
    </Modal>
  );
}
