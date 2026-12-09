// Consulta pública da pré-matrícula (protocolo + CPF) e reenvio de documentos quando a secretaria pede complemento.
import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Upload } from 'lucide-react';
import PublicoTopo from './PublicoTopo';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Alerta, Botao, Campo, CampoArquivo, Card, Selecao, StatusBadge } from '../../components/ui';
import { dataHora, mascara } from '../../utils/formato';

const TIPOS = [
  { valor: 'docRg', rotulo: 'RG' },
  { valor: 'docComprovante', rotulo: 'Comprovante de residência' },
  { valor: 'docHistorico', rotulo: 'Histórico escolar' },
  { valor: 'docCertidao', rotulo: 'Certidão de nascimento' },
];

const MENSAGENS = {
  pendente: 'Sua pré-matrícula está na fila de análise da secretaria.',
  complemento: 'A secretaria pediu documentos adicionais. Veja o motivo e envie abaixo.',
  lista_espera: 'Você está na lista de espera. Entraremos em contato quando abrir vaga.',
  aprovada: 'Matrícula confirmada! Procure a secretaria para receber seu usuário e senha de acesso.',
  recusada: 'A pré-matrícula foi recusada. Veja o motivo abaixo.',
};

export default function ConsultaProtocolo() {
  const [params] = useSearchParams();
  const toast = useToast();
  const [protocolo, setProtocolo] = useState(params.get('protocolo') ?? '');
  const [cpf, setCpf] = useState('');
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [tipo, setTipo] = useState('docHistorico');
  const [arquivo, setArquivo] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const consultar = async (e) => {
    e?.preventDefault();
    setErro('');
    setBuscando(true);
    try {
      setResultado(await api.get(`/publico/pre-matriculas/${encodeURIComponent(protocolo.trim().toUpperCase())}`, { cpf }));
    } catch (err) {
      setResultado(null);
      setErro(err.message);
    } finally {
      setBuscando(false);
    }
  };

  const reenviar = async () => {
    if (!arquivo) return toast.erro('Escolha o arquivo.');
    setEnviando(true);
    try {
      const fd = new FormData();
      fd.append('cpf', cpf);
      fd.append(tipo, arquivo);
      await api.post(`/publico/pre-matriculas/${resultado.protocolo}/documentos`, fd);
      toast.sucesso('Documento enviado. Sua pré-matrícula voltou para análise.');
      setArquivo(null);
      await consultar();
    } catch (err) {
      toast.erro(err);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <PublicoTopo titulo="Consultar pré-matrícula">
      <div style={{ maxWidth: 680, margin: '0 auto' }} className="stack">
        <div>
          <h1>Acompanhar pré-matrícula</h1>
          <p className="muted">Informe o protocolo recebido no envio e o CPF do candidato.</p>
        </div>
        <Card>
          <form className="form-grid" onSubmit={consultar}>
            <Campo className="col-6" rotulo="Protocolo" value={protocolo} onChange={(e) => setProtocolo(e.target.value)} placeholder="PM2026..." required />
            <Campo className="col-6" rotulo="CPF do candidato" value={cpf} inputMode="numeric" onChange={(e) => setCpf(mascara.cpf(e.target.value))} required />
            <div className="col-12 row">
              <Botao type="submit" variante="primario" icone={Search} carregando={buscando}>Consultar</Botao>
              <Link to="/pre-matricula" className="small">Ainda não fez? Faça a pré-matrícula</Link>
            </div>
          </form>
          {erro && <Alerta tipo="erro" className="mt">{erro}</Alerta>}
        </Card>

        {resultado && (
          <Card titulo={`Protocolo ${resultado.protocolo}`} acoes={<StatusBadge status={resultado.status} />}>
            <div className="stack">
              <Alerta tipo={resultado.status === 'aprovada' ? 'ok' : resultado.status === 'recusada' ? 'erro' : resultado.status === 'complemento' ? 'aviso' : 'info'}>
                {MENSAGENS[resultado.status]}
                {resultado.justificativa && <><br /><strong>Observação da secretaria:</strong> {resultado.justificativa}</>}
              </Alerta>
              <dl className="dl">
                <dt>Candidato</dt><dd>{resultado.nome}</dd>
                <dt>Curso</dt><dd>{resultado.curso}{resultado.periodo ? ` (${resultado.periodo})` : ''}</dd>
                <dt>Enviada em</dt><dd>{dataHora(resultado.dataSolicitacao)}</dd>
                {resultado.dataAnalise && <><dt>Analisada em</dt><dd>{dataHora(resultado.dataAnalise)}</dd></>}
                <dt>Documentos</dt><dd>{resultado.documentos.map((d) => d.tipo).join(', ') || '—'}</dd>
              </dl>

              {resultado.status === 'complemento' && (
                <div className="stack">
                  <h3>Enviar documento</h3>
                  <div className="form-grid">
                    <Selecao className="col-6" rotulo="Tipo de documento" vazio={false} opcoes={TIPOS} value={tipo} onChange={(e) => setTipo(e.target.value)} />
                    <div className="col-12">
                      <CampoArquivo rotulo="Arquivo (PDF, JPG ou PNG, até 5 MB)" arquivo={arquivo} onChange={setArquivo} aceitar=".pdf,.jpg,.jpeg,.png" />
                    </div>
                  </div>
                  <Botao variante="primario" icone={Upload} carregando={enviando} onClick={reenviar} style={{ alignSelf: 'flex-start' }}>
                    Enviar e devolver para análise
                  </Botao>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </PublicoTopo>
  );
}
