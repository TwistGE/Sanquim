import { Link } from 'react-router-dom';
import { CalendarCheck, NotebookPen, ClipboardCheck, AlertTriangle, Users } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { Card, Estado, PageHeader, StatusBadge, Vazio } from '../../components/ui';
import { data, dataExtenso, diaMes, diaSemana } from '../../utils/formato';

export default function PainelProfessor() {
  const { usuario } = useAuth();
  const painel = useApi('/painel/professor');
  const d = painel.dados;

  return (
    <>
      <PageHeader
        titulo={`Olá, ${usuario.nome.split(' ')[0]}`}
        descricao={d ? `${dataExtenso(d.hoje)} · ${d.bimestreAtual ? `${d.bimestreAtual}º bimestre` : 'fora do período letivo'}` : ' '}
        acoes={<>
          <Link className="btn btn--primario" to="/professor/chamada"><CalendarCheck size={16} /> Fazer chamada</Link>
          <Link className="btn" to="/professor/notas"><ClipboardCheck size={16} /> Lançar notas</Link>
        </>}
      />
      <Estado {...painel}>
        {d && (
          <div className="grid grid-sidebar">
            <div className="stack">
              {d.pendencias.length > 0 && (
                <Card titulo={<div className="row"><AlertTriangle size={18} color="var(--warn)" /><h2>Diário em atraso</h2></div>} flush>
                  <ul className="lista">
                    {d.pendencias.slice(0, 6).map((p) => (
                      <li key={p.PlanoID}>
                        <div className="lista__corpo">
                          <div className="lista__titulo">{p.Turma} · {p.Disciplina}</div>
                          <div className="lista__sub">{data(p.Data)} · {p.AssuntoAula}</div>
                        </div>
                        {!p.ChamadaFeita && <Link className="btn btn--pequeno" to={`/professor/chamada?td=${p.TurmaID}-${p.DisciplinaID}&data=${p.Data}`}>Chamada</Link>}
                        {!p.AulaDada && <Link className="btn btn--pequeno" to={`/professor/aulas?td=${p.TurmaID}-${p.DisciplinaID}&data=${p.Data}`}>Registrar aula</Link>}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <Card titulo="Próximas aulas planejadas" acoes={<Link to="/professor/planos" className="small">Planos de aula</Link>} flush>
                {d.proximasAulas.length ? (
                  <ul className="lista">
                    {d.proximasAulas.map((p) => {
                      const dm = diaMes(p.Data);
                      return (
                        <li key={p.PlanoID}>
                          <div className="lista__data"><strong>{dm.dia}</strong><span>{dm.mes}</span></div>
                          <div className="lista__corpo">
                            <div className="lista__titulo">{p.AssuntoAula}</div>
                            <div className="lista__sub">{p.Turma} · {p.Disciplina} · {diaSemana(p.Data)}</div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Vazio titulo="Nenhuma aula planejada" texto="Cadastre os próximos planos de aula.">
                    <Link className="btn btn--primario" to="/professor/planos"><NotebookPen size={16} /> Novo plano</Link>
                  </Vazio>
                )}
              </Card>
            </div>
            <div className="stack">
              <Card titulo="Minhas turmas" flush>
                {d.turmas.length ? (
                  <ul className="lista">
                    {d.turmas.map((t) => (
                      <li key={t.ID}>
                        <div className="stat__icone"><Users size={18} /></div>
                        <div className="lista__corpo">
                          <div className="lista__titulo">{t.Disciplina}</div>
                          <div className="lista__sub">{t.Turma} · {t.Periodo} · {t.QtdAlunos} alunos</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <Vazio titulo="Nenhuma turma atribuída" texto="Peça à secretaria para atribuir suas disciplinas." />}
              </Card>
              {d.mensagens.length > 0 && (
                <Card titulo="Minhas mensagens" acoes={<Link to="/professor/secretaria" className="small">Ver</Link>} flush>
                  <ul className="lista">
                    {d.mensagens.map((m) => (
                      <li key={m.MensagemID}>
                        <div className="lista__corpo"><div className="lista__titulo">{m.Assunto}</div></div>
                        <StatusBadge status={m.Status} />
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </div>
        )}
      </Estado>
    </>
  );
}
