// Componentes visuais reutilizados por todas as telas (View).
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Inbox, Loader2, Search, Upload, X, ChevronUp, ChevronDown, FileText } from 'lucide-react';
import { tamanho } from '../utils/formato';

export function PageHeader({ titulo, descricao, acoes, trilha }) {
  useEffect(() => {
    document.title = `${titulo} | Colégio Sanquim`;
  }, [titulo]);
  return (
    <header className="page-header">
      <div>
        {trilha && <div className="breadcrumb">{trilha}</div>}
        <h1>{titulo}</h1>
        {descricao && <p>{descricao}</p>}
      </div>
      {acoes && <div className="page-header__acoes">{acoes}</div>}
    </header>
  );
}

export function Card({ titulo, acoes, children, flush, className = '', ...resto }) {
  return (
    <section className={`card ${className}`} {...resto}>
      {(titulo || acoes) && (
        <div className="card__header">
          {typeof titulo === 'string' ? <h2>{titulo}</h2> : titulo}
          {acoes && <div className="row">{acoes}</div>}
        </div>
      )}
      <div className={flush ? 'card__body--flush' : 'card__body'}>{children}</div>
    </section>
  );
}

export function Botao({ variante, pequeno, bloco, carregando, icone: Icone, children, className = '', ...resto }) {
  const classes = ['btn', variante && `btn--${variante}`, pequeno && 'btn--pequeno', bloco && 'btn--bloco', className].filter(Boolean).join(' ');
  return (
    <button type="button" className={classes} disabled={carregando || resto.disabled} {...resto}>
      {carregando ? <Loader2 size={16} className="spin" /> : Icone && <Icone size={16} />}
      {children}
    </button>
  );
}

export function Carregando({ texto = 'Carregando...' }) {
  return (
    <div className="carregando" role="status">
      <Loader2 size={20} className="spin" /> {texto}
    </div>
  );
}

export function Vazio({ titulo = 'Nada por aqui', texto, icone: Icone = Inbox, children }) {
  return (
    <div className="vazio">
      <Icone size={36} />
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
      {children && <div className="mt">{children}</div>}
    </div>
  );
}

const ICONES_ALERTA = { info: Info, aviso: AlertTriangle, erro: AlertCircle, ok: CheckCircle2 };
export function Alerta({ tipo = 'info', children, className = '' }) {
  const Icone = ICONES_ALERTA[tipo];
  return (
    <div className={`alerta alerta--${tipo} ${className}`} role={tipo === 'erro' ? 'alert' : undefined}>
      <Icone size={18} />
      <div>{children}</div>
    </div>
  );
}

/** Mostra carregando / erro / conteúdo conforme o estado do useApi. */
export function Estado({ carregando, erro, recarregar, children }) {
  if (carregando) return <Carregando />;
  if (erro)
    return (
      <Alerta tipo="erro">
        {erro.message}{' '}
        {recarregar && (
          <button className="btn btn--pequeno btn--fantasma" onClick={recarregar}>
            Tentar de novo
          </button>
        )}
      </Alerta>
    );
  return children;
}

export function Badge({ tipo = 'neutro', children }) {
  return <span className={`badge badge--${tipo}`}>{children}</span>;
}

const STATUS = {
  ativo: ['ok', 'Ativo'], ativa: ['ok', 'Ativa'], inativo: ['neutro', 'Inativo'], inativa: ['neutro', 'Inativa'],
  encerrada: ['neutro', 'Encerrada'], cancelada: ['erro', 'Cancelada'], concluida: ['info', 'Concluída'],
  bloqueado: ['erro', 'Bloqueado'], pendente: ['aviso', 'Pendente'], complemento: ['info', 'Aguardando complemento'],
  lista_espera: ['neutro', 'Lista de espera'], aprovada: ['ok', 'Aprovada'], recusada: ['erro', 'Recusada'],
  aberta: ['aviso', 'Aguardando resposta'], respondida: ['ok', 'Respondida'],
  aprovado: ['ok', 'Aprovado'], reprovado_nota: ['erro', 'Reprovado por nota'], reprovado_falta: ['erro', 'Reprovado por falta'],
  em_andamento: ['info', 'Em andamento'], sem_notas: ['neutro', 'Sem notas'],
};
export function StatusBadge({ status, rotulo }) {
  const [tipo, texto] = STATUS[status] ?? ['neutro', status];
  return <Badge tipo={tipo}>{rotulo ?? texto}</Badge>;
}

