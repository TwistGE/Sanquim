// Fale com a secretaria (aluno e professor): envia pedidos e acompanha as respostas.
import { Send, Paperclip } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { AreaTexto, Badge, Botao, Campo, CampoArquivo, Card, Estado, PageHeader, Selecao, StatusBadge, Vazio } from '../../components/ui';
import { dataHora } from '../../utils/formato';

const TOPICOS = ['Documentos', 'Frequência', 'Notas', 'Matrícula', 'Sala de aula', 'Outros'];

export default function FaleSecretaria() {
  const toast = useToast();
  const lista = useApi('/mensagens');
  const form = useForm({ topico: '', assunto: '', conteudo: '' });
  const [anexo, setAnexo] = useState(null);

  const enviar = (e) => {
    e.preventDefault();
    form.enviar(async (v) => {
      const fd = new FormData();
      Object.entries(v).forEach(([k, val]) => fd.append(k, val));
      if (anexo) fd.append('anexo', anexo);
      const r = await api.post('/mensagens', fd);
      toast.sucesso(r.mensagem);
      form.resetar();
      setAnexo(null);
      lista.recarregar();
    });
  };

  return (
    <>
      <PageHeader titulo="Fale com a secretaria" descricao="Pedidos de documentos, justificativas de falta e outras solicitações." />
      <div className="grid grid-2">
        <Card titulo="Nova mensagem">
          <form className="stack" onSubmit={enviar}>
            <Selecao rotulo="Tópico" obrigatorio {...form.campo('topico')} opcoes={TOPICOS.map((t) => ({ valor: t, rotulo: t }))} />
            <Campo rotulo="Assunto" obrigatorio {...form.campo('assunto')} />
            <AreaTexto rotulo="Mensagem" obrigatorio rows={5} {...form.campo('conteudo')} />
            <CampoArquivo rotulo="Anexo (opcional)" arquivo={anexo} onChange={setAnexo} ajuda="Ex.: atestado médico. Até 5 MB."
              aceitar=".pdf,.doc,.docx,.jpg,.jpeg,.png" />
            <Botao type="submit" variante="primario" icone={Send} carregando={form.enviando} style={{ alignSelf: 'flex-start' }}>Enviar</Botao>
          </form>
        </Card>
        <Card titulo="Minhas mensagens" flush>
          <Estado {...lista}>
            {lista.dados?.length ? (
              <ul className="lista">
                {lista.dados.map((m) => (
                  <li key={m.MensagemID} style={{ alignItems: 'flex-start' }}>
                    <div className="lista__corpo">
                      <div className="row">
                        <span className="lista__titulo">{m.Assunto}</span>
                        <StatusBadge status={m.Status} />
                      </div>
                      <div className="lista__sub">
                        <Badge tipo="marca">{m.Topico}</Badge> {dataHora(m.CriadoEm)} {m.NomeArquivo && <><Paperclip size={12} /> {m.NomeArquivo}</>}
                      </div>
                      <p className="small" style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}>{m.Conteudo}</p>
                      {m.Resposta && (
                        <div className="alerta alerta--ok" style={{ marginTop: 10 }}>
                          <div>
                            <strong>Resposta da secretaria</strong> <span className="small">({dataHora(m.RespondidoEm)})</span>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{m.Resposta}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <Vazio titulo="Nenhuma mensagem enviada" />}
          </Estado>
        </Card>
      </div>
    </>
  );
}
