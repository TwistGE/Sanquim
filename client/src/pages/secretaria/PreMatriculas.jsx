// Caso de uso "Matricular Aluno (Confirmação da Pré-matrícula)": lista, análise dos dados e documentos,
// aprovar (escolhendo a turma), pedir complemento, lista de espera ou recusar.
import { useState } from 'react';
import { Check, X, FilePlus2, Clock, Download, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import {
  Abas, Alerta, AreaTexto, Botao, Card, Carregando, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela,
} from '../../components/ui';
import { cpf, data, dataHora, telefone, cep, tamanho } from '../../utils/formato';
import AcessoCriado from './AcessoCriado';

const ABAS = [
  { valor: 'pendente', rotulo: 'Pendentes' },
  { valor: 'lista_espera', rotulo: 'Lista de espera' },
  { valor: 'complemento', rotulo: 'Aguardando complemento' },
  { valor: 'aprovada', rotulo: 'Aprovadas' },
  { valor: 'recusada', rotulo: 'Recusadas' },
  { valor: '', rotulo: 'Todas' },
];

export default function PreMatriculas() {
  const [status, setStatus] = useState('pendente');
  const lista = useApi('/pre-matriculas', { status });
  const [aberta, setAberta] = useState(null);

  return (
    <>
      <PageHeader titulo="Pré-matrículas" descricao="Pedidos feitos pelo site. Confira os dados e os documentos antes de confirmar a matrícula." />
      <Abas abas={ABAS} ativa={status} onChange={setStatus} />
      <Card flush>
        <Estado {...lista}>
          <Tabela
            chave="PreMatriculaID"
            linhas={lista.dados ?? []}
            aoClicar={(l) => setAberta(l.PreMatriculaID)}
            vazio="Nenhuma pré-matrícula nesta situação."
            colunas={[
              { chave: 'Protocolo', titulo: 'Protocolo', classe: 'num nowrap' },
              { chave: 'Nome', titulo: 'Candidato', ordenar: true },
              { chave: 'Curso', titulo: 'Curso', ordenar: true },
              { chave: 'SerieDesejada', titulo: 'Série' },
              { chave: 'DataSolicitacao', titulo: 'Enviada em', ordenar: true, render: (l) => dataHora(l.DataSolicitacao) },
              { chave: 'QtdDocumentos', titulo: 'Docs', classe: 'center' },
              { chave: 'Status', titulo: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
            ]}
          />
        </Estado>
      </Card>
      {aberta && <Analise id={aberta} aoFechar={() => setAberta(null)} aoMudar={lista.recarregar} />}
    </>
  );
}

function Analise({ id, aoFechar, aoMudar }) {
  const toast = useToast();
  const pm = useApi(`/pre-matriculas/${id}`);
  const p = pm.dados;
  const turmas = useApi(p ? '/turmas' : null, p ? { cursoId: p.CursoID } : undefined);
  const [acao, setAcao] = useState(null); // aprovar | complemento | recusar
  const [turmaId, setTurmaId] = useState('');
  const [justificativa, setJustificativa] = useState('');
  const [erroCampo, setErroCampo] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [lotada, setLotada] = useState(null);
  const [acesso, setAcesso] = useState(null);

  const executar = async (fn, msg) => {
    setEnviando(true);
    setErroCampo({});
    setLotada(null);
    try {
      const r = await fn();
      toast.sucesso(msg);
      aoMudar();
      return r;
    } catch (e) {
      if (e.status === 409 && e.detalhes?.turmasComVaga) setLotada(e.detalhes.turmasComVaga);
      setErroCampo(e.campos ?? {});
      toast.erro(e);
      return null;
    } finally {
      setEnviando(false);
    }
  };

  const aprovar = async () => {
    if (!turmaId) return setErroCampo({ turmaId: 'Escolha a turma' });
    const r = await executar(() => api.post(`/pre-matriculas/${id}/aprovar`, { turmaId }), 'Matrícula confirmada.');
    if (r) setAcesso(r);
  };
  const comJustificativa = (rota, msg) => async () => {
    if (!justificativa.trim()) return setErroCampo({ justificativa: 'Escreva a justificativa' });
    if (await executar(() => api.post(`/pre-matriculas/${id}/${rota}`, { justificativa }), msg)) aoFechar();
  };
  const espera = async () => {
    if (await executar(() => api.post(`/pre-matriculas/${id}/lista-espera`), 'Candidato colocado na lista de espera.')) aoFechar();
  };

  if (acesso) {
    return (
      <AcessoCriado acesso={acesso.acesso} titulo="Matrícula confirmada" nome={acesso.nome} aoFechar={aoFechar}>
        <Alerta tipo="ok">
          {acesso.nome} foi matriculado(a). RA <strong>{acesso.ra}</strong>, matrícula <strong>{acesso.numeroMatricula}</strong>.
        </Alerta>
      </AcessoCriado>
    );
  }

  const turmasOpcoes = (turmas.dados ?? []).filter((t) => t.Status === 'ativa').map((t) => ({
    valor: t.TurmaID,
    rotulo: `${t.Nome} · ${t.Periodo} · ${t.Vagas - t.Matriculados} vaga(s)`,
    desabilitado: t.Matriculados >= t.Vagas,
  }));

  return (
    <Modal titulo={p ? `Pré-matrícula ${p.Protocolo}` : 'Pré-matrícula'} aberto grande aoFechar={aoFechar}
      rodape={p && !acao && (
        <>
          {p.acoes.includes('recusar') && <Botao icone={X} onClick={() => setAcao('recusar')}>Recusar</Botao>}
          {p.acoes.includes('complemento') && <Botao icone={FilePlus2} onClick={() => setAcao('complemento')}>Pedir complemento</Botao>}
          {p.acoes.includes('lista_espera') && <Botao icone={Clock} carregando={enviando} onClick={espera}>Lista de espera</Botao>}
          {p.acoes.includes('aprovar') && <Botao variante="primario" icone={Check} onClick={() => setAcao('aprovar')}>Confirmar matrícula</Botao>}
        </>
      )}
    >
      {pm.carregando ? <Carregando /> : (
        <Estado {...pm}>
          {p && (
            <div className="stack">
              <div className="row">
                <StatusBadge status={p.Status} />
                <span className="muted small">Enviada em {dataHora(p.DataSolicitacao)}</span>
              </div>
              {p.Justificativa && <Alerta tipo={p.Status === 'recusada' ? 'erro' : 'info'}><strong>Observação:</strong> {p.Justificativa}</Alerta>}

              <div className="grid grid-2">
                <div>
                  <h3 style={{ marginBottom: 10 }}>Dados pessoais</h3>
                  <dl className="dl">
                    <dt>Nome</dt><dd>{p.Nome}</dd>
                    <dt>Nascimento</dt><dd>{data(p.DataNascimento)}</dd>
                    <dt>CPF</dt><dd>{cpf(p.Cpf)}</dd>
                    <dt>RG</dt><dd>{p.Rg}</dd>
                    <dt>Telefone</dt><dd>{telefone(p.Telefone)}</dd>
                    <dt>E-mail</dt><dd>{p.Email}</dd>
                    <dt>Endereço</dt><dd>{p.Endereco}{p.Bairro ? `, ${p.Bairro}` : ''} · {p.Cidade} {p.Cep && `· ${cep(p.Cep)}`}</dd>
                    <dt>Responsável</dt><dd>{p.NomeResponsavel ? `${p.NomeResponsavel} · ${telefone(p.TelefoneResponsavel)}` : '—'}</dd>
                  </dl>
                </div>
                <div>
                  <h3 style={{ marginBottom: 10 }}>Escolar</h3>
                  <dl className="dl">
                    <dt>Curso</dt><dd>{p.Curso}</dd>
                    <dt>Série</dt><dd>{p.SerieDesejada}</dd>
                    <dt>Período</dt><dd>{p.Periodo ?? 'Sem preferência'}</dd>
                    <dt>Escola de origem</dt><dd>{p.EscolaOrigem}</dd>
                  </dl>
                  <h3 style={{ margin: '18px 0 10px' }}>Documentos anexados</h3>
                  {p.documentos.length ? (
                    <ul className="lista card">
                      {p.documentos.map((doc) => (
                        <li key={doc.DocumentoID}>
                          <FileText size={18} color="var(--teal-600)" />
                          <div className="lista__corpo">
                            <div className="lista__titulo">{doc.TipoDocumento}</div>
                            <div className="lista__sub">{doc.NomeArquivo} · {tamanho(doc.Tamanho)}</div>
                          </div>
                          <a className="btn btn--pequeno" href={api.arquivo(`/documentos/${doc.DocumentoID}/arquivo`)} target="_blank" rel="noreferrer">
                            <Download size={14} /> Abrir
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="muted">Nenhum documento.</p>}
                </div>
              </div>

              {acao === 'aprovar' && (
                <Card titulo="Confirmar matrícula">
                  <div className="stack">
                    <p>Escolha a turma do aluno. O sistema cria o cadastro, a matrícula e o login (RA) com senha provisória.</p>
                    {turmas.carregando ? <Carregando /> : (
                      <Selecao rotulo="Turma" opcoes={turmasOpcoes} value={turmaId} erro={erroCampo.turmaId}
                        onChange={(e) => { setTurmaId(Number(e.target.value) || ''); setErroCampo({}); setLotada(null); }}
                        vazio={turmasOpcoes.length ? 'Escolha a turma...' : 'Nenhuma turma ativa para este curso'} />
                    )}
                    {lotada && (
                      <Alerta tipo="aviso">
                        Turma lotada. {lotada.length ? `Turmas com vaga: ${lotada.map((t) => `${t.nome} (${t.livres})`).join(', ')}.` : 'Não há outra turma com vaga.'}{' '}
                        Você pode colocar o candidato na lista de espera.
                      </Alerta>
                    )}
                    <div className="row">
                      <Botao onClick={() => setAcao(null)}>Voltar</Botao>
                      {lotada && p.acoes.includes('lista_espera') && <Botao icone={Clock} onClick={espera}>Lista de espera</Botao>}
                      <Botao variante="primario" icone={Check} carregando={enviando} onClick={aprovar}>Confirmar matrícula</Botao>
                    </div>
                  </div>
                </Card>
              )}
              {(acao === 'recusar' || acao === 'complemento') && (
                <Card titulo={acao === 'recusar' ? 'Recusar pré-matrícula' : 'Pedir complemento de documentos'}>
                  <div className="stack">
                    <AreaTexto
                      rotulo={acao === 'recusar' ? 'Motivo da recusa' : 'O que o candidato precisa enviar?'}
                      ajuda="O candidato vê este texto ao consultar o protocolo."
                      value={justificativa} erro={erroCampo.justificativa}
                      onChange={(e) => { setJustificativa(e.target.value); setErroCampo({}); }}
                    />
                    <div className="row">
                      <Botao onClick={() => setAcao(null)}>Voltar</Botao>
                      {acao === 'recusar'
                        ? <Botao variante="perigo" icone={X} carregando={enviando} onClick={comJustificativa('recusar', 'Pré-matrícula recusada.')}>Recusar</Botao>
                        : <Botao variante="primario" icone={FilePlus2} carregando={enviando} onClick={comJustificativa('complemento', 'Pedido de complemento registrado.')}>Enviar pedido</Botao>}
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </Estado>
      )}
    </Modal>
  );
}
