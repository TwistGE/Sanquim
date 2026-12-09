import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Botao, Busca, Campo, Card, Confirmar, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';

const vazio = { Nome: '', CursoID: '', CargaHoraria: '', Status: 'ativa' };

export default function Disciplinas() {
  const [cursoId, setCursoId] = useState('');
  const [busca, setBusca] = useState('');
  const lista = useApi('/disciplinas', { cursoId });
  const cursos = useApi('/cursos');
  const [editando, setEditando] = useState(null);
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((d) => !termo || d.Nome.toLowerCase().includes(termo));

  return (
    <>
      <PageHeader titulo="Disciplinas" descricao="A grade de cada curso."
        acoes={<Botao variante="primario" icone={Plus} onClick={() => setEditando({ CursoID: cursoId })}>Nova disciplina</Botao>} />
      <div className="filtros">
        <Busca valor={busca} onChange={setBusca} placeholder="Buscar disciplina" />
        <Selecao rotulo="Curso" vazio="Todos os cursos" value={cursoId} onChange={(e) => setCursoId(e.target.value)}
          opcoes={(cursos.dados ?? []).map((c) => ({ valor: c.CursoID, rotulo: c.Nome }))} />
      </div>
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="DisciplinaID" linhas={linhas} aoClicar={setEditando}
            colunas={[
              { chave: 'Nome', titulo: 'Disciplina', ordenar: true },
              { chave: 'Curso', titulo: 'Curso', ordenar: true },
              { chave: 'CargaHoraria', titulo: 'Carga horária', render: (l) => `${l.CargaHoraria} h`, ordenar: (l) => l.CargaHoraria },
              { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
            ]} />
        </Estado>
      </Card>
      {editando && <FormDisciplina disciplina={editando} cursos={cursos.dados ?? []} aoFechar={() => setEditando(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function FormDisciplina({ disciplina, cursos, aoFechar, aoSalvar }) {
  const toast = useToast();
  const novo = !disciplina.DisciplinaID;
  const form = useForm(Object.fromEntries(Object.keys(vazio).map((k) => [k, disciplina[k] ?? vazio[k]])));
  const [excluir, setExcluir] = useState(false);

  const salvar = () =>
    form.enviar(async (v) => {
      if (novo) await api.post('/disciplinas', v);
      else await api.put(`/disciplinas/${disciplina.DisciplinaID}`, v);
      toast.sucesso(novo ? 'Disciplina criada.' : 'Disciplina atualizada.');
      aoSalvar();
      aoFechar();
    });
  const remover = async () => {
    try {
      await api.del(`/disciplinas/${disciplina.DisciplinaID}`);
      toast.sucesso('Disciplina excluída.');
      aoSalvar();
      aoFechar();
    } catch (e) {
      toast.erro(e);
      setExcluir(false);
    }
  };

  return (
    <>
      <Modal titulo={novo ? 'Nova disciplina' : disciplina.Nome} aberto aoFechar={aoFechar}
        rodape={<>
          {!novo && <Botao icone={Trash2} className="btn--fantasma" onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="spacer" />
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar</Botao>
        </>}>
        <div className="form-grid">
          <Campo className="col-12" rotulo="Nome" obrigatorio {...form.campo('Nome')} />
          <Selecao className="col-12" rotulo="Curso" obrigatorio {...form.campo('CursoID')} opcoes={cursos.map((c) => ({ valor: c.CursoID, rotulo: c.Nome }))} />
          <Campo className="col-6" rotulo="Carga horária (h)" type="number" min="0" {...form.campo('CargaHoraria')} />
          <Selecao className="col-6" rotulo="Situação" vazio={false} {...form.campo('Status')} opcoes={[{ valor: 'ativa', rotulo: 'Ativa' }, { valor: 'inativa', rotulo: 'Inativa' }]} />
        </div>
      </Modal>
      <Confirmar aberto={excluir} titulo="Excluir disciplina" perigo textoConfirmar="Excluir" aoFechar={() => setExcluir(false)} aoConfirmar={remover}>
        Excluir <strong>{disciplina.Nome}</strong>? Se já houver aulas, notas ou planos, a exclusão é bloqueada; nesse caso, inative.
      </Confirmar>
    </>
  );
}
