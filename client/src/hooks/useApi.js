import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../services/api';
import { useToast } from '../context/ToastContext';

/**
 * Carrega dados da API e recarrega quando a URL ou os parâmetros mudam.
 * url = null deixa a busca em espera (ex.: enquanto a turma não foi escolhida).
 */
export function useApi(url, params) {
  const chave = url ? url + JSON.stringify(params ?? {}) : null;
  const [estado, setEstado] = useState({ dados: null, carregando: Boolean(url), erro: null });
  const ultima = useRef(0);

  const carregar = useCallback(async () => {
    if (!url) {
      setEstado({ dados: null, carregando: false, erro: null });
      return;
    }
    const id = ++ultima.current;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    try {
      const dados = await api.get(url, params);
      if (id === ultima.current) setEstado({ dados, carregando: false, erro: null });
    } catch (erro) {
      if (id === ultima.current) setEstado({ dados: null, carregando: false, erro });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return { ...estado, recarregar: carregar, setDados: (fn) => setEstado((e) => ({ ...e, dados: typeof fn === 'function' ? fn(e.dados) : fn })) };
}

/**
 * Estado de formulário com erros por campo vindos da API (validação do Controller).
 */
export function useForm(inicial) {
  const [valores, setValores] = useState(inicial);
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const toast = useToast();

  const set = useCallback((campo, valor) => {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErros((e) => (e[campo] ? { ...e, [campo]: undefined } : e));
  }, []);

  /** Props prontas para <Campo>: value, onChange e erro. */
  const campo = (nome, transformar) => ({
    name: nome,
    value: valores[nome] ?? '',
    erro: erros[nome],
    onChange: (e) => set(nome, transformar ? transformar(e.target.value) : e.target.value),
  });

  /** Executa o envio; erros de validação vão para os campos, os demais viram aviso. */
  const enviar = async (fn) => {
    setEnviando(true);
    setErros({});
    try {
      return await fn(valores);
    } catch (erro) {
      if (erro instanceof ApiError && erro.campos && Object.keys(erro.campos).length) setErros(erro.campos);
      toast.erro(erro);
      return undefined;
    } finally {
      setEnviando(false);
    }
  };

  return { valores, setValores, set, campo, erros, setErros, enviando, enviar, resetar: () => { setValores(inicial); setErros({}); } };
}
