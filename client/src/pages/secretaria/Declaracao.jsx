// Declaração de matrícula: escolhe o aluno e o texto formal é montado para impressão (ou salvar em PDF).
import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { Botao, Card, Estado, PageHeader, Selecao, Vazio } from '../../components/ui';
import { cpf, data, dataExtenso } from '../../utils/formato';

export default function Declaracao() {
  const alunos = useApi('/alunos', { status: 'ativo' });
  const [alunoId, setAlunoId] = useState('');
  const decl = useApi(alunoId ? `/declaracoes/${alunoId}` : null);
  const d = decl.dados;

  return (
    <>
      <PageHeader titulo="Declaração de matrícula" descricao="Gere a declaração oficial para impressão. Para salvar em PDF, escolha “Salvar como PDF” na janela de impressão."
        acoes={d && <Botao variante="primario" icone={Printer} onClick={() => window.print()}>Imprimir / PDF</Botao>} />
      <Card className="nao-imprimir">
        <Selecao rotulo="Aluno" value={alunoId} onChange={(e) => setAlunoId(e.target.value)} vazio="Escolha o aluno..."
          opcoes={(alunos.dados ?? []).filter((a) => a.MatriculaID).map((a) => ({ valor: a.AlunoID, rotulo: `${a.Nome} · RA ${a.RA}` }))} />
      </Card>
      <div className="mt">
        {!alunoId ? (
          <Card className="nao-imprimir"><Vazio titulo="Escolha um aluno" texto="A declaração aparece aqui, pronta para imprimir." /></Card>
        ) : (
          <Estado {...decl}>
            {d && (
              <article className="documento">
                <div className="documento__topo">
                  <img src="/sanquimLogo.webp" alt="Colégio Sanquim" />
                  <div className="right small">
                    {d.escola.nome}<br />{d.escola.cidade}
                  </div>
                </div>
                <h2>DECLARAÇÃO DE MATRÍCULA</h2>
                <p>
                  Declaramos, para os devidos fins, que <strong>{d.aluno.Nome}</strong>, nascido(a) em {data(d.aluno.DataNascimento)},
                  portador(a) do CPF nº {cpf(d.aluno.Cpf)}{d.aluno.Rg ? ` e do RG nº ${d.aluno.Rg}` : ''}, registro acadêmico (RA) nº {d.aluno.RA},
                  encontra-se regularmente matriculado(a) neste estabelecimento de ensino no curso <strong>{d.matricula.Curso}</strong>,
                  turma <strong>{d.matricula.Turma}</strong>, período {d.matricula.Periodo.toLowerCase()}, no ano letivo de {d.matricula.DataMatricula.slice(0, 4)},
                  sob a matrícula nº {d.matricula.NumeroMatricula}, desde {data(d.matricula.DataMatricula)}.
                </p>
                <p>Por ser expressão da verdade, firmamos a presente declaração.</p>
                <p className="right">{d.escola.cidade.split(' - ')[0]}, {dataExtenso(d.emitidaEm)}.</p>
                <div className="documento__assinatura">
                  <span>{d.emitidaPor}<br /><small>Secretaria escolar</small></span>
                </div>
              </article>
            )}
          </Estado>
        )}
      </div>
    </>
  );
}
