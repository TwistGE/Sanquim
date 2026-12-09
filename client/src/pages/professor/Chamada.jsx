// Caso de uso "Registrar Frequência": turma, data, lista em ordem alfabética, falta por aula, confirmação.
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save, CheckCheck } from 'lucide-react';
import { api } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Alerta, Botao, Campo, Card, Confirmar, Estado, PageHeader, Vazio } from '../../components/ui';
import SeletorTurma, { separarTD, useMinhasTurmas } from '../../components/SeletorTurma';
import { data as fmtData, diaSemana, hojeISO } from '../../utils/formato';

export default function Chamada() {
  const toast = useToast();
  const [params] = useSearchParams();
  const turmas = useMinhasTurmas();
  const [td, setTd] = useState(params.get('td') ?? '');
  const [dia, setDia] = useState(params.get('data') ?? hojeISO());
  const [qtd, setQtd] = useState(2);
  const [faltas, setFaltas] = useState({}); // alunoId -> Set de aulas com falta
  const [confirmar, setConfirmar] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const { turmaId, disciplinaId } = separarTD(td);
  const chamada = useApi(turmaId && dia ? '/chamadas' : null, { turmaId, disciplinaId, data: dia });

  // Ao carregar uma chamada já feita, marca as faltas registradas
  useEffect(() => {
    const c = chamada.dados;
    if (!c) return;
    const q = c.aula?.QtdAulas ?? 2;
    setQtd(q);
    setFaltas(Object.fromEntries(c.alunos.map((a) => [a.AlunoID, new Set(Array.from({ length: a.Faltas }, (_, i) => i))])));
  }, [chamada.dados]);

  const alunos = chamada.dados?.alunos ?? [];
  const totalFaltas = useMemo(() => Object.values(faltas).reduce((s, set) => s + [...set].filter((i) => i < qtd).length, 0), [faltas, qtd]);
  const ausentes = alunos.filter((a) => [...(faltas[a.AlunoID] ?? [])].some((i) => i < qtd)).length;

  const alternar = (alunoId, aula) =>
    setFaltas((f) => {
      const s = new Set(f[alunoId] ?? []);
      s.has(aula) ? s.delete(aula) : s.add(aula);
      return { ...f, [alunoId]: s };
    });
  const faltaDiaInteiro = (alunoId) =>
    setFaltas((f) => {
      const atual = [...(f[alunoId] ?? [])].filter((i) => i < qtd);
      return { ...f, [alunoId]: atual.length === qtd ? new Set() : new Set(Array.from({ length: qtd }, (_, i) => i)) };
    });

  const salvar = async () => {
    setSalvando(true);
    try {
      const r = await api.put('/chamadas', {
        turmaId, disciplinaId, data: dia, qtdAulas: qtd,
        faltas: alunos.map((a) => ({ alunoId: a.AlunoID, faltas: [...(faltas[a.AlunoID] ?? [])].filter((i) => i < qtd).length })),
      });
      toast.sucesso(r.mensagem);
      setConfirmar(false);
      chamada.recarregar();
    } catch (e) {
      toast.erro(e);
      setConfirmar(false);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <PageHeader titulo="Chamada" descricao="Marque só quem faltou: todos começam presentes. Clique no nome para marcar falta em todas as aulas do dia." />
      <Estado {...turmas}>
        {turmas.dados?.length === 0 ? <Card><Vazio titulo="Nenhuma turma atribuída a você" /></Card> : (
          <>
            <Card>
              <div className="form-grid">
                <div className="col-6"><SeletorTurma atribuicoes={turmas.dados ?? []} valor={td} onChange={setTd} /></div>
                <Campo className="col-3" rotulo="Data da aula" type="date" max={hojeISO()} value={dia} onChange={(e) => setDia(e.target.value)}
                  ajuda={dia ? diaSemana(dia) : ''} />
                <Campo className="col-3" rotulo="Aulas no dia" type="number" min="1" max="10" value={qtd}
                  onChange={(e) => setQtd(Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
              </div>
            </Card>

            <div className="mt">
              <Estado {...chamada}>
                {chamada.dados && (
                  <Card
                    titulo={<div><h2>{fmtData(dia)}</h2><span className="small muted">{chamada.dados.bimestre ? `${chamada.dados.bimestre}º bimestre` : 'Fora do calendário letivo'}</span></div>}
                    acoes={<span className="small muted num">{alunos.length - ausentes} presentes · {ausentes} com falta · {totalFaltas} falta(s)</span>}
                    flush
                  >
                    {chamada.dados.aula?.ChamadaFeita ? (
                      <div style={{ padding: '12px 20px 0' }}><Alerta tipo="ok">Chamada já registrada para esta data. Você pode corrigir e salvar de novo.</Alerta></div>
                    ) : null}
                    {!chamada.dados.bimestre && <div style={{ padding: '12px 20px 0' }}><Alerta tipo="aviso">Esta data está fora do calendário letivo (férias ou recesso).</Alerta></div>}
                    {alunos.length ? (
                      <div className="tabela-wrap">
                        <table className="tabela">
                          <thead>
                            <tr>
                              <th>Nº</th><th>Aluno</th>
                              {Array.from({ length: qtd }, (_, i) => <th key={i} className="center">Aula {i + 1}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {alunos.map((a, n) => (
                              <tr key={a.AlunoID}>
                                <td className="num muted">{n + 1}</td>
                                <td>
                                  <button type="button" className="btn btn--fantasma btn--pequeno" style={{ fontWeight: 700 }} onClick={() => faltaDiaInteiro(a.AlunoID)}
                                    title="Marcar ou desmarcar falta em todas as aulas">
                                    {a.Nome}
                                  </button>
                                  <span className="small muted"> RA {a.RA}</span>
                                </td>
                                {Array.from({ length: qtd }, (_, i) => {
                                  const falta = faltas[a.AlunoID]?.has(i) ?? false;
                                  return (
                                    <td key={i} className="center">
                                      <button type="button" className="falta-btn" aria-pressed={falta} onClick={() => alternar(a.AlunoID, i)}
                                        aria-label={`${a.Nome}, aula ${i + 1}: ${falta ? 'falta' : 'presente'}`}>
                                        {falta ? 'F' : 'P'}
                                      </button>
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : <Vazio titulo="A turma não tem alunos matriculados" />}
                    {alunos.length > 0 && (
                      <div className="form-acoes" style={{ padding: '0 20px 20px' }}>
                        <Botao icone={CheckCheck} onClick={() => setFaltas({})}>Todos presentes</Botao>
                        <Botao variante="primario" icone={Save} onClick={() => setConfirmar(true)} disabled={!chamada.dados.bimestre || dia > hojeISO()}>Salvar chamada</Botao>
                      </div>
                    )}
                  </Card>
                )}
              </Estado>
            </div>
          </>
        )}
      </Estado>

      <Confirmar aberto={confirmar} titulo="Confirmar chamada" textoConfirmar="Salvar chamada" carregando={salvando} aoFechar={() => setConfirmar(false)} aoConfirmar={salvar}>
        <p>
          {fmtData(dia)} · {qtd} aula(s) · <strong>{alunos.length - ausentes}</strong> presentes e <strong>{ausentes}</strong> aluno(s) com falta ({totalFaltas} falta(s) no total).
        </p>
        {ausentes > 0 && (
          <p className="small muted mt">Com falta: {alunos.filter((a) => [...(faltas[a.AlunoID] ?? [])].some((i) => i < qtd)).map((a) => a.Nome).join(', ')}.</p>
        )}
      </Confirmar>
    </>
  );
}
