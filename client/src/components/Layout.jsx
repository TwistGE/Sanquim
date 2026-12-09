// Layout único dos três perfis: muda só o menu (definido em navegacao.js).
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { LogOut, Menu, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { menus, rotuloPerfil } from './navegacao';
import { iniciais } from '../utils/formato';

export default function Layout() {
  const { usuario, sair } = useAuth();
  const [aberto, setAberto] = useState(false);
  const local = useLocation();
  useEffect(() => setAberto(false), [local.pathname]);

  const menu = menus[usuario.perfil] ?? [];

  return (
    <div className={`app ${aberto ? 'menu-aberto' : ''}`}>
      <a href="#conteudo" className="sr-only">Pular para o conteúdo</a>
      <aside className="sidebar" aria-label="Menu principal">
        <div className="sidebar__brand">
          <img src="/sanquimLogo.webp" alt="Colégio Sanquim" />
        </div>
        <span className="sidebar__perfil">{rotuloPerfil[usuario.perfil]}</span>
        <nav className="nav">
          {menu.map((grupo) => (
            <div key={grupo.grupo ?? 'principal'} className="nav">
              {grupo.grupo && <div className="nav__grupo">{grupo.grupo}</div>}
              {grupo.itens.map(({ para, rotulo, icone: Icone, fim }) => (
                <NavLink key={para} to={para} end={fim} className="nav__link">
                  <Icone size={18} />
                  {rotulo}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar__rodape">
          <div className="usuario">
            <div className="avatar" aria-hidden="true">{iniciais(usuario.nome)}</div>
            <div>
              <div className="usuario__nome">{usuario.nome}</div>
              <div className="usuario__login">{usuario.login}</div>
            </div>
          </div>
          <div className="sidebar__acoes">
            <Link to="/conta" className="btn btn--pequeno">
              <KeyRound size={15} /> Minha conta
            </Link>
            <button className="btn btn--pequeno" onClick={sair}>
              <LogOut size={15} /> Sair
            </button>
          </div>
        </div>
      </aside>
      <div className="overlay" onClick={() => setAberto(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setAberto(true)} aria-label="Abrir menu">
            <Menu size={22} />
          </button>
          <img src="/sanquimLogo.webp" alt="Colégio Sanquim" />
        </header>
        <main className="content" id="conteudo">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
