// Caso de uso "Registrar Notas": escolhe turma, bimestre e avaliação, digita as notas e confirma.
// Aba "Médias da turma" mostra a média por bimestre, a frequência e a situação de cada aluno.
import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Abas, Alerta, Botao, Campo, Card, Confirmar, Estado, PageHeader, Selecao, StatusBadge, Tabela, Vazio } from '../../components/ui';
import SeletorTurma, { separarTD, useMinhasTurmas } from '../../components/SeletorTurma';
import { data as fmtData, hojeISO, nota as fmtNota, pct } from '../../utils/formato';

const TIPOS = [
  { valor: 'prova', rotulo: 'Prova' }, { valor: 'trabalho', rotulo: 'Trabalho' },
  { valor: 'atividade', rotulo: 'Atividade' }, { valor: 'recuperacao', rotulo: 'Recuperação' },
];

export default function Notas() {
  const turmas = useMinhasTurmas();
  const cal = useApi('/calendario');
  const [aba, setAba] = useState('lancar');
  const [td, setTd] = useState('');
  return (
    <>
      <PageHeader titulo="Notas" descricao={cal.dados ? `Média mínima ${String(cal.dados.mediaMinima).replace('.', ',')} e frequência mínima ${cal.dados.frequenciaMinima}%. ${cal.dados.estrategiaMedia}.` : ''} />
      <Estado {...turmas}>
        {turmas.dados?.length === 0 ? <Card><Vazio titulo="Nenhuma turma atribuída" /></Card> : (
          <>
            <Card>
              <div style={{ maxWidth: 520 }}><SeletorTurma atribuicoes={turmas.dados ?? []} valor={td} onChange={setTd} /></div>
            </Card>
            <div className="mt">
              <Abas abas={[{ valor: 'lancar', rotulo: 'Lançar notas' }, { valor: 'medias', rotulo: 'Médias da turma' }]} ativa={aba} onChange={setAba} />
              {td && cal.dados && (aba === 'lancar'
                ? <Lancar key={td} {...separarTD(td)} calendario={cal.dados} />
                : <Medias key={td} {...separarTD(td)} />)}
            </div>
          </>
        )}
      </Estado>
    </>
  );
}

