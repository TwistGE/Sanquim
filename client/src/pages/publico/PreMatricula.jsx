// Caso de uso "Realizar Pré-matrícula Online": formulário em etapas, anexos, revisão e protocolo.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Send, CheckCircle2, Copy } from 'lucide-react';
import PublicoTopo from './PublicoTopo';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Alerta, Botao, Campo, CampoArquivo, Card, Estado, Selecao } from '../../components/ui';
import { mascara, data as fmtData, hojeISO } from '../../utils/formato';

const ETAPAS = ['Dados pessoais', 'Endereço e responsável', 'Curso', 'Documentos', 'Revisão'];

const CAMPOS_ETAPA = {
  0: ['Nome', 'DataNascimento', 'Cpf', 'Rg', 'Telefone', 'Email'],
  1: ['Endereco', 'Bairro', 'Cidade', 'Cep', 'NomeResponsavel', 'TelefoneResponsavel'],
  2: ['CursoID', 'PeriodoID', 'SerieDesejada', 'EscolaOrigem'],
  3: ['docRg', 'docComprovante', 'docHistorico', 'docCertidao'],
};
const OBRIGATORIOS = {
  0: ['Nome', 'DataNascimento', 'Cpf', 'Rg', 'Telefone', 'Email'],
  1: ['Endereco', 'Cidade'],
  2: ['CursoID', 'SerieDesejada', 'EscolaOrigem'],
};

const idade = (nasc) => {
  if (!nasc) return null;
  const h = new Date();
  const n = new Date(`${nasc}T12:00:00`);
  let a = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--;
  return a;
};

