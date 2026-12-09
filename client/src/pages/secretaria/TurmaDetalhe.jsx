// Detalhe da turma: alunos matriculados e professor responsável por disciplina.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Pencil, UserCog, X } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Badge, Barra, Botao, Campo, Card, Confirmar, Estado, Modal, PageHeader, Selecao, Tabela } from '../../components/ui';
import { data, hojeISO } from '../../utils/formato';
import { FormTurma } from './Turmas';

export default function TurmaDetalhe() {
  const { id } = useParams();
  const turma = useApi(`/turmas/${id}`);
  const [editar, setEditar] = useState(false);
  const [atribuir, setAtribuir] = useState(null);
  const [remover, setRemover] = useState(null);
  const toast = useToast();
  const t = turma.dados;

  const hoje = hojeISO();
  const vigente = (p) => p.PeriodoInicial <= hoje && (!p.PeriodoFinal || p.PeriodoFinal >= hoje);
  const linhasDisciplinas = (t?.disciplinas ?? []).filter((d) => d.Status === 'ativa').map((d) => ({
    ...d,
    atual: t.professores.find((p) => p.DisciplinaID === d.DisciplinaID && vigente(p)),
    historico: t.professores.filter((p) => p.DisciplinaID === d.DisciplinaID && !vigente(p)),
  }));

  const confirmarRemocao = async () => {
    try {
      await api.del(`/turmas/${id}/professores/${remover.ID}`);
      toast.sucesso('Atribuição removida.');
      setRemover(null);
      turma.recarregar();
    } catch (e) {
      toast.erro(e);
    }
  };

  return (
    <Estado {...turma}>
      {t && (
        <>
          <PageHeader
            trilha={<Link to="/secretaria/turmas">Turmas</Link>}
            titulo={t.Nome}
            descricao={`${t.Curso} · ${t.Periodo} · ${t.AnoLetivo}`}
            acoes={<Botao icone={Pencil} onClick={() => setEditar(true)}>Editar turma</Botao>}
          />
          <div className="grid grid-sidebar">
            <Card titulo="Professores por disciplina" flush>
              <Tabela chave="DisciplinaID" linhas={linhasDisciplinas} rodape={false} vazio="O curso não tem disciplinas ativas."
                colunas={[
                  { chave: 'Nome', titulo: 'Disciplina' },
                  {
                    chave: 'prof', titulo: 'Professor responsável',
                    render: (l) => l.atual ? (
                      <div>
                        <strong>{l.atual.Professor}</strong>
                        <div className="small muted">desde {data(l.atual.PeriodoInicial)}{l.atual.PeriodoFinal ? ` até ${data(l.atual.PeriodoFinal)}` : ''}</div>
                      </div>
                    ) : <Badge tipo="aviso">Sem professor</Badge>,
                  },
                  {
                    chave: 'acoes', titulo: '', classe: 'acoes',
                    render: (l) => (
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        <Botao pequeno icone={UserCog} onClick={() => setAtribuir(l)}>{l.atual ? 'Trocar' : 'Atribuir'}</Botao>
                        {l.atual && <Botao pequeno className="btn--fantasma" icone={X} aria-label="Remover atribuição" onClick={() => setRemover(l.atual)} />}
                      </div>
                    ),
                  },
                ]} />
            </Card>
            <div className="stack">
              <Card titulo="Vagas">
                <div className="stat__valor num">{t.Matriculados} <span className="muted small">de {t.Vagas}</span></div>
                <Barra valor={(t.Matriculados / t.Vagas) * 100} />
                <p className="small muted mt" style={{ marginTop: 8 }}>{Math.max(0, t.Vagas - t.Matriculados)} vaga(s) livre(s)</p>
              </Card>
              <Card titulo={`Alunos (${t.alunos.length})`} acoes={<Link className="small" to="/secretaria/matriculas">Matrículas</Link>} flush>
                <Tabela chave="AlunoID" linhas={t.alunos} rodape={false} vazio="Nenhum aluno matriculado."
                  colunas={[{ chave: 'RA', titulo: 'RA', classe: 'num' }, { chave: 'Nome', titulo: 'Nome' }]} />
              </Card>
            </div>
          </div>
          {editar && <FormTurma turma={t} aoFechar={() => setEditar(false)} aoSalvar={turma.recarregar} />}
          {atribuir && <Atribuir turmaId={id} disciplina={atribuir} aoFechar={() => setAtribuir(null)} aoSalvar={turma.recarregar} />}
          <Confirmar aberto={Boolean(remover)} titulo="Remover atribuição" perigo textoConfirmar="Remover" aoFechar={() => setRemover(null)} aoConfirmar={confirmarRemocao}>
            Remover <strong>{remover?.Professor}</strong> de <strong>{remover?.Disciplina}</strong>? Os registros de aulas e notas continuam salvos.
          </Confirmar>
        </>
      )}
    </Estado>
  );
}

function Atribuir({ turmaId, disciplina, aoFechar, aoSalvar }) {
  const toast = useToast();
  const professores = useApi('/professores');
  const form = useForm({ ProfessorID: disciplina.atual?.ProfessorID ?? '', DisciplinaID: disciplina.DisciplinaID, PeriodoInicial: hojeISO(), PeriodoFinal: '' });
  const salvar = () =>
    form.enviar(async (v) => {
      await api.post(`/turmas/${turmaId}/professores`, v);
      toast.sucesso('Professor atribuído.');
      aoSalvar();
      aoFechar();
    });
  return (
    <Modal titulo={`Professor de ${disciplina.Nome}`} aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Salvar</Botao></>}>
      <div className="form-grid">
        <Selecao className="col-12" rotulo="Professor" obrigatorio {...form.campo('ProfessorID')}
          opcoes={(professores.dados ?? []).filter((p) => p.Status === 'ativo').map((p) => ({ valor: p.ProfessorID, rotulo: p.Nome }))} />
        <Campo className="col-6" rotulo="A partir de" type="date" obrigatorio {...form.campo('PeriodoInicial')} />
        <Campo className="col-6" rotulo="Até (opcional)" type="date" {...form.campo('PeriodoFinal')} />
        {disciplina.atual && <p className="col-12 small muted">A atribuição atual de {disciplina.atual.Professor} será encerrada no dia anterior.</p>}
      </div>
    </Modal>
  );
}
