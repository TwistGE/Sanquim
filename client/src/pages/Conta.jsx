// Minha conta: troca de senha (obrigatória depois que a secretaria redefine a senha).
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useForm } from '../hooks/useApi';
import { Alerta, Botao, Campo, Card, PageHeader } from '../components/ui';
import { rotuloPerfil } from '../components/navegacao';

export default function Conta() {
  const { usuario, recarregar } = useAuth();
  const toast = useToast();
  const navegar = useNavigate();
  const form = useForm({ senhaAtual: '', novaSenha: '', confirmacao: '' });
  const obrigatoria = usuario.trocarSenha;

  const salvar = (e) => {
    e.preventDefault();
    form.enviar(async (v) => {
      await api.post('/auth/trocar-senha', v);
      toast.sucesso('Senha alterada com sucesso.');
      form.resetar();
      const u = await recarregar();
      if (obrigatoria) navegar(u.paginaInicial, { replace: true });
    });
  };

  return (
    <>
      <PageHeader titulo="Minha conta" descricao="Seus dados de acesso." />
      <div className="grid grid-2">
        <Card titulo="Trocar senha">
          <form className="stack" onSubmit={salvar}>
            {obrigatoria && (
              <Alerta tipo="aviso">
                Sua senha foi definida pela secretaria e é <strong>provisória</strong>. Crie uma senha nova para continuar.
              </Alerta>
            )}
            <Campo rotulo={obrigatoria ? 'Senha provisória' : 'Senha atual'} type="password" autoComplete="current-password" {...form.campo('senhaAtual')} />
            <Campo rotulo="Nova senha" type="password" autoComplete="new-password" ajuda="Mínimo de 6 caracteres." {...form.campo('novaSenha')} />
            <Campo rotulo="Confirme a nova senha" type="password" autoComplete="new-password" {...form.campo('confirmacao')} />
            <Botao type="submit" variante="primario" icone={KeyRound} carregando={form.enviando} style={{ alignSelf: 'flex-start' }}>
              Salvar nova senha
            </Botao>
          </form>
        </Card>
        <Card titulo="Dados de acesso">
          <dl className="dl">
            <dt>Nome</dt><dd>{usuario.nome}</dd>
            <dt>Usuário</dt><dd>{usuario.login}</dd>
            <dt>Perfil</dt><dd>{rotuloPerfil[usuario.perfil]}</dd>
            <dt>E-mail</dt><dd>{usuario.email ?? '—'}</dd>
          </dl>
          <p className="muted small mt">Para alterar nome ou e-mail, procure a secretaria.</p>
        </Card>
      </div>
    </>
  );
}
