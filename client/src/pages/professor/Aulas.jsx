// Caso de uso "Registrar Aulas Ministradas": escolhe turma e data, o sistema sugere o conteúdo do plano de aula.
// A secretaria usa a mesma tela só para consultar o histórico.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, Wand2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Alerta, AreaTexto, Badge, Botao, Campo, Card, Estado, Modal, PageHeader, Tabela } from '../../components/ui';
import SeletorTurma, { separarTD, useMinhasTurmas } from '../../components/SeletorTurma';
import { data as fmtData, hojeISO } from '../../utils/formato';

const vazio = { tema: '', conteudoMinistrado: '', observacoes: '', ocorrencias: '', planoId: '' };

export default function Aulas({ somenteHistorico }) {
  const [params] = useSearchParams();
  const turmas = useMinhasTurmas();
  const [td, setTd] = useState(params.get('td') ?? '');
  const [dia, setDia] = useState(params.get('data') ?? hojeISO());
  const { turmaId, disciplinaId } = separarTD(td);
  const historico = useApi('/aulas', { turmaId, disciplinaId });
  const [detalhe, setDetalhe] = useState(null);

  return (
    <>
      <PageHeader
        titulo={somenteHistorico ? 'Histórico de aulas' : 'Aulas ministradas'}
        descricao={somenteHistorico
          ? 'O que foi dado em cada aula, para acompanhar a continuidade do conteúdo.'
          : 'Registre o que foi dado em aula. O próximo professor vê esse histórico para dar continuidade.'}
      />
      <Estado {...turmas}>
        <Card>
          <div className="form-grid">
            <div className={somenteHistorico ? 'col-8' : 'col-8'}>
              <SeletorTurma atribuicoes={turmas.dados ?? []} valor={td} onChange={setTd} autoSelecionar={!somenteHistorico}
                vazio={somenteHistorico ? 'Todas as turmas' : 'Escolha a turma...'} mostrarProfessor={somenteHistorico} />
            </div>
            {!somenteHistorico && <Campo className="col-4" rotulo="Data da aula" type="date" max={hojeISO()} value={dia} onChange={(e) => setDia(e.target.value)} />}
          </div>
        </Card>
        {!somenteHistorico && turmaId && dia && <Registro key={`${td}-${dia}`} turmaId={turmaId} disciplinaId={disciplinaId} dia={dia} aoSalvar={historico.recarregar} />}
      </Estado>

      <Card titulo="Histórico" className="mt" flush>
        <Estado {...historico}>
          <Tabela chave="AulaID" linhas={historico.dados ?? []} aoClicar={setDetalhe} vazio="Nenhuma aula registrada."
            colunas={[
              { chave: 'DataAula', titulo: 'Data', ordenar: true, classe: 'nowrap', render: (l) => fmtData(l.DataAula) },
              { chave: 'Turma', titulo: 'Turma', ordenar: true },
              { chave: 'Disciplina', titulo: 'Disciplina', ordenar: true },
              { chave: 'Tema', titulo: 'Tema', render: (l) => l.Tema ?? l.AssuntoPlanejado ?? '—' },
              { chave: 'Professor', titulo: 'Professor' },
              { chave: 'QtdAulas', titulo: 'Aulas', classe: 'center' },
              { chave: 'TotalFaltas', titulo: 'Faltas', classe: 'center' },
              { chave: 'situacao', titulo: 'Registro', render: (l) => (
                <div className="row">
                  {l.ChamadaFeita ? <Badge tipo="ok">chamada</Badge> : <Badge tipo="aviso">sem chamada</Badge>}
                  {l.AulaDada ? <Badge tipo="ok">conteúdo</Badge> : <Badge tipo="aviso">sem conteúdo</Badge>}
                  {l.Ocorrencias && <Badge tipo="erro">ocorrência</Badge>}
                </div>
              ) },
            ]} />
        </Estado>
      </Card>

      {detalhe && (
        <Modal titulo={`${detalhe.Disciplina} · ${fmtData(detalhe.DataAula)}`} aberto aoFechar={() => setDetalhe(null)} grande>
          <dl className="dl">
            <dt>Turma</dt><dd>{detalhe.Turma}</dd>
            <dt>Professor</dt><dd>{detalhe.Professor}</dd>
            <dt>Planejado</dt><dd>{detalhe.AssuntoPlanejado ?? '—'}</dd>
            <dt>Tema</dt><dd>{detalhe.Tema ?? '—'}</dd>
            <dt>Conteúdo</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{detalhe.ConteudoMinistrado ?? '—'}</dd>
            <dt>Observações</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{detalhe.Observacoes ?? '—'}</dd>
            <dt>Ocorrências</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{detalhe.Ocorrencias ?? '—'}</dd>
            <dt>Frequência</dt><dd>{detalhe.QtdAulas} aula(s), {detalhe.TotalFaltas} falta(s)</dd>
          </dl>
        </Modal>
      )}
    </>
  );
}