// ---------------- Campos de formulário ----------------
export function Campo({ rotulo, erro, ajuda, obrigatorio, className = '', children, ...props }) {
  const id = useId();
  const ajudaId = `${id}-ajuda`;
  const controle = children ?? <input className="input" {...props} />;
  const comId = { ...controle.props, id, 'aria-invalid': erro ? 'true' : undefined, 'aria-describedby': erro || ajuda ? ajudaId : undefined };
  return (
    <div className={`field ${className}`}>
      {rotulo && (
        <label htmlFor={id}>
          {rotulo}
          {obrigatorio && <span className="field__obrig" aria-hidden="true">*</span>}
        </label>
      )}
      <controle.type {...comId} />
      {erro ? (
        <span className="field__erro" id={ajudaId}>{erro}</span>
      ) : (
        ajuda && <span className="field__ajuda" id={ajudaId}>{ajuda}</span>
      )}
    </div>
  );
}

export function Selecao({ opcoes = [], vazio = 'Selecione...', erro, rotulo, ajuda, obrigatorio, className, ...props }) {
  return (
    <Campo rotulo={rotulo} erro={erro} ajuda={ajuda} obrigatorio={obrigatorio} className={className}>
      <select className="select" {...props}>
        {vazio !== false && <option value="">{vazio}</option>}
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor} disabled={o.desabilitado}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </Campo>
  );
}

export function AreaTexto({ rotulo, erro, ajuda, obrigatorio, className, ...props }) {
  return (
    <Campo rotulo={rotulo} erro={erro} ajuda={ajuda} obrigatorio={obrigatorio} className={className}>
      <textarea className="textarea" {...props} />
    </Campo>
  );
}

export function CampoArquivo({ rotulo, arquivo, onChange, erro, aceitar, obrigatorio, ajuda }) {
  const id = useId();
  return (
    <div className="field">
      <span className="field__rotulo">
        {rotulo}
        {obrigatorio && <span className="field__obrig" aria-hidden="true">*</span>}
      </span>
      <label htmlFor={id} className={`arquivo ${arquivo ? 'arquivo--ok' : ''} ${erro ? 'arquivo--erro' : ''}`} style={{ cursor: 'pointer', position: 'relative' }}>
        <input id={id} type="file" accept={aceitar} onChange={(e) => onChange(e.target.files?.[0] ?? null)} aria-invalid={erro ? 'true' : undefined} />
        {arquivo ? <FileText size={20} /> : <Upload size={20} />}
        <span className="arquivo__nome">{arquivo ? `${arquivo.name} (${tamanho(arquivo.size)})` : 'Clique para escolher o arquivo'}</span>
        {arquivo && (
          <button type="button" className="icon-btn" aria-label="Remover arquivo" onClick={(e) => { e.preventDefault(); onChange(null); }}>
            <X size={16} />
          </button>
        )}
      </label>
      {erro ? <span className="field__erro">{erro}</span> : ajuda && <span className="field__ajuda">{ajuda}</span>}
    </div>
  );
}

