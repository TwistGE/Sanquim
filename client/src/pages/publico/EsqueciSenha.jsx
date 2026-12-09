import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import PublicoTopo from './PublicoTopo';
import { Card } from '../../components/ui';

export default function EsqueciSenha() {
  return (
    <PublicoTopo titulo="Esqueci minha senha">
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <Card>
          <div className="stack">
            <div className="stat__icone"><KeyRound size={22} /></div>
            <h1>Esqueceu a senha?</h1>
            <p>
              Por segurança, a senha é redefinida pela <strong>secretaria do colégio</strong>. Procure a secretaria com um documento com foto.
              Você vai receber uma <strong>senha provisória</strong> e o sistema vai pedir uma senha nova no primeiro acesso.
            </p>
            <p className="muted small">Alunos menores de idade podem pedir a redefinição pelo responsável.</p>
            <Link to="/login" className="btn btn--primario" style={{ alignSelf: 'flex-start' }}>Voltar ao login</Link>
          </div>
        </Card>
      </div>
    </PublicoTopo>
  );
}
