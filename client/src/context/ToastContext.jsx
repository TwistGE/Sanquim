import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

const ToastContext = createContext(null);
let proximoId = 1;

/** Avisos na tela (substituem os alert() do site antigo). */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const fechar = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const mostrar = useCallback(
    (tipo, texto) => {
      const id = proximoId++;
      setToasts((t) => [...t.slice(-3), { id, tipo, texto }]);
      setTimeout(() => fechar(id), tipo === 'erro' ? 7000 : 4000);
    },
    [fechar]
  );

  const valor = useMemo(
    () => ({
      sucesso: (t) => mostrar('ok', t),
      erro: (e) => mostrar('erro', typeof e === 'string' ? e : e?.message || 'Algo deu errado.'),
    }),
    [mostrar]
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tipo}`}>
            {t.tipo === 'ok' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
            <span className="toast__texto">{t.texto}</span>
            <button onClick={() => fechar(t.id)} aria-label="Fechar aviso">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
