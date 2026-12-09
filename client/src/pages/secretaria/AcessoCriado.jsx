// Mostra login e senha provisória gerados (matrícula, novo professor, redefinição de senha).
import { Copy, Printer } from 'lucide-react';
import { Alerta, Botao, Modal } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

export default function AcessoCriado({ acesso, titulo = 'Acesso criado', nome, aoFechar, children }) {
  const toast = useToast();
  if (!acesso) return null;
  const copiar = () =>
    navigator.clipboard?.writeText(`Usuário: ${acesso.login}\nSenha provisória: ${acesso.senhaProvisoria}`).then(() => toast.sucesso('Dados copiados.'));
  return (
    <Modal
      titulo={titulo}
      aberto
      aoFechar={aoFechar}
      rodape={
        <>
          <Botao icone={Copy} onClick={copiar}>Copiar</Botao>
          <Botao icone={Printer} onClick={() => window.print()}>Imprimir</Botao>
          <Botao variante="primario" onClick={aoFechar}>Concluir</Botao>
        </>
      }
    >
      <div className="stack">
        {children}
        {nome && <p>Entregue os dados abaixo para <strong>{nome}</strong>:</p>}
        <dl className="dl">
          <dt>Usuário</dt><dd><span className="senha-provisoria">{acesso.login}</span></dd>
          <dt>Senha provisória</dt><dd><span className="senha-provisoria">{acesso.senhaProvisoria}</span></dd>
        </dl>
        <Alerta tipo="aviso">A senha aparece só agora. No primeiro acesso o sistema pede uma senha nova.</Alerta>
      </div>
    </Modal>
  );
}
