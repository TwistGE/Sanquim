// Usuários e senhas: a secretaria cria logins, bloqueia acessos e redefine senhas (sem e-mail).
import { useState } from 'react';
import { KeyRound, Lock, Unlock, UserPlus } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Abas, Alerta, Badge, Botao, Busca, Campo, Card, Confirmar, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';
import { dataHora } from '../../utils/formato';
import { rotuloPerfil } from '../../components/navegacao';
import AcessoCriado from './AcessoCriado';

export default function Usuarios() {
  const { usuario: eu } = useAuth();
  const toast = useToast();
  const [perfil, setPerfil] = useState('');
  const [busca, setBusca] = useState('');
  const lista = useApi('/usuarios', { perfil });
  const [redefinir, setRedefinir] = useState(null);
  const [bloquear, setBloquear] = useState(null);
  const [novo, setNovo] = useState(false);
  const [carregandoStatus, setCarregandoStatus] = useState(false);
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((u) => !termo || `${u.Nome} ${u.Login}`.toLowerCase().includes(termo));

  const alterarStatus = async () => {
    setCarregandoStatus(true);
    try {
      const status = bloquear.Status === 'ativo' ? 'bloqueado' : 'ativo';
      await api.patch(`/usuarios/${bloquear.UsuarioID}/status`, { status });
      toast.sucesso(status === 'ativo' ? 'Acesso liberado.' : 'Acesso bloqueado.');
      setBloquear(null);
      lista.recarregar();
    } catch (e) {
      toast.erro(e);
    } finally {
      setCarregandoStatus(false);
    }
  };

  return (
    <>
      <PageHeader
        titulo="Usuários e senhas"
        descricao="Esqueceu a senha? Redefina aqui: o sistema gera uma senha provisória e pede a troca no próximo acesso."
        acoes={<Botao variante="primario" icone={UserPlus} onClick={() => setNovo(true)}>Novo usuário</Botao>}
      />
      <Abas abas={[{ valor: '', rotulo: 'Todos' }, { valor: 'aluno', rotulo: 'Alunos' }, { valor: 'professor', rotulo: 'Professores' }, { valor: 'coordenador', rotulo: 'Secretaria' }]}
        ativa={perfil} onChange={setPerfil} />
      <div className="filtros"><Busca valor={busca} onChange={setBusca} placeholder="Buscar por nome ou usuário" /></div>
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="UsuarioID" linhas={linhas}
            colunas={[
              { chave: 'Login', titulo: 'Usuário', ordenar: true, classe: 'nowrap' },
              { chave: 'Nome', titulo: 'Nome', ordenar: true },
              { chave: 'Perfil', titulo: 'Perfil', render: (l) => <Badge tipo="marca">{rotuloPerfil[l.Perfil]}</Badge> },
              { chave: 'UltimoAcesso', titulo: 'Último acesso', ordenar: true, render: (l) => (l.UltimoAcesso ? dataHora(l.UltimoAcesso) : <span className="muted">nunca</span>) },
              { chave: 'Status', titulo: 'Situação', render: (l) => (
                <div className="row"><StatusBadge status={l.Status} />{l.TrocarSenha ? <Badge tipo="aviso">senha provisória</Badge> : null}</div>
              ) },
              {
                chave: 'acoes', titulo: '', classe: 'acoes',
                render: (l) => (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <Botao pequeno icone={KeyRound} onClick={() => setRedefinir(l)}>Redefinir senha</Botao>
                    {l.UsuarioID !== eu.id && (
                      <Botao pequeno icone={l.Status === 'ativo' ? Lock : Unlock} onClick={() => setBloquear(l)}>
                        {l.Status === 'ativo' ? 'Bloquear' : 'Liberar'}
                      </Botao>
                    )}
                  </div>
                ),
              },
            ]} />
        </Estado>
      </Card>

      {redefinir && <Redefinir usuario={redefinir} aoFechar={() => { setRedefinir(null); lista.recarregar(); }} />}
      {novo && <NovoUsuario aoFechar={() => setNovo(false)} aoSalvar={lista.recarregar} />}
      <Confirmar aberto={Boolean(bloquear)} titulo={bloquear?.Status === 'ativo' ? 'Bloquear acesso' : 'Liberar acesso'} perigo={bloquear?.Status === 'ativo'}
        textoConfirmar={bloquear?.Status === 'ativo' ? 'Bloquear' : 'Liberar'} carregando={carregandoStatus}
        aoFechar={() => setBloquear(null)} aoConfirmar={alterarStatus}>
        {bloquear?.Status === 'ativo'
          ? <>O usuário <strong>{bloquear?.Login}</strong> ({bloquear?.Nome}) não vai mais conseguir entrar no sistema.</>
          : <>Liberar o acesso de <strong>{bloquear?.Login}</strong> ({bloquear?.Nome})?</>}
      </Confirmar>
    </>
  );
}

