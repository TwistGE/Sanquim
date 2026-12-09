import { useApi } from '../../hooks/useApi';
import { Barra, Card, Estado, PageHeader, Tabela } from '../../components/ui';
import { data, pct } from '../../utils/formato';

export default function Faltas() {
  const dados = useApi('/aluno/faltas');
  const r = dados.dados?.regras;
  return (
    <>
      <PageHeader titulo="Faltas" descricao={r ? `Você precisa de pelo menos ${r.frequenciaMinima}% de frequência em cada disciplina.` : ''} />
      <Estado {...dados}>
        {dados.dados && (
          <div className="stack">
            <Card titulo="Frequência por disciplina" flush>
              <Tabela chave="disciplinaId" linhas={dados.dados.disciplinas} rodape={false}
                colunas={[
                  { chave: 'disciplina', titulo: 'Disciplina' },
                  { chave: 'aulasDadas', titulo: 'Aulas dadas', classe: 'center num' },
                  { chave: 'faltas', titulo: 'Faltas', classe: 'center num' },
                  { chave: 'faltasPermitidas', titulo: 'Limite no ano', classe: 'center num', render: (l) => `${l.faltasPermitidas} aulas` },
                  {
                    chave: 'frequencia', titulo: 'Frequência',
                    render: (l) => (
                      <div style={{ minWidth: 160 }}>
                        <div className={`small num ${l.frequencia !== null && l.frequencia < r.frequenciaMinima ? 'nota--baixa' : ''}`}>{pct(l.frequencia)}</div>
                        <Barra valor={l.frequencia} limite={r.frequenciaMinima} />
                      </div>
                    ),
                  },
                ]} />
            </Card>
            <Card titulo="Dias com falta" flush>
              <Tabela linhas={dados.dados.detalhes} vazio="Nenhuma falta registrada. Continue assim!"
                colunas={[
                  { chave: 'DataAula', titulo: 'Data', render: (l) => data(l.DataAula) },
                  { chave: 'Disciplina', titulo: 'Disciplina' },
                  { chave: 'Tema', titulo: 'Aula', render: (l) => l.Tema ?? '—' },
                  { chave: 'Faltas', titulo: 'Faltas', classe: 'center num', render: (l) => `${l.Faltas} de ${l.QtdAulas}` },
                ]} />
            </Card>
          </div>
        )}
      </Estado>
    </>
  );
}