export function Busca({ valor, onChange, placeholder = 'Buscar...' }) {
  return (
    <div className="busca">
      <Search size={16} />
      <input className="input" type="search" value={valor} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

// ---------------- Tabela ----------------
/**
 * colunas: [{ chave, titulo, render?(linha), ordenar?: valor(linha) | true, classe }]
 */
export function Tabela({ colunas, linhas, chave, vazio = 'Nenhum registro encontrado.', aoClicar, rodape }) {
  const [ordem, setOrdem] = useState(null);
  const ordenadas = useMemo(() => {
    if (!ordem) return linhas;
    const col = colunas.find((c) => c.chave === ordem.chave);
    const val = typeof col.ordenar === 'function' ? col.ordenar : (l) => l[col.chave];
    return [...linhas].sort((a, b) => {
      const x = val(a) ?? '';
      const y = val(b) ?? '';
      const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true });
      return ordem.asc ? r : -r;
    });
  }, [linhas, ordem, colunas]);

  if (!linhas.length) return <Vazio titulo={vazio} />;
  return (
    <>
      <div className="tabela-wrap">
        <table className="tabela">
          <thead>
            <tr>
              {colunas.map((c) => (
                <th
                  key={c.chave}
                  className={`${c.classe ?? ''} ${c.ordenar ? 'ordenavel' : ''}`}
                  onClick={c.ordenar ? () => setOrdem((o) => ({ chave: c.chave, asc: o?.chave === c.chave ? !o.asc : true })) : undefined}
                  aria-sort={ordem?.chave === c.chave ? (ordem.asc ? 'ascending' : 'descending') : undefined}
                >
                  {c.titulo}
                  {ordem?.chave === c.chave && (ordem.asc ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((l, i) => (
              <tr
                key={chave ? l[chave] : i}
                className={aoClicar ? 'clicavel' : undefined}
                onClick={aoClicar ? () => aoClicar(l) : undefined}
                tabIndex={aoClicar ? 0 : undefined}
                onKeyDown={aoClicar ? (e) => e.key === 'Enter' && aoClicar(l) : undefined}
              >
                {colunas.map((c) => (
                  <td key={c.chave} className={c.classe}>
                    {c.render ? c.render(l) : l[c.chave] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rodape !== false && <div className="tabela__rodape">{rodape ?? `${linhas.length} registro(s)`}</div>}
    </>
  );
}

// ---------------- Modal ----------------
export function Modal({ titulo, aberto, aoFechar, children, rodape, grande }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!aberto) return undefined;
    const anterior = document.activeElement;
    const tecla = (e) => e.key === 'Escape' && aoFechar?.();
    document.addEventListener('keydown', tecla);
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector('input, select, textarea, button:not([aria-label="Fechar"])')?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.body.style.overflow = '';
      anterior?.focus?.();
    };
  }, [aberto, aoFechar]);
  if (!aberto) return null;
  return (
    <div className="modal-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar?.()}>
      <div className={`modal ${grande ? 'modal--grande' : ''}`} role="dialog" aria-modal="true" aria-label={titulo} ref={ref}>
        <div className="modal__header">
          <h2>{titulo}</h2>
          <button className="icon-btn" onClick={aoFechar} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {rodape && <div className="modal__footer">{rodape}</div>}
      </div>
    </div>
  );
}

/** Confirmação antes de ações importantes (pedido do documento: "confirmar antes de continuar"). */
export function Confirmar({ aberto, titulo, children, textoConfirmar = 'Confirmar', perigo, carregando, aoConfirmar, aoFechar }) {
  return (
    <Modal
      titulo={titulo}
      aberto={aberto}
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao variante={perigo ? 'perigo' : 'primario'} carregando={carregando} onClick={aoConfirmar}>
            {textoConfirmar}
          </Botao>
        </>
      }
    >
      {children}
    </Modal>
  );
}

export function Abas({ abas, ativa, onChange }) {
  return (
    <div className="abas" role="tablist">
      {abas.map((a) => (
        <button key={a.valor} role="tab" className="aba" aria-selected={a.valor === ativa} onClick={() => onChange(a.valor)}>
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}

export function Barra({ valor, limite }) {
  const v = Math.max(0, Math.min(100, valor ?? 0));
  const classe = valor === null || valor === undefined ? '' : limite && valor < limite ? 'barra--erro' : limite && valor < limite + 10 ? 'barra--aviso' : '';
  return (
    <div className={`barra ${classe}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${v}%` }} />
    </div>
  );
}