function Redefinir({ usuario, aoFechar }) {
  const form = useForm({ novaSenha: '' });
  const [resultado, setResultado] = useState(null);
  const salvar = () => form.enviar(async (v) => setResultado(await api.post(`/usuarios/${usuario.UsuarioID}/redefinir-senha`, v)));

  if (resultado) return <AcessoCriado acesso={resultado} titulo="Senha redefinida" nome={usuario.Nome} aoFechar={aoFechar} />;
  return (
    <Modal titulo="Redefinir senha" aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone={KeyRound} carregando={form.enviando} onClick={salvar}>Redefinir</Botao></>}>
      <div className="stack">
        <Alerta tipo="info">Confira a identidade de <strong>{usuario.Nome}</strong> (usuário {usuario.Login}) antes de redefinir.</Alerta>
        <Campo rotulo="Senha provisória (opcional)" ajuda="Deixe em branco para o sistema gerar uma senha fácil de ditar." {...form.campo('novaSenha')} />
      </div>
    </Modal>
  );
}

function NovoUsuario({ aoFechar, aoSalvar }) {
  const pessoas = useApi('/usuarios/sem-login');
  const form = useForm({ perfil: 'coordenador', pessoaId: '', login: '', nome: '', email: '' });
  const [acesso, setAcesso] = useState(null);
  const v = form.valores;
  const disponiveis = (pessoas.dados ?? []).filter((p) => p.Perfil === v.perfil);

  const salvar = () =>
    form.enviar(async (valores) => {
      const corpo = valores.perfil === 'coordenador'
        ? { perfil: 'coordenador', nome: valores.nome, email: valores.email, login: valores.login }
        : { perfil: valores.perfil, pessoaId: valores.pessoaId, login: valores.login };
      setAcesso(await api.post('/usuarios', corpo));
      aoSalvar();
    });

  if (acesso) return <AcessoCriado acesso={acesso} titulo="Usuário criado" aoFechar={aoFechar} />;
  return (
    <Modal titulo="Novo usuário" aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Criar acesso</Botao></>}>
      <div className="form-grid">
        <Selecao className="col-12" rotulo="Perfil" vazio={false} {...form.campo('perfil')}
          opcoes={[{ valor: 'coordenador', rotulo: 'Secretaria / coordenação' }, { valor: 'professor', rotulo: 'Professor' }, { valor: 'aluno', rotulo: 'Aluno' }]} />
        {v.perfil === 'coordenador' ? (
          <>
            <Campo className="col-12" rotulo="Nome" obrigatorio {...form.campo('nome')} />
            <Campo className="col-12" rotulo="E-mail" type="email" {...form.campo('email')} />
          </>
        ) : (
          <Selecao className="col-12" rotulo={v.perfil === 'aluno' ? 'Aluno sem login' : 'Professor sem login'} obrigatorio
            vazio={disponiveis.length ? 'Escolha...' : 'Todos já possuem login'}
            {...form.campo('pessoaId')}
            onChange={(e) => {
              form.set('pessoaId', e.target.value);
              const p = disponiveis.find((x) => String(x.PessoaID) === e.target.value);
              if (p?.Sugestao) form.set('login', p.Sugestao);
            }}
            opcoes={disponiveis.map((p) => ({ valor: p.PessoaID, rotulo: p.Nome }))} />
        )}
        <Campo className="col-12" rotulo="Usuário (login)" obrigatorio ajuda={v.perfil === 'aluno' ? 'Para alunos, use o RA.' : 'Ex.: nome.sobrenome'} {...form.campo('login')} />
        <p className="col-12 small muted">A senha provisória é gerada automaticamente.</p>
      </div>
    </Modal>
  );
}
