import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PublicoTopo({ titulo, children }) {
  useEffect(() => {
    document.title = `${titulo} | Colégio Sanquim`;
  }, [titulo]);
  return (
    <div className="publico-pagina">
      <header className="publico-topo">
        <div className="publico-topo__inner">
          <Link to="/login"><img src="/sanquimLogo.webp" alt="Colégio Sanquim" /></Link>
          <Link to="/login" className="btn btn--fantasma btn--pequeno"><ArrowLeft size={16} /> Voltar ao login</Link>
        </div>
      </header>
      <main className="publico-conteudo">{children}</main>
    </div>
  );
}
