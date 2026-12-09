// Boletim do aluno: média por bimestre, média final, frequência e situação em cada disciplina.
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Botao, Card, Estado, Modal, PageHeader, StatusBadge, Tabela } from '../../components/ui';
import { data, nota, pct } from '../../utils/formato';

const TIPOS = { prova: 'Prova', trabalho: 'Trabalho', atividade: 'Atividade', recuperacao: 'Recuperação' };

export default function Boletim() {
  const boletim = useApi('/aluno/boletim');
  const [detalhe, setDetalhe] = useState(null);
  const r = boletim.dados?.regras;
  const classe = (n) => (n === null ? 'muted' : n < r.mediaMinima ? 'nota--baixa' : 'nota--ok');

  return (
    <>
      <PageHeader titulo="Notas"
        descricao={r ? `Média mínima ${String(r.mediaMinima).replace('.', ',')} e frequência mínima ${r.frequenciaMinima}%. Clique na disciplina para ver cada avaliação.` : ''}
        acoes={<Botao icone={Printer} onClick={() => window.print()}>Imprimir boletim</Botao>} />
      <Card flush>
        <Estado {...boletim}>
          <Tabela chave="disciplinaId" linhas={boletim.dados?.disciplinas ?? []} aoClicar={setDetalhe} rodape={false}
            colunas={[
              { chave: 'disciplina', titulo: 'Disciplina', render: (l) => <><strong>{l.disciplina}</strong><div className="small muted">{l.professor ?? '—'}</div></> },
              ...[0, 1, 2, 3].map((i) => ({
                chave: `b${i}`, titulo: `${i + 1}º bim`, classe: 'center num',
                render: (l) => <span className={classe(l.bimestres[i].media)}>{nota(l.bimestres[i].media)}</span>,
              })),
              { chave: 'mediaFinal', titulo: 'Média', classe: 'center num', render: (l) => <strong className={classe(l.mediaFinal)}>{nota(l.mediaFinal)}</strong> },
              { chave: 'frequencia', titulo: 'Freq.', classe: 'center num', render: (l) => <span className={l.frequencia !== null && l.frequencia < r.frequenciaMinima ? 'nota--baixa' : ''}>{pct(l.frequencia)}</span> },
              { chave: 'situacao', titulo: 'Situação', render: (l) => <StatusBadge status={l.situacao.codigo} rotulo={l.situacao.rotulo} /> },
            ]} />
        </Estado>
      </Card>
      {detalhe && (
        <Modal titulo={detalhe.disciplina} aberto grande aoFechar={() => setDetalhe(null)}>
          <div className="stack">
            {detalhe.bimestres.map((b) => (
              <div key={b.bimestre}>
                <div className="row" style={{ marginBottom: 8 }}>
                  <h3>{b.bimestre}º bimestre</h3>
                  <span className="spacer" />
                  <span>Média: <strong className={classe(b.media)}>{nota(b.media)}</strong></span>
                </div>
                <div className="card">
                  <Tabela linhas={b.avaliacoes} rodape={false} vazio="Sem avaliações."
                    colunas={[
                      { chave: 'descricao', titulo: 'Avaliação' },
                      { chave: 'tipo', titulo: 'Tipo', render: (l) => TIPOS[l.tipo] },
                      { chave: 'data', titulo: 'Data', render: (l) => data(l.data) },
                      { chave: 'nota', titulo: 'Nota', classe: 'center num', render: (l) => <span className={classe(l.nota)}>{nota(l.nota)}</span> },
                    ]} />
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}
