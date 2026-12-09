// Materiais didáticos: professor e secretaria publicam; o aluno vê e baixa os da sua turma.
import { useState } from 'react';
import { Download, Trash2, Upload, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AreaTexto, Botao, Busca, Campo, CampoArquivo, Card, Confirmar, Estado, Modal, PageHeader, Tabela } from '../../components/ui';
import SeletorTurma, { separarTD, useMinhasTurmas } from '../../components/SeletorTurma';
import { dataHora, tamanho } from '../../utils/formato';

export default function Materiais() {
  const { usuario } = useAuth();
  const toast = useToast();
  const podeEnviar = usuario.perfil !== 'aluno';
  const [busca, setBusca] = useState('');
  const lista = useApi('/materiais');
  const [novo, setNovo] = useState(false);
  const [remover, setRemover] = useState(null);
  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((m) => !termo || `${m.Titulo} ${m.Disciplina} ${m.Turma}`.toLowerCase().includes(termo));

  const confirmarRemocao = async () => {
    try {
      await api.del(`/materiais/${remover.MaterialID}`);
      toast.sucesso('Material removido.');
      setRemover(null);
      lista.recarregar();
    } catch (e) {
      toast.erro(e);
    }
  };

  return (
    <>
      <PageHeader
        titulo="Materiais didáticos"
        descricao={podeEnviar ? 'Apostilas, listas e slides publicados para as turmas.' : 'Arquivos publicados pelos seus professores.'}
        acoes={podeEnviar && <Botao variante="primario" icone={Upload} onClick={() => setNovo(true)}>Enviar material</Botao>}
      />
      <div className="filtros"><Busca valor={busca} onChange={setBusca} placeholder="Buscar material ou disciplina" /></div>
      <Card flush>
        <Estado {...lista}>
          <Tabela chave="MaterialID" linhas={linhas} vazio="Nenhum material publicado."
            colunas={[
              { chave: 'Titulo', titulo: 'Material', ordenar: true, render: (l) => (
                <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                  <FileText size={18} color="var(--teal-600)" style={{ marginTop: 2, flex: 'none' }} />
                  <div><strong>{l.Titulo}</strong>{l.Descricao && <div className="small muted">{l.Descricao}</div>}</div>
                </div>
              ) },
              { chave: 'Disciplina', titulo: 'Disciplina', ordenar: true },
              ...(usuario.perfil === 'aluno' ? [] : [{ chave: 'Turma', titulo: 'Turma', ordenar: true }]),
              { chave: 'Autor', titulo: 'Enviado por' },
              { chave: 'CriadoEm', titulo: 'Data', ordenar: true, classe: 'nowrap', render: (l) => dataHora(l.CriadoEm) },
              {
                chave: 'acoes', titulo: '', classe: 'acoes',
                render: (l) => (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <a className="btn btn--pequeno" href={api.arquivo(`/materiais/${l.MaterialID}/arquivo`)} download>
                      <Download size={14} /> {tamanho(l.Tamanho)}
                    </a>
                    {(usuario.perfil === 'coordenador' || l.EnviadoPor === usuario.id) && (
                      <Botao pequeno className="btn--fantasma" icone={Trash2} aria-label="Remover material" onClick={() => setRemover(l)} />
                    )}
                  </div>
                ),
              },
            ]} />
        </Estado>
      </Card>
      {novo && <NovoMaterial aoFechar={() => setNovo(false)} aoSalvar={lista.recarregar} />}
      <Confirmar aberto={Boolean(remover)} titulo="Remover material" perigo textoConfirmar="Remover" aoFechar={() => setRemover(null)} aoConfirmar={confirmarRemocao}>
        Remover <strong>{remover?.Titulo}</strong>? Os alunos deixarão de ver o arquivo.
      </Confirmar>
    </>
  );
}

function NovoMaterial({ aoFechar, aoSalvar }) {
  const toast = useToast();
  const turmas = useMinhasTurmas();
  const [td, setTd] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const form = useForm({ titulo: '', descricao: '' });

  const salvar = () =>
    form.enviar(async (v) => {
      if (!arquivo) {
        form.setErros({ arquivo: 'Escolha o arquivo' });
        throw new Error('Escolha o arquivo do material.');
      }
      const { turmaId, disciplinaId } = separarTD(td);
      const fd = new FormData();
      fd.append('turmaId', turmaId ?? '');
      fd.append('disciplinaId', disciplinaId ?? '');
      fd.append('titulo', v.titulo);
      fd.append('descricao', v.descricao);
      fd.append('arquivo', arquivo);
      const r = await api.post('/materiais', fd);
      toast.sucesso(r.mensagem);
      aoSalvar();
      aoFechar();
    });

  return (
    <Modal titulo="Enviar material" aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone={Upload} carregando={form.enviando} onClick={salvar}>Publicar</Botao></>}>
      <div className="stack">
        <SeletorTurma atribuicoes={turmas.dados ?? []} valor={td} onChange={setTd} erro={form.erros.turmaId || form.erros.disciplinaId} />
        <Campo rotulo="Título" obrigatorio {...form.campo('titulo')} />
        <AreaTexto rotulo="Descrição" rows={3} {...form.campo('descricao')} />
        <CampoArquivo rotulo="Arquivo" obrigatorio arquivo={arquivo} erro={form.erros.arquivo} ajuda="PDF, Word, PowerPoint, Excel, imagens ou ZIP, até 5 MB."
          aceitar=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.jpg,.jpeg,.png"
          onChange={(f) => { setArquivo(f); form.setErros({}); }} />
      </div>
    </Modal>
  );
}
