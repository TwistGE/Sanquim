import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogIn, ClipboardList } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Alerta, Botao, Campo } from '../../components/ui';

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={usuario.trocarSenha ? '/conta' : usuario.paginaInicial} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    if (!login.trim() || !senha) return setErro('Preencha usuário e senha.');
    setEnviando(true);
    setErro('');
    try {
      const u = await entrar(login, senha);
      const destino = local.state?.de?.startsWith(u.paginaInicial) ? local.state.de : u.paginaInicial;
      navegar(u.trocarSenha ? '/conta' : destino, { replace: true });
    } catch (err) {
      setErro(err.message);
      setEnviando(false);
    }
  };

  return (
    <div className="publico">
      <div className="publico__arte">
        <img src="/sanquimLogo.webp" alt="Colégio Sanquim" />
        <div>
          <h1>Sistema acadêmico do Colégio Sanquim</h1>
          <p>Matrículas, chamada, planos de aula, notas e materiais num só lugar, no computador ou no celular.</p>
          <ul className="publico__lista">
            <li><CheckCircle2 size={18} /> Secretaria: matrículas, turmas e declarações</li>
            <li><CheckCircle2 size={18} /> Professores: chamada, notas e planos de aula</li>
            <li><CheckCircle2 size={18} /> Alunos: boletim, faltas e materiais</li>
          </ul>
        </div>
        <small style={{ color: '#cfe3e1' }}>ClassLogs · Mogi Mirim - SP</small>
      </div>

      <div className="publico__form">
        <div className="login-card">
          <img className="logo-mobile" src="/sanquimLogo.webp" alt="Colégio Sanquim" />
          <h2>Entrar</h2>
          <p className="muted" style={{ margin: '4px 0 24px' }}>Use o usuário e a senha fornecidos pela secretaria.</p>

          <form onSubmit={enviar} className="stack" noValidate>
            {erro && <Alerta tipo="erro">{erro}</Alerta>}
            <Campo rotulo="Usuário" value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoFocus ajuda="Alunos: use o RA." />
            <Campo rotulo="Senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
            <Botao type="submit" variante="primario" bloco carregando={enviando} icone={LogIn}>
              Entrar
            </Botao>
            <Link to="/esqueci-senha" className="center small">Esqueci minha senha</Link>
          </form>

          <div className="card mt" style={{ padding: 16 }}>
            <div className="row">
              <ClipboardList size={20} color="var(--teal-600)" />
              <div style={{ flex: 1 }}>
                <strong>Quer estudar no Sanquim?</strong>
                <p className="small muted">Faça a pré-matrícula online ou acompanhe pelo protocolo.</p>
              </div>
            </div>
            <div className="row mt" style={{ marginTop: 12 }}>
              <Link to="/pre-matricula" className="btn btn--pequeno btn--primario">Fazer pré-matrícula</Link>
              <Link to="/pre-matricula/consulta" className="btn btn--pequeno">Consultar protocolo</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
