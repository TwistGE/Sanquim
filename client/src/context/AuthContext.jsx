import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, aoMudarSessao } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    try {
      const { usuario: u } = await api.get('/auth/me', undefined, { silencioso: true });
      setUsuario(u);
      return u;
    } catch {
      setUsuario(null);
      return null;
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    recarregar();
    // Sessão expirada em qualquer tela: volta para o login. Senha provisória: força a troca.
    return aoMudarSessao((status) => {
      if (status === 401) setUsuario(null);
      if (status === 428) setUsuario((u) => (u ? { ...u, trocarSenha: true } : u));
    });
  }, [recarregar]);

  const entrar = useCallback(async (login, senha) => {
    const { usuario: u } = await api.post('/auth/login', { login, senha }, { silencioso: true });
    setUsuario(u);
    return u;
  }, []);

  const sair = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {});
    setUsuario(null);
  }, []);

  const valor = useMemo(() => ({ usuario, carregando, entrar, sair, recarregar }), [usuario, carregando, entrar, sair, recarregar]);
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
