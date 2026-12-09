// Camada de serviço da View: todas as chamadas HTTP para a API passam por aqui.

export class ApiError extends Error {
  constructor(status, corpo) {
    super(corpo?.erro || 'Não foi possível concluir a operação.');
    this.status = status;
    this.campos = corpo?.campos || corpo?.detalhes || {};
    this.detalhes = corpo?.detalhes;
  }
}

const ouvintes = new Set();
/** Avisa o AuthContext quando a sessão expira (401) ou a senha provisória precisa ser trocada (428). */
export const aoMudarSessao = (fn) => {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
};

async function requisitar(metodo, url, corpo, { silencioso = false } = {}) {
  const opcoes = { method: metodo, credentials: 'same-origin', headers: {} };
  if (corpo instanceof FormData) opcoes.body = corpo;
  else if (corpo !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(corpo);
  }
  let resp;
  try {
    resp = await fetch(`/api${url}`, opcoes);
  } catch {
    throw new ApiError(0, { erro: 'Sem conexão com o servidor. Verifique a internet ou se a API está ligada.' });
  }
  if (resp.status === 204) return null;
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    if (!silencioso && (resp.status === 401 || resp.status === 428)) ouvintes.forEach((fn) => fn(resp.status));
    throw new ApiError(resp.status, json);
  }
  return json;
}

/** Monta a query string ignorando filtros vazios. */
export function qs(params = {}) {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export const api = {
  get: (url, params, op) => requisitar('GET', url + qs(params), undefined, op),
  post: (url, corpo, op) => requisitar('POST', url, corpo, op),
  put: (url, corpo, op) => requisitar('PUT', url, corpo, op),
  patch: (url, corpo, op) => requisitar('PATCH', url, corpo, op),
  del: (url, corpo, op) => requisitar('DELETE', url, corpo, op),
  /** Endereço para baixar arquivos (o cookie de sessão vai junto). */
  arquivo: (url) => `/api${url}`,
};
