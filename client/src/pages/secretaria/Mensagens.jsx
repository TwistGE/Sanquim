// Caixa de mensagens da secretaria (alunos e professores escrevem pela tela "Fale com a secretaria").
import { useState } from 'react';
import { Paperclip, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Abas, AreaTexto, Badge, Botao, Card, Estado, Modal, PageHeader, StatusBadge, Tabela } from '../../components/ui';
import { dataHora } from '../../utils/formato';
import { rotuloPerfil } from '../../components/navegacao';

export default function Mensagens() {
  const [status, setStatus] = useState('aberta');
  const lista = useApi('/mensagens', { status });
  const [aberta, setAberta] = useState(null);
  return (
    <>
      <PageHeader titulo="Mensagens" descricao="Pedidos de alunos e professores." />
      <Abas abas={[{ valor: 'aberta', rotulo: 'Aguardando resposta' }, { valor: 'respondida', rotulo: 'Respondidas' }, { valor: '', rotulo: 'Todas' }]} ativa={status} onChange={setStatus} />
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="MensagemID" linhas={lista.dados ?? []} aoClicar={setAberta} vazio="Nenhuma mensagem."
            colunas={[
              { chave: 'CriadoEm', titulo: 'Recebida', ordenar: true, classe: 'nowrap', render: (l) => dataHora(l.CriadoEm) },
              { chave: 'Remetente', titulo: 'De', ordenar: true, render: (l) => (
                <div>{l.Remetente}<div className="small muted">{rotuloPerfil[l.Perfil]}{l.Turma ? ` · ${l.Turma}` : ''}</div></div>
              ) },
              { chave: 'Topico', titulo: 'Tópico', render: (l) => <Badge tipo="marca">{l.Topico}</Badge> },
              { chave: 'Assunto', titulo: 'Assunto', render: (l) => <>{l.Assunto} {l.NomeArquivo && <Paperclip size={14} aria-label="com anexo" />}</> },
              { chave: 'Status', titulo: 'Status', render: (l) => <StatusBadge status={l.Status} /> },
            ]} />
        </Estado>
      </Card>
      {aberta && <Responder mensagem={aberta} aoFechar={() => setAberta(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function Responder({ mensagem: m, aoFechar, aoSalvar }) {
  const toast = useToast();
  const form = useForm({ resposta: m.Resposta ?? '' });
  const salvar = () =>
    form.enviar(async (v) => {
      await api.post(`/mensagens/${m.MensagemID}/responder`, v);
      toast.sucesso('Resposta enviada.');
      aoSalvar();
      aoFechar();
    });
  return (
    <Modal titulo={m.Assunto} aberto aoFechar={aoFechar} grande
      rodape={<><Botao onClick={aoFechar}>Fechar</Botao><Botao variante="primario" icone={Send} carregando={form.enviando} onClick={salvar}>{m.Status === 'respondida' ? 'Atualizar resposta' : 'Responder'}</Botao></>}>
      <div className="stack">
        <div className="row small muted">
          <span><strong>{m.Remetente}</strong> ({rotuloPerfil[m.Perfil]}{m.Turma ? ` · ${m.Turma}` : ''})</span>
          <span>· {dataHora(m.CriadoEm)}</span>
          <Badge tipo="marca">{m.Topico}</Badge>
        </div>
        <div className="card" style={{ padding: 16, whiteSpace: 'pre-wrap' }}>{m.Conteudo}</div>
        {m.NomeArquivo && (
          <a className="btn btn--pequeno" style={{ alignSelf: 'flex-start' }} href={api.arquivo(`/mensagens/${m.MensagemID}/anexo`)} target="_blank" rel="noreferrer">
            <Paperclip size={14} /> {m.NomeArquivo}
          </a>
        )}
        {m.RespondidoEm && <p className="small muted">Respondida por {m.RespondidoPorNome} em {dataHora(m.RespondidoEm)}</p>}
        <AreaTexto rotulo="Resposta" {...form.campo('resposta')} rows={5} />
      </div>
    </Modal>
  );
}
