import { Link } from 'react-router-dom';
import { GraduationCap, Users, Layers, ClipboardList, MessageSquare, AlertTriangle } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { Barra, Card, Estado, PageHeader, StatusBadge, Vazio, Tabela } from '../../components/ui';
import { data, dataExtenso, dataHora } from '../../utils/formato';

export default function PainelSecretaria() {
  const { usuario } = useAuth();
  const painel = useApi('/painel/secretaria');
  const d = painel.dados;

  return (
    <>
      <PageHeader
        titulo={`Olá, ${usuario.nome.split(' ')[0]}`}
        descricao={d ? `${dataExtenso(d.hoje)} · ${d.bimestreAtual ? `${d.bimestreAtual}º bimestre` : 'fora do período letivo'}` : ' '}
      />
      <Estado {...painel}>
        {d && (
          <>
            <div className="stats">
              <Link to="/secretaria/alunos" className="card stat">
                <div className="stat__icone"><GraduationCap size={22} /></div>
                <div><div className="stat__valor">{d.totais.alunos}</div><div className="stat__rotulo">Alunos ativos</div></div>
              </Link>
              <Link to="/secretaria/professores" className="card stat">
                <div className="stat__icone"><Users size={22} /></div>
                <div><div className="stat__valor">{d.totais.professores}</div><div className="stat__rotulo">Professores</div></div>
              </Link>
              <Link to="/secretaria/turmas" className="card stat">
                <div className="stat__icone"><Layers size={22} /></div>
                <div><div className="stat__valor">{d.totais.turmas}</div><div className="stat__rotulo">Turmas ativas</div></div>
              </Link>
              <Link to="/secretaria/pre-matriculas" className="card stat">
                <div className="stat__icone stat__icone--amarelo"><ClipboardList size={22} /></div>
                <div><div className="stat__valor">{(d.preMatriculas.pendente ?? 0) + (d.preMatriculas.lista_espera ?? 0)}</div><div className="stat__rotulo">Pré-matrículas a analisar</div></div>
              </Link>
              <Link to="/secretaria/mensagens" className="card stat">
                <div className="stat__icone stat__icone--amarelo"><MessageSquare size={22} /></div>
                <div><div className="stat__valor">{d.totais.mensagensAbertas}</div><div className="stat__rotulo">Mensagens sem resposta</div></div>
              </Link>
            </div>

            <div className="grid grid-sidebar">
              <div className="stack">
                <Card titulo="Pré-matrículas pendentes" acoes={<Link to="/secretaria/pre-matriculas" className="small">Ver todas</Link>} flush>
                  <Tabela
                    chave="PreMatriculaID"
                    linhas={d.preMatriculasPendentes}
                    vazio="Nenhuma pré-matrícula esperando análise."
                    rodape={false}
                    colunas={[
                      { chave: 'Nome', titulo: 'Candidato' },
                      { chave: 'Curso', titulo: 'Curso' },
                      { chave: 'DataSolicitacao', titulo: 'Enviada em', render: (l) => dataHora(l.DataSolicitacao) },
                      { chave: 'Status', titulo: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
                    ]}
                  />
                </Card>

                <Card titulo="Ocupação das turmas" flush>
                  <Tabela
                    chave="TurmaID"
                    linhas={d.turmas}
                    rodape={false}
                    colunas={[
                      { chave: 'Nome', titulo: 'Turma', render: (l) => <Link to={`/secretaria/turmas/${l.TurmaID}`}>{l.Nome}</Link> },
                      { chave: 'Periodo', titulo: 'Período' },
                      {
                        chave: 'ocupacao', titulo: 'Vagas',
                        render: (l) => (
                          <div style={{ minWidth: 160 }}>
                            <div className="small num">{l.Matriculados} de {l.Vagas}{l.Matriculados >= l.Vagas && ' · lotada'}</div>
                            <Barra valor={(l.Matriculados / l.Vagas) * 100} />
                          </div>
                        ),
                      },
                    ]}
                  />
                </Card>
              </div>

              <div className="stack">
                <Card titulo="Diário em atraso" flush>
                  {d.pendenciasDiario.length ? (
                    <ul className="lista">
                      {d.pendenciasDiario.slice(0, 6).map((p) => (
                        <li key={p.PlanoID}>
                          <AlertTriangle size={18} color="var(--warn)" />
                          <div className="lista__corpo">
                            <div className="lista__titulo">{p.Turma} · {p.Disciplina}</div>
                            <div className="lista__sub">{data(p.Data)} · {p.Professor} · {!p.ChamadaFeita ? 'sem chamada' : 'sem conteúdo'}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Vazio titulo="Tudo em dia" texto="Todas as aulas planejadas têm chamada e conteúdo." />
                  )}
                </Card>

                <Card titulo="Mensagens recentes" acoes={<Link to="/secretaria/mensagens" className="small">Abrir</Link>} flush>
                  {d.mensagensAbertas.length ? (
                    <ul className="lista">
                      {d.mensagensAbertas.map((m) => (
                        <li key={m.MensagemID}>
                          <div className="lista__corpo">
                            <div className="lista__titulo">{m.Assunto}</div>
                            <div className="lista__sub">{m.Remetente} · {dataHora(m.CriadoEm)}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Vazio titulo="Caixa em dia" />
                  )}
                </Card>
              </div>
            </div>
          </>
        )}
      </Estado>
    </>
  );
}
