// Caso de uso "Registrar Planos de Aula". A secretaria vê os planos de todos os professores.
import { useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Abas, AreaTexto, Badge, Botao, Campo, Card, Confirmar, Estado, Modal, PageHeader, Tabela } from '../../components/ui';
import SeletorTurma, { chaveTD, separarTD, useMinhasTurmas } from '../../components/SeletorTurma';
import { data as fmtData, diaSemana, hojeISO } from '../../utils/formato';

export default function Planos() {
  const { usuario } = useAuth();
  const ehProfessor = usuario.perfil === 'professor';
  const turmas = useMinhasTurmas();
  const [td, setTd] = useState('');
  const [periodo, setPeriodo] = useState('proximos');
  const { turmaId, disciplinaId } = separarTD(td);
  const hoje = hojeISO();
  const filtroData = periodo === 'proximos' ? { de: hoje } : periodo === 'anteriores' ? { ate: hoje } : {};
  const planos = useApi('/planos', { turmaId, disciplinaId, ...filtroData });
  const [editando, setEditando] = useState(null);

  const linhas = periodo === 'proximos' ? [...(planos.dados ?? [])].reverse() : planos.dados ?? [];

  return (
    <>
      <PageHeader
        titulo="Planos de aula"
        descricao={ehProfessor ? 'Organize o conteúdo de cada aula. O plano do dia é sugerido ao registrar a aula ministrada.' : 'Planos cadastrados pelos professores.'}
        acoes={<Botao variante="primario" icone={Plus} onClick={() => setEditando({ td })} disabled={!turmas.dados?.length}>Novo plano</Botao>}
      />
      <div className="filtros">
        <div style={{ minWidth: 320 }}>
          <SeletorTurma atribuicoes={turmas.dados ?? []} valor={td} onChange={setTd} autoSelecionar={false} vazio="Todas as turmas e disciplinas" mostrarProfessor={!ehProfessor} />
        </div>
      </div>
      <Abas abas={[{ valor: 'proximos', rotulo: 'Próximas aulas' }, { valor: 'anteriores', rotulo: 'Aulas anteriores' }, { valor: 'todos', rotulo: 'Todos' }]} ativa={periodo} onChange={setPeriodo} />
      <Card flush>
        <Estado {...planos}>
          <Tabela chave="PlanoID" linhas={linhas} aoClicar={(p) => setEditando({ plano: p })} vazio="Nenhum plano de aula."
            colunas={[
              { chave: 'Data', titulo: 'Data', classe: 'nowrap', ordenar: true, render: (l) => <>{fmtData(l.Data)}<div className="small muted">{diaSemana(l.Data)}</div></> },
              { chave: 'Turma', titulo: 'Turma', ordenar: true },
              { chave: 'Disciplina', titulo: 'Disciplina', ordenar: true },
              { chave: 'AssuntoAula', titulo: 'Assunto' },
              ...(ehProfessor ? [] : [{ chave: 'Professor', titulo: 'Professor', ordenar: true }]),
              { chave: 'Bimestre', titulo: 'Bim.', classe: 'center' },
              { chave: 'AulaDada', titulo: '', render: (l) => (l.AulaDada ? <Badge tipo="ok"><CheckCircle2 size={12} /> dada</Badge> : null) },
            ]} />
        </Estado>
      </Card>
      {editando && <FormPlano {...editando} atribuicoes={turmas.dados ?? []} aoFechar={() => setEditando(null)} aoSalvar={planos.recarregar} />}
    </>
  );
}

function FormPlano({ plano, td: tdInicial, atribuicoes, aoFechar, aoSalvar }) {
  const toast = useToast();
  const novo = !plano;
  const [td, setTd] = useState(plano ? chaveTD(plano) : tdInicial || '');
  const form = useForm(
    novo
      ? { Data: hojeISO(), AssuntoAula: '', Objetivos: '', Conteudo: '', Metodologia: '', Recursos: '', Avaliacao: '' }
      : Object.fromEntries(['Data', 'AssuntoAula', 'Objetivos', 'Conteudo', 'Metodologia', 'Recursos', 'Avaliacao'].map((k) => [k, plano[k] ?? '']))
  );
  const [excluir, setExcluir] = useState(false);

  const salvar = () =>
    form.enviar(async (v) => {
      const { turmaId, disciplinaId } = separarTD(td);
      const corpo = { ...v, TurmaID: turmaId, DisciplinaID: disciplinaId };
      if (novo) await api.post('/planos', corpo);
      else await api.put(`/planos/${plano.PlanoID}`, corpo);
      toast.sucesso(novo ? 'Plano de aula registrado.' : 'Plano atualizado.');
      aoSalvar();
      aoFechar();
    });
  const remover = async () => {
    try {
      await api.del(`/planos/${plano.PlanoID}`);
      toast.sucesso('Plano excluído.');
      aoSalvar();
      aoFechar();
    } catch (e) {
      toast.erro(e);
    }
  };

  return (
    <>
      <Modal titulo={novo ? 'Novo plano de aula' : 'Plano de aula'} aberto grande aoFechar={aoFechar}
        rodape={<>
          {!novo && <Botao className="btn--fantasma" icone={Trash2} onClick={() => setExcluir(true)}>Excluir</Botao>}
          <span className="spacer" />
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar plano</Botao>
        </>}>
        <div className="form-grid">
          <div className="col-8">
            <SeletorTurma atribuicoes={atribuicoes} valor={td} onChange={setTd} autoSelecionar={novo && !td}
              erro={form.erros.TurmaID || form.erros.DisciplinaID} />
          </div>
          <Campo className="col-4" rotulo="Data" type="date" obrigatorio {...form.campo('Data')} />
          <Campo className="col-12" rotulo="Assunto da aula" obrigatorio {...form.campo('AssuntoAula')} />
          <AreaTexto className="col-12" rotulo="Objetivos" obrigatorio rows={3} {...form.campo('Objetivos')} />
          <AreaTexto className="col-12" rotulo="Conteúdo programático" obrigatorio rows={4} {...form.campo('Conteudo')} />
          <AreaTexto className="col-6" rotulo="Metodologia" {...form.campo('Metodologia')} />
          <AreaTexto className="col-6" rotulo="Recursos" {...form.campo('Recursos')} />
          <AreaTexto className="col-12" rotulo="Avaliação" {...form.campo('Avaliacao')} />
        </div>
      </Modal>
      <Confirmar aberto={excluir} titulo="Excluir plano" perigo textoConfirmar="Excluir" aoFechar={() => setExcluir(false)} aoConfirmar={remover}>
        Excluir o plano <strong>{plano?.AssuntoAula}</strong> de {fmtData(plano?.Data)}?
      </Confirmar>
    </>
  );
}
