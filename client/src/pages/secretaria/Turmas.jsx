import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Barra, Botao, Campo, Card, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';

export const turmaVazia = { Nome: '', CursoID: '', PeriodoID: '', AnoLetivo: new Date().getFullYear(), Vagas: 30, Status: 'ativa' };

export default function Turmas() {
  const lista = useApi('/turmas');
  const navegar = useNavigate();
  const [nova, setNova] = useState(false);
  return (
    <>
      <PageHeader titulo="Turmas" descricao="Clique numa turma para ver os alunos e atribuir professores às disciplinas."
        acoes={<Botao variante="primario" icone={Plus} onClick={() => setNova(true)}>Nova turma</Botao>} />
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="TurmaID" linhas={lista.dados ?? []} aoClicar={(t) => navegar(`/secretaria/turmas/${t.TurmaID}`)}
            colunas={[
              { chave: 'Nome', titulo: 'Turma', ordenar: true },
              { chave: 'Curso', titulo: 'Curso', ordenar: true },
              { chave: 'Periodo', titulo: 'Período' },
              { chave: 'AnoLetivo', titulo: 'Ano', classe: 'num' },
              {
                chave: 'ocupacao', titulo: 'Ocupação', ordenar: (l) => l.Matriculados / l.Vagas,
                render: (l) => (
                  <div style={{ minWidth: 140 }}>
                    <div className="small num">{l.Matriculados}/{l.Vagas} alunos</div>
                    <Barra valor={(l.Matriculados / l.Vagas) * 100} />
                  </div>
                ),
              },
              { chave: 'Status', titulo: 'Situação', render: (l) => <StatusBadge status={l.Status} /> },
            ]} />
        </Estado>
      </Card>
      {nova && <FormTurma aoFechar={() => setNova(false)} aoSalvar={(id) => navegar(`/secretaria/turmas/${id}`)} />}
    </>
  );
}

export function FormTurma({ turma, aoFechar, aoSalvar }) {
  const toast = useToast();
  const novo = !turma;
  const cursos = useApi('/cursos');
  const periodos = useApi('/periodos');
  const form = useForm(novo ? turmaVazia : Object.fromEntries(Object.keys(turmaVazia).map((k) => [k, turma[k]])));
  const salvar = () =>
    form.enviar(async (v) => {
      const r = novo ? await api.post('/turmas', v) : await api.put(`/turmas/${turma.TurmaID}`, v);
      toast.sucesso(novo ? 'Turma criada.' : 'Turma atualizada.');
      aoSalvar(r.TurmaID);
      aoFechar();
    });
  return (
    <Modal titulo={novo ? 'Nova turma' : `Editar ${turma.Nome}`} aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar</Botao></>}>
      <div className="form-grid">
        <Campo className="col-12" rotulo="Nome da turma" obrigatorio placeholder="Ex.: 1º A - Informática" {...form.campo('Nome')} />
        <Selecao className="col-6" rotulo="Curso" obrigatorio {...form.campo('CursoID')} opcoes={(cursos.dados ?? []).map((c) => ({ valor: c.CursoID, rotulo: c.Nome }))} />
        <Selecao className="col-6" rotulo="Período" obrigatorio {...form.campo('PeriodoID')} opcoes={(periodos.dados ?? []).map((p) => ({ valor: p.PeriodoID, rotulo: p.Nome }))} />
        <Campo className="col-4" rotulo="Ano letivo" type="number" obrigatorio {...form.campo('AnoLetivo')} />
        <Campo className="col-4" rotulo="Vagas" type="number" min="1" obrigatorio {...form.campo('Vagas')} />
        <Selecao className="col-4" rotulo="Situação" vazio={false} {...form.campo('Status')} opcoes={[{ valor: 'ativa', rotulo: 'Ativa' }, { valor: 'encerrada', rotulo: 'Encerrada' }]} />
      </div>
    </Modal>
  );
}
