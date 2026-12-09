import { useState } from 'react';
import { UserPlus, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Botao, Busca, Card, Estado, Modal, PageHeader, StatusBadge, Tabela } from '../../components/ui';
import { telefone } from '../../utils/formato';
import FormPessoa, { pessoaVazia, paraFormulario } from './FormPessoa';
import AcessoCriado from './AcessoCriado';

const professorVazio = { ...pessoaVazia, Status: 'ativo' };

export default function Professores() {
  const lista = useApi('/professores');
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState(null); // {} = novo
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((p) => !termo || `${p.Nome} ${p.Login ?? ''}`.toLowerCase().includes(termo));

  return (
    <>
      <PageHeader
        titulo="Professores"
        descricao="Ao cadastrar, o sistema cria o login (nome.sobrenome) com senha provisória. Atribua disciplinas na tela da turma."
        acoes={<Botao variante="primario" icone={UserPlus} onClick={() => setEditando({})}>Novo professor</Botao>}
      />
      <div className="filtros"><Busca valor={busca} onChange={setBusca} placeholder="Buscar professor" /></div>
      <Card flush>
        <Estado {...lista}>
          <Tabela
            chave="ProfessorID"
            linhas={linhas}
            aoClicar={setEditando}
            colunas={[
              { chave: 'Nome', titulo: 'Nome', ordenar: true },
              { chave: 'Login', titulo: 'Usuário', render: (l) => l.Login ?? <span className="muted">sem login</span> },
              { chave: 'Email', titulo: 'E-mail' },
              { chave: 'Telefone', titulo: 'Telefone', render: (l) => telefone(l.Telefone) },
              { chave: 'QtdAtribuicoes', titulo: 'Disciplinas', classe: 'center', ordenar: true },
              { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
            ]}
          />
        </Estado>
      </Card>
      {editando && <FormProfessor professor={editando} aoFechar={() => setEditando(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function FormProfessor({ professor, aoFechar, aoSalvar }) {
  const toast = useToast();
  const novo = !professor.ProfessorID;
  const form = useForm(novo ? professorVazio : { ...paraFormulario(professor, professorVazio), Status: professor.Status });
  const [acesso, setAcesso] = useState(null);

  const salvar = () =>
    form.enviar(async (v) => {
      if (novo) {
        const r = await api.post('/professores', v);
        setAcesso(r.acesso);
      } else {
        await api.put(`/professores/${professor.ProfessorID}`, v);
        toast.sucesso('Professor atualizado.');
        aoFechar();
      }
      aoSalvar();
    });

  if (acesso) return <AcessoCriado acesso={acesso} titulo="Professor cadastrado" nome={form.valores.Nome} aoFechar={aoFechar} />;

  return (
    <Modal titulo={novo ? 'Novo professor' : professor.Nome} aberto grande aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone={novo ? UserPlus : Pencil} carregando={form.enviando} onClick={salvar}>{novo ? 'Cadastrar' : 'Salvar'}</Botao></>}>
      <FormPessoa campo={form.campo} comStatus={!novo} />
      {!novo && form.valores.Status === 'inativo' && <p className="field__erro mt">Ao inativar, o login do professor é bloqueado.</p>}
    </Modal>
  );
}
