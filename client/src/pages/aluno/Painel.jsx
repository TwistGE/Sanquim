import { Link } from 'react-router-dom';
import { ClipboardCheck, CalendarX, BookMarked, AlertTriangle } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Alerta, Card, Estado, PageHeader, StatusBadge, Vazio } from '../../components/ui';
import { cpf, diaMes, diaSemana, nota, pct, iniciais } from '../../utils/formato';

export default function PainelAluno() {
  const painel = useApi('/painel/aluno');
  const d = painel.dados;
  return (
    <>
      <PageHeader titulo={d ? `Olá, ${d.aluno.Nome.split(' ')[0]}` : 'Início'} descricao={d ? `${d.matricula.Turma} · ${d.bimestreAtual ? `${d.bimestreAtual}º bimestre` : 'férias'}` : ' '} />
      <Estado {...painel}>
        {d && (
          <>
            {d.resumo.disciplinasEmAlerta.length > 0 && (
              <Alerta tipo="aviso" className="mt" >
                <strong>Atenção:</strong> média ou frequência abaixo do mínimo em {d.resumo.disciplinasEmAlerta.join(', ')}. Converse com os professores.
              </Alerta>
            )}
            <div className="stats" style={{ marginTop: 20 }}>
              <Link to="/aluno/notas" className="card stat">
                <div className="stat__icone"><ClipboardCheck size={22} /></div>
                <div><div className="stat__valor">{nota(d.resumo.mediaGeral)}</div><div className="stat__rotulo">Média geral</div></div>
              </Link>
              <Link to="/aluno/faltas" className="card stat">
                <div className="stat__icone"><CalendarX size={22} /></div>
                <div><div className="stat__valor">{pct(d.resumo.frequencia)}</div><div className="stat__rotulo">Frequência ({d.resumo.faltas} faltas)</div></div>
              </Link>
              <Link to="/aluno/disciplinas" className="card stat">
                <div className="stat__icone stat__icone--amarelo">{d.resumo.disciplinasEmAlerta.length ? <AlertTriangle size={22} /> : <BookMarked size={22} />}</div>
                <div><div className="stat__valor">{d.resumo.disciplinasEmAlerta.length}</div><div className="stat__rotulo">Disciplinas em atenção</div></div>
              </Link>
            </div>

            <div className="grid grid-sidebar">
              <Card titulo="Próximas aulas" flush>
                {d.proximasAulas.length ? (
                  <ul className="lista">
                    {d.proximasAulas.map((p) => {
                      const dm = diaMes(p.Data);
                      return (
                        <li key={p.PlanoID}>
                          <div className="lista__data"><strong>{dm.dia}</strong><span>{dm.mes}</span></div>
                          <div className="lista__corpo">
                            <div className="lista__titulo">{p.Disciplina}</div>
                            <div className="lista__sub">{p.AssuntoAula} · {p.Professor} · {diaSemana(p.Data)}</div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : <Vazio titulo="Nenhuma aula planejada" texto="Os professores ainda não publicaram os próximos planos." />}
              </Card>

              <Card titulo="Meus dados">
                <div className="row" style={{ marginBottom: 16 }}>
                  <div className="avatar" style={{ width: 52, height: 52, fontSize: '1.1rem' }}>{iniciais(d.aluno.Nome)}</div>
                  <div>
                    <strong>{d.aluno.Nome}</strong>
                    <div className="small muted">RA {d.aluno.RA}</div>
                  </div>
                </div>
                <dl className="dl">
                  <dt>Curso</dt><dd>{d.matricula.Curso}</dd>
                  <dt>Turma</dt><dd>{d.matricula.Turma}</dd>
                  <dt>Período</dt><dd>{d.matricula.Periodo}</dd>
                  <dt>Matrícula</dt><dd>{d.matricula.NumeroMatricula}</dd>
                  <dt>CPF</dt><dd>{cpf(d.aluno.Cpf)}</dd>
                  <dt>Situação</dt><dd><StatusBadge status={d.matricula.Status} /></dd>
                </dl>
              </Card>
            </div>
          </>
        )}
      </Estado>
    </>
  );
}
