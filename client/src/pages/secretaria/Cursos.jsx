import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { AreaTexto, Botao, Campo, Card, Confirmar, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';

const vazio = { Nome: '', CargaHoraria: '', Status: 'ativo', Descricao: '', PeriodoID: '' };

export default function Cursos() {
  const lista = useApi('/cursos');
  const periodos = useApi('/periodos');
  const [editando, setEditando] = useState(null);
  return (
    <>
      <PageHeader titulo="Cursos" descricao="Cursos oferecidos pelo colégio. Cursos inativos não aparecem na pré-matrícula."
        acoes={<Botao variante="primario" icone={Plus} onClick={() => setEditando({})}>Novo curso</Botao>} />
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="CursoID" linhas={lista.dados ?? []} aoClicar={setEditando}
            colunas={[
              { chave: 'Nome', titulo: 'Curso', ordenar: true },
              { chave: 'Periodo', titulo: 'Período', render: (l) => l.Periodo ?? '—' },
              { chave: 'CargaHoraria', titulo: 'Carga horária', render: (l) => `${l.CargaHoraria} h`, ordenar: (l) => l.CargaHoraria },
              { chave: 'QtdDisciplinas', titulo: 'Disciplinas', classe: 'center' },
              { chave: 'QtdTurmas', titulo: 'Turmas', classe: 'center' },
              { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
            ]} />
        </Estado>
      </Card>
      {editando && <FormCurso curso={editando} periodos={periodos.dados ?? []} aoFechar={() => setEditando(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function FormCurso({ curso, periodos, aoFechar, aoSalvar }) {
  const toast = useToast();
  const novo = !curso.CursoID;
  const form = useForm(novo ? vazio : Object.fromEntries(Object.keys(vazio).map((k) => [k, curso[k] ?? ''])));
  const [excluir, setExcluir] = useState(false);

  const salvar = () =>
    form.enviar(async (v) => {
      if (novo) await api.post('/cursos', v);
      else await api.put(`/cursos/${curso.CursoID}`, v);
      toast.sucesso(novo ? 'Curso criado.' : 'Curso atualizado.');
      aoSalvar();
      aoFechar();
    });
  const remover = async () => {
    try {
      await api.del(`/cursos/${curso.CursoID}`);
      toast.sucesso('Curso excluído.');
      aoSalvar();
      aoFechar();
    } catch (e) {
      toast.erro(e);
      setExcluir(false);
    }
  };

  return (
    <>
      <Modal titulo={novo ? 'Novo curso' : curso.Nome} aberto aoFechar={aoFechar}
        rodape={<>
          {!novo && <Botao icone={Trash2} className="btn--fantasma" onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="spacer" />
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar</Botao>
        </>}>
        <div className="form-grid">
          <Campo className="col-12" rotulo="Nome do curso" obrigatorio {...form.campo('Nome')} />
          <Campo className="col-4" rotulo="Carga horária (h)" type="number" min="0" obrigatorio {...form.campo('CargaHoraria')} />
          <Selecao className="col-4" rotulo="Período" vazio="Não definido" {...form.campo('PeriodoID')} opcoes={periodos.map((p) => ({ valor: p.PeriodoID, rotulo: p.Nome }))} />
          <Selecao className="col-4" rotulo="Situação" vazio={false} {...form.campo('Status')} opcoes={[{ valor: 'ativo', rotulo: 'Ativo' }, { valor: 'inativo', rotulo: 'Inativo' }]} />
          <AreaTexto className="col-12" rotulo="Descrição" ajuda="Aparece para o candidato na pré-matrícula." {...form.campo('Descricao')} />
        </div>
      </Modal>
      <Confirmar aberto={excluir} titulo="Excluir curso" perigo textoConfirmar="Excluir" aoFechar={() => setExcluir(false)} aoConfirmar={remover}>
        Excluir o curso <strong>{curso.Nome}</strong>? Só é possível se não houver disciplinas, turmas ou matrículas ligadas a ele. Caso haja, prefira inativar.
      </Confirmar>
    </>
  );
}