function Registro({ turmaId, disciplinaId, dia, aoSalvar }) {
  const toast = useToast();
  const sugestao = useApi('/aulas/sugestao', { turmaId, disciplinaId, data: dia });
  const form = useForm(vazio);
  const s = sugestao.dados;

  useEffect(() => {
    if (!s) return;
    if (s.aula?.AulaDada) {
      form.setValores({
        tema: s.aula.Tema ?? '', conteudoMinistrado: s.aula.ConteudoMinistrado ?? '', observacoes: s.aula.Observacoes ?? '',
        ocorrencias: s.aula.Ocorrencias ?? '', planoId: s.aula.PlanoID ?? '',
      });
    } else {
      form.setValores({ ...vazio, planoId: s.plano?.PlanoID ?? '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  const usarPlano = () => form.setValores((v) => ({ ...v, tema: s.plano.AssuntoAula, conteudoMinistrado: s.plano.Conteudo, planoId: s.plano.PlanoID }));
  const salvar = () =>
    form.enviar(async (v) => {
      const r = await api.put('/aulas', { ...v, turmaId, disciplinaId, data: dia });
      toast.sucesso(r.mensagem);
      sugestao.recarregar();
      aoSalvar();
    });

  return (
    <Card titulo={`Registro de ${fmtData(dia)}`} className="mt">
      <Estado {...sugestao}>
        {s && (
          <div className="stack">
            {!s.bimestre && <Alerta tipo="aviso">Esta data está fora do calendário letivo.</Alerta>}
            {s.aula?.AulaDada ? <Alerta tipo="ok">Aula já registrada nesta data. Edite e salve para corrigir.</Alerta> : null}
            {s.plano ? (
              <Alerta tipo="info">
                <div className="row">
                  <div style={{ flex: 1 }}><strong>Plano de aula do dia:</strong> {s.plano.AssuntoAula}<br /><span className="small">{s.plano.Conteudo}</span></div>
                  {!s.aula?.AulaDada && <Botao pequeno icone={Wand2} onClick={usarPlano}>Usar conteúdo do plano</Botao>}
                </div>
              </Alerta>
            ) : <Alerta tipo="aviso">Não há plano de aula para esta data. Você pode registrar mesmo assim.</Alerta>}
            <div className="form-grid">
              <Campo className="col-12" rotulo="Tema da aula" obrigatorio {...form.campo('tema')} />
              <AreaTexto className="col-12" rotulo="Conteúdo efetivamente ministrado" obrigatorio {...form.campo('conteudoMinistrado')} />
              <AreaTexto className="col-6" rotulo="Observações" ajuda="Ex.: o que ficou para a próxima aula" {...form.campo('observacoes')} />
              <AreaTexto className="col-6" rotulo="Ocorrências" ajuda="Ex.: atrasos, indisciplina, falta de energia" {...form.campo('ocorrencias')} />
            </div>
            <div className="form-acoes" style={{ marginTop: 0 }}>
              <Botao variante="primario" icone={Save} carregando={form.enviando} onClick={salvar} disabled={!s.bimestre}>Salvar registro</Botao>
            </div>
          </div>
        )}
      </Estado>
    </Card>
  );
}
