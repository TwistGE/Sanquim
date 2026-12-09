import { BookOpen } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Card, Estado, PageHeader, Vazio } from '../../components/ui';
import { data } from '../../utils/formato';

export default function DisciplinasAluno() {
  const lista = useApi('/aluno/disciplinas');
  return (
    <>
      <PageHeader titulo="Disciplinas" descricao="A grade do seu curso e os professores responsáveis." />
      <Estado {...lista}>
        {lista.dados?.length ? (
          <div className="grid grid-3">
            {lista.dados.map((d) => (
              <Card key={d.disciplinaId}>
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <div className="stat__icone"><BookOpen size={20} /></div>
                  <div style={{ flex: 1 }}>
                    <h3>{d.disciplina}</h3>
                    <p className="small muted">{d.professor ?? 'Professor a definir'} · {d.cargaHoraria} h</p>
                  </div>
                </div>
                <p className="small" style={{ marginTop: 14 }}>
                  {d.proximaAula ? <><strong>Próxima aula ({data(d.proximaAula.Data)}):</strong> {d.proximaAula.AssuntoAula}</> : <span className="muted">Sem aula planejada.</span>}
                </p>
              </Card>
            ))}
          </div>
        ) : <Card><Vazio titulo="Nenhuma disciplina" /></Card>}
      </Estado>
    </>
  );
}