function Lancar({ turmaId, disciplinaId, calendario }) {
  const toast = useToast();
  const [bimestre, setBimestre] = useState(calendario.bimestreAtual ?? 4);
  const dados = useApi('/notas', { turmaId, disciplinaId, bimestre });
  const [aval, setAval] = useState(null); // { descricaoOriginal, descricao, tipo, data }
  const [notas, setNotas] = useState({});
  const [erros, setErros] = useState({});
  const [confirmar, setConfirmar] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const b = calendario.bimestres[bimestre - 1];
  const dataPadrao = hojeISO() > b.fim ? b.fim : hojeISO() < b.inicio ? b.inicio : hojeISO();

  useEffect(() => setAval(null), [bimestre]);

  const abrir = (a) => {
    setErros({});
    const alunos = dados.dados?.alunos ?? [];
    if (a) {
      setAval({ descricaoOriginal: a.Descricao, descricao: a.Descricao, tipo: a.Tipo, data: a.Data });
      setNotas(Object.fromEntries(alunos.map((x) => [x.AlunoID, x.notas[a.Descricao] !== undefined ? String(x.notas[a.Descricao]).replace('.', ',') : ''])));
    } else {
      setAval({ descricaoOriginal: null, descricao: '', tipo: 'prova', data: dataPadrao });
      setNotas({});
    }
  };

  const validar = () => {
    const e = {};
    if (!aval.descricao.trim()) e.descricao = 'Dê um nome à avaliação';
    Object.entries(notas).forEach(([id, v]) => {
      if (v === '') return;
      const n = Number(String(v).replace(',', '.'));
      if (Number.isNaN(n) || n < 0 || n > 10) e[`nota-${id}`] = 'De 0 a 10';
    });
    setErros(e);
    if (Object.keys(e).length) toast.erro('Corrija os campos destacados.');
    return !Object.keys(e).length;
  };

  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await api.put('/notas', {
        turmaId, disciplinaId, bimestre, tipo: aval.tipo, descricao: aval.descricao.trim(), descricaoOriginal: aval.descricaoOriginal, data: aval.data,
        notas: (dados.dados?.alunos ?? []).map((a) => ({ alunoId: a.AlunoID, nota: notas[a.AlunoID] ?? '' })),
      });
      toast.sucesso(r.mensagem);
      setConfirmar(false);
      setAval(null);
      dados.recarregar();
    } catch (e) {
      toast.erro(e);
      setConfirmar(false);
    } finally {
      setSalvando(false);
    }
  };

  const remover = async () => {
    try {
      await api.del('/notas', { turmaId, disciplinaId, bimestre, descricao: aval.descricaoOriginal });
      toast.sucesso('Avaliação excluída.');
      setExcluir(false);
      setAval(null);
      dados.recarregar();
    } catch (e) {
      toast.erro(e);
    }
  };

  const alunos = dados.dados?.alunos ?? [];
  const preenchidas = Object.values(notas).filter((v) => v !== '').length;

  return (
    <div className="stack">
      <div className="row">
        <Selecao rotulo="Bimestre" vazio={false} value={bimestre} onChange={(e) => setBimestre(Number(e.target.value))}
          opcoes={calendario.bimestres.map((x) => ({ valor: x.numero, rotulo: `${x.numero}º bimestre (${fmtData(x.inicio)} a ${fmtData(x.fim)})` }))} />
      </div>
      <Estado {...dados}>
        <Card titulo="Avaliações do bimestre" acoes={<Botao pequeno variante="primario" icone={Plus} onClick={() => abrir(null)}>Nova avaliação</Botao>} flush>
          <Tabela chave="Descricao" linhas={dados.dados?.avaliacoes ?? []} aoClicar={abrir} rodape={false} vazio="Nenhuma avaliação lançada neste bimestre."
            colunas={[
              { chave: 'Descricao', titulo: 'Avaliação' },
              { chave: 'Tipo', titulo: 'Tipo', render: (l) => TIPOS.find((t) => t.valor === l.Tipo)?.rotulo },
              { chave: 'Data', titulo: 'Data', render: (l) => fmtData(l.Data) },
              { chave: 'QtdNotas', titulo: 'Notas', render: (l) => `${l.QtdNotas}/${alunos.length}` },
              { chave: 'MediaTurma', titulo: 'Média da turma', render: (l) => fmtNota(l.MediaTurma) },
            ]} />
        </Card>

        {aval && (
          <Card titulo={aval.descricaoOriginal ? `Editar: ${aval.descricaoOriginal}` : 'Nova avaliação'} className="mt"
            acoes={aval.descricaoOriginal && <Botao pequeno className="btn--fantasma" icone={Trash2} onClick={() => setExcluir(true)}>Excluir avaliação</Botao>}>
            <div className="form-grid">
              <Campo className="col-6" rotulo="Nome da avaliação" obrigatorio placeholder="Ex.: Prova bimestral" value={aval.descricao} erro={erros.descricao}
                onChange={(e) => setAval({ ...aval, descricao: e.target.value })} />
              <Selecao className="col-3" rotulo="Tipo" vazio={false} opcoes={TIPOS} value={aval.tipo} onChange={(e) => setAval({ ...aval, tipo: e.target.value })} />
              <Campo className="col-3" rotulo="Data" type="date" min={b.inicio} max={b.fim < hojeISO() ? b.fim : hojeISO()} value={aval.data}
                onChange={(e) => setAval({ ...aval, data: e.target.value })} />
            </div>
            {aval.tipo === 'recuperacao' && <Alerta tipo="info" className="mt">A nota de recuperação substitui a média do bimestre quando for maior.</Alerta>}
            {alunos.length ? (
              <div className="tabela-wrap mt card">
                <table className="tabela">
                  <thead><tr><th>Nº</th><th>Aluno</th><th>RA</th><th className="center">Nota (0 a 10)</th></tr></thead>
                  <tbody>
                    {alunos.map((a, i) => (
                      <tr key={a.AlunoID}>
                        <td className="num muted">{i + 1}</td>
                        <td>{a.Nome}</td>
                        <td className="num muted">{a.RA}</td>
                        <td className="center">
                          <input className="input nota-input" inputMode="decimal" aria-label={`Nota de ${a.Nome}`} value={notas[a.AlunoID] ?? ''}
                            aria-invalid={erros[`nota-${a.AlunoID}`] ? 'true' : undefined}
                            onChange={(e) => { setNotas({ ...notas, [a.AlunoID]: e.target.value.replace(/[^\d.,]/g, '').slice(0, 5) }); setErros({}); }} />
                          {erros[`nota-${a.AlunoID}`] && <div className="field__erro">{erros[`nota-${a.AlunoID}`]}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Vazio titulo="Turma sem alunos" />}
            <div className="form-acoes">
              <span className="small muted spacer">{preenchidas} de {alunos.length} notas preenchidas. Deixe em branco quem não fez.</span>
              <Botao onClick={() => setAval(null)}>Cancelar</Botao>
              <Botao variante="primario" icone={Save} onClick={() => validar() && setConfirmar(true)}>Salvar notas</Botao>
            </div>
          </Card>
        )}
      </Estado>

      <Confirmar aberto={confirmar} titulo="Confirmar notas" textoConfirmar="Salvar" carregando={salvando} aoFechar={() => setConfirmar(false)} aoConfirmar={salvar}>
        Salvar <strong>{aval?.descricao}</strong> ({bimestre}º bimestre) com {preenchidas} nota(s) de {alunos.length} aluno(s)?
      </Confirmar>
      <Confirmar aberto={excluir} titulo="Excluir avaliação" perigo textoConfirmar="Excluir" aoFechar={() => setExcluir(false)} aoConfirmar={remover}>
        Excluir <strong>{aval?.descricaoOriginal}</strong> e todas as notas lançadas nela?
      </Confirmar>
    </div>
  );
}

function Medias({ turmaId, disciplinaId }) {
  const dados = useApi('/boletim/turma', { turmaId, disciplinaId });
  const r = dados.dados?.regras;
  const classeNota = (n) => (n === null ? 'muted' : n < (r?.mediaMinima ?? 6) ? 'nota--baixa' : 'nota--ok');
  return (
    <Card flush>
      <Estado {...dados}>
        <Tabela chave="alunoId" linhas={dados.dados?.alunos ?? []}
          colunas={[
            { chave: 'nome', titulo: 'Aluno', ordenar: true },
            ...[0, 1, 2, 3].map((i) => ({
              chave: `b${i}`, titulo: `${i + 1}º bim`, classe: 'center num', ordenar: (l) => l.bimestres[i].media ?? -1,
              render: (l) => <span className={classeNota(l.bimestres[i].media)}>{fmtNota(l.bimestres[i].media)}</span>,
            })),
            { chave: 'mediaFinal', titulo: 'Média', classe: 'center num', ordenar: (l) => l.mediaFinal ?? -1, render: (l) => <strong className={classeNota(l.mediaFinal)}>{fmtNota(l.mediaFinal)}</strong> },
            { chave: 'frequencia', titulo: 'Frequência', classe: 'center num', ordenar: (l) => l.frequencia ?? 101,
              render: (l) => <span className={l.frequencia !== null && l.frequencia < r.frequenciaMinima ? 'nota--baixa' : ''}>{pct(l.frequencia)}</span> },
            { chave: 'faltas', titulo: 'Faltas', classe: 'center num', ordenar: true },
            { chave: 'situacao', titulo: 'Situação', render: (l) => <StatusBadge status={l.situacao.codigo} rotulo={l.situacao.rotulo} /> },
          ]} />
      </Estado>
    </Card>
  );
}