export default function PreMatricula() {
  const opcoes = useApi('/publico/opcoes');
  const toast = useToast();
  const [etapa, setEtapa] = useState(0);
  const [arquivos, setArquivos] = useState({});
  const [protocolo, setProtocolo] = useState(null);
  const form = useForm({
    Nome: '', DataNascimento: '', Cpf: '', Rg: '', Telefone: '', Email: '', Endereco: '', Bairro: '', Cidade: 'Mogi Mirim', Cep: '',
    NomeResponsavel: '', TelefoneResponsavel: '', CursoID: '', PeriodoID: '', SerieDesejada: '', EscolaOrigem: '',
  });
  const { valores: v, campo, erros, setErros } = form;
  const menor = idade(v.DataNascimento) !== null && idade(v.DataNascimento) < 18;

  const validarEtapa = (n) => {
    const faltando = {};
    (OBRIGATORIOS[n] ?? []).forEach((c) => { if (!String(v[c] ?? '').trim()) faltando[c] = 'Campo obrigatório'; });
    if (n === 1 && menor) {
      if (!v.NomeResponsavel.trim()) faltando.NomeResponsavel = 'Obrigatório para menores de 18 anos';
      if (!v.TelefoneResponsavel.trim()) faltando.TelefoneResponsavel = 'Obrigatório para menores de 18 anos';
    }
    if (n === 3) {
      (opcoes.dados?.documentos ?? []).filter((d) => d.obrigatorio && !arquivos[d.campo]).forEach((d) => { faltando[d.campo] = `Anexe: ${d.nome}`; });
    }
    setErros(faltando);
    if (Object.keys(faltando).length) toast.erro('Preencha os campos destacados para continuar.');
    return !Object.keys(faltando).length;
  };

  const avancar = () => validarEtapa(etapa) && setEtapa((e) => e + 1);

  const enviar = () =>
    form.enviar(async (valores) => {
      const fd = new FormData();
      Object.entries(valores).forEach(([k, val]) => fd.append(k, val));
      Object.entries(arquivos).forEach(([k, f]) => f && fd.append(k, f));
      try {
        const r = await api.post('/publico/pre-matriculas', fd);
        setProtocolo(r.protocolo);
        window.scrollTo(0, 0);
      } catch (erro) {
        // Volta para a primeira etapa com erro apontado pelo servidor
        const campos = Object.keys(erro.campos ?? {});
        const alvo = Object.entries(CAMPOS_ETAPA).find(([, lista]) => lista.some((c) => campos.includes(c)));
        if (alvo) setEtapa(Number(alvo[0]));
        throw erro;
      }
    });

  if (protocolo) {
    return (
      <PublicoTopo titulo="Pré-matrícula enviada">
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <Card>
            <div className="stack center">
              <CheckCircle2 size={48} color="var(--ok)" style={{ margin: '0 auto' }} />
              <h1>Pré-matrícula recebida!</h1>
              <p className="muted">Guarde o número de protocolo. A secretaria vai analisar os dados e os documentos.</p>
              <div className="protocolo">{protocolo}</div>
              <div className="row" style={{ justifyContent: 'center' }}>
                <Botao icone={Copy} onClick={() => navigator.clipboard?.writeText(protocolo).then(() => toast.sucesso('Protocolo copiado.'))}>Copiar protocolo</Botao>
                <Link to={`/pre-matricula/consulta?protocolo=${protocolo}`} className="btn btn--primario">Acompanhar análise</Link>
              </div>
            </div>
          </Card>
        </div>
      </PublicoTopo>
    );
  }

  const cursos = opcoes.dados?.cursos ?? [];
  const cursoEscolhido = cursos.find((c) => String(c.CursoID) === String(v.CursoID));

  return (
    <PublicoTopo titulo="Pré-matrícula online">
      <h1>Pré-matrícula online</h1>
      <p className="muted" style={{ margin: '4px 0 24px' }}>Preencha os dados, anexe os documentos e receba um número de protocolo. Leva cerca de 5 minutos.</p>

      <ol className="passos" aria-label="Etapas">
        {ETAPAS.map((nome, i) => (
          <li key={nome} className={`passo ${i === etapa ? 'passo--atual' : i < etapa ? 'passo--feito' : ''}`} aria-current={i === etapa ? 'step' : undefined}>
            <span className="passo__num">{i < etapa ? '✓' : i + 1}</span>
            <span>{nome}</span>
          </li>
        ))}
      </ol>

      <Estado {...opcoes}>
        <Card>
          {etapa === 0 && (
            <div className="form-grid">
              <Campo className="col-12" rotulo="Nome completo" obrigatorio {...campo('Nome')} autoComplete="name" />
              <Campo className="col-4" rotulo="Data de nascimento" obrigatorio type="date" max={hojeISO()} {...campo('DataNascimento')} />
              <Campo className="col-4" rotulo="CPF" obrigatorio inputMode="numeric" placeholder="000.000.000-00" {...campo('Cpf', mascara.cpf)} />
              <Campo className="col-4" rotulo="RG" obrigatorio {...campo('Rg')} />
              <Campo className="col-6" rotulo="Telefone (com DDD)" obrigatorio inputMode="tel" placeholder="(19) 99999-9999" {...campo('Telefone', mascara.telefone)} />
              <Campo className="col-6" rotulo="E-mail" obrigatorio type="email" {...campo('Email')} autoComplete="email" />
            </div>
          )}
          {etapa === 1 && (
            <div className="form-grid">
              <Campo className="col-8" rotulo="Endereço (rua e número)" obrigatorio {...campo('Endereco')} autoComplete="street-address" />
              <Campo className="col-4" rotulo="CEP" inputMode="numeric" {...campo('Cep', mascara.cep)} />
              <Campo className="col-6" rotulo="Bairro" {...campo('Bairro')} />
              <Campo className="col-6" rotulo="Cidade" obrigatorio {...campo('Cidade')} />
              <div className="secao-form">Responsável {menor ? '(obrigatório: candidato menor de 18 anos)' : '(opcional)'}</div>
              <Campo className="col-6" rotulo="Nome do responsável" obrigatorio={menor} {...campo('NomeResponsavel')} />
              <Campo className="col-6" rotulo="Telefone do responsável" obrigatorio={menor} inputMode="tel" {...campo('TelefoneResponsavel', mascara.telefone)} />
            </div>
          )}
          {etapa === 2 && (
            <div className="form-grid">
              <Selecao className="col-6" rotulo="Curso desejado" obrigatorio {...campo('CursoID')}
                opcoes={cursos.map((c) => ({ valor: c.CursoID, rotulo: c.Nome }))} />
              <Selecao className="col-3" rotulo="Série" obrigatorio {...campo('SerieDesejada')}
                opcoes={['1º ano', '2º ano', '3º ano'].map((s) => ({ valor: s, rotulo: s }))} />
              <Selecao className="col-3" rotulo="Período preferido" {...campo('PeriodoID')} vazio="Sem preferência"
                opcoes={(opcoes.dados?.periodos ?? []).map((p) => ({ valor: p.PeriodoID, rotulo: p.Nome }))} />
              {cursoEscolhido && (
                <Alerta tipo="info" className="col-12">
                  <strong>{cursoEscolhido.Nome}</strong> · {cursoEscolhido.CargaHoraria} h{cursoEscolhido.Periodo ? ` · período ${cursoEscolhido.Periodo.toLowerCase()}` : ''}
                  <br />{cursoEscolhido.Descricao}
                </Alerta>
              )}
              <Campo className="col-12" rotulo="Escola de origem" obrigatorio {...campo('EscolaOrigem')} />
            </div>
          )}
          {etapa === 3 && (
            <div className="stack">
              <Alerta tipo="info">Envie arquivos em PDF, JPG ou PNG de até 5 MB. Fotos do celular são aceitas, desde que legíveis.</Alerta>
              <div className="grid grid-2">
                {(opcoes.dados?.documentos ?? []).map((d) => (
                  <CampoArquivo key={d.campo} rotulo={d.nome} obrigatorio={d.obrigatorio} arquivo={arquivos[d.campo]} erro={erros[d.campo]}
                    aceitar=".pdf,.jpg,.jpeg,.png"
                    onChange={(f) => {
                      if (f && f.size > 5 * 1024 * 1024) return toast.erro('Arquivo maior que 5 MB.');
                      setArquivos((a) => ({ ...a, [d.campo]: f }));
                      setErros((e) => ({ ...e, [d.campo]: undefined }));
                    }} />
                ))}
              </div>
            </div>
          )}
          {etapa === 4 && (
            <div className="stack">
              <Alerta tipo="aviso">Confira os dados antes de enviar. Depois do envio, alterações só pela secretaria.</Alerta>
              <div className="grid grid-2">
                <dl className="dl">
                  <dt>Nome</dt><dd>{v.Nome}</dd>
                  <dt>Nascimento</dt><dd>{fmtData(v.DataNascimento)}</dd>
                  <dt>CPF</dt><dd>{v.Cpf}</dd>
                  <dt>RG</dt><dd>{v.Rg}</dd>
                  <dt>Telefone</dt><dd>{v.Telefone}</dd>
                  <dt>E-mail</dt><dd>{v.Email}</dd>
                </dl>
                <dl className="dl">
                  <dt>Endereço</dt><dd>{v.Endereco}{v.Bairro && `, ${v.Bairro}`} - {v.Cidade}</dd>
                  <dt>Responsável</dt><dd>{v.NomeResponsavel || '—'}</dd>
                  <dt>Curso</dt><dd>{cursoEscolhido?.Nome}</dd>
                  <dt>Série</dt><dd>{v.SerieDesejada}</dd>
                  <dt>Escola de origem</dt><dd>{v.EscolaOrigem}</dd>
                  <dt>Documentos</dt><dd>{Object.values(arquivos).filter(Boolean).length} anexado(s)</dd>
                </dl>
              </div>
            </div>
          )}

          <div className="form-acoes">
            {etapa > 0 && <Botao icone={ArrowLeft} onClick={() => setEtapa((e) => e - 1)}>Voltar</Botao>}
            {etapa < ETAPAS.length - 1 ? (
              <Botao variante="primario" onClick={avancar}>Continuar <ArrowRight size={16} /></Botao>
            ) : (
              <Botao variante="primario" icone={Send} carregando={form.enviando} onClick={enviar}>Enviar pré-matrícula</Botao>
            )}
          </div>
        </Card>
      </Estado>
    </PublicoTopo>
  );
}
