// Matrículas: lista, nova matrícula (aluno existente ou novo), troca de turma e
// caso de uso "Cancelar Matrícula" (com confirmação da senha do coordenador).
import { useState } from 'react';
import { UserPlus, ArrowRightLeft, Ban } from 'lucide-react';
import { api } from '../../services/api';
import { useApi, useForm } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Abas, Alerta, AreaTexto, Botao, Busca, Campo, Card, Estado, Modal, PageHeader, Selecao, StatusBadge, Tabela } from '../../components/ui';
import { data, dataHora } from '../../utils/formato';
import FormPessoa, { alunoVazio } from './FormPessoa';
import AcessoCriado from './AcessoCriado';

export default function Matriculas() {
  const [status, setStatus] = useState('ativa');
  const [turmaId, setTurmaId] = useState('');
  const [busca, setBusca] = useState('');
  const lista = useApi('/matriculas', { status, turmaId });
  const turmas = useApi('/turmas');
  const [nova, setNova] = useState(false);
  const [transferir, setTransferir] = useState(null);
  const [cancelar, setCancelar] = useState(null);

  const termo = busca.trim().toLowerCase();
  const linhas = (lista.dados ?? []).filter((m) => !termo || `${m.Aluno} ${m.RA} ${m.NumeroMatricula}`.toLowerCase().includes(termo));

  return (
    <>
      <PageHeader
        titulo="Matrículas"
        descricao="Alunos matriculados por turma. O cancelamento não apaga dados: o aluno fica inativo."
        acoes={<Botao variante="primario" icone={UserPlus} onClick={() => setNova(true)}>Nova matrícula</Botao>}
      />
      <Abas
        abas={[{ valor: 'ativa', rotulo: 'Ativas' }, { valor: 'cancelada', rotulo: 'Canceladas' }, { valor: '', rotulo: 'Todas' }]}
        ativa={status}
        onChange={setStatus}
      />
      <div className="filtros">
        <Busca valor={busca} onChange={setBusca} placeholder="Buscar por nome, RA ou número" />
        <Selecao rotulo="Turma" vazio="Todas as turmas" value={turmaId} onChange={(e) => setTurmaId(e.target.value)}
          opcoes={(turmas.dados ?? []).map((t) => ({ valor: t.TurmaID, rotulo: t.Nome }))} />
      </div>
      <Card flush>
        <Estado {...lista}>
          <Tabela
            chave="MatriculaID"
            linhas={linhas}
            colunas={[
              { chave: 'NumeroMatricula', titulo: 'Matrícula', classe: 'num nowrap', ordenar: true },
              { chave: 'RA', titulo: 'RA', classe: 'num', ordenar: true },
              { chave: 'Aluno', titulo: 'Aluno', ordenar: true },
              { chave: 'Curso', titulo: 'Curso', ordenar: true },
              { chave: 'Turma', titulo: 'Turma', ordenar: true },
              { chave: 'DataMatricula', titulo: 'Data', ordenar: true, render: (l) => data(l.DataMatricula) },
              { chave: 'Status', titulo: 'Status', render: (l) => (
                <span title={l.MotivoCancelamento ? `${dataHora(l.DataCancelamento)}: ${l.MotivoCancelamento}` : undefined}><StatusBadge status={l.Status} /></span>
              ) },
              {
                chave: 'acoes', titulo: '', classe: 'acoes',
                render: (l) => l.Status === 'ativa' && (
                  <div className="row" style={{ justifyContent: 'flex-end' }}>
                    <Botao pequeno icone={ArrowRightLeft} onClick={() => setTransferir(l)}>Trocar turma</Botao>
                    <Botao pequeno icone={Ban} onClick={() => setCancelar(l)}>Cancelar</Botao>
                  </div>
                ),
              },
            ]}
          />
        </Estado>
      </Card>

      {nova && <NovaMatricula turmas={turmas.dados ?? []} aoFechar={() => setNova(false)} aoSalvar={lista.recarregar} />}
      {transferir && <TrocarTurma matricula={transferir} turmas={turmas.dados ?? []} aoFechar={() => setTransferir(null)} aoSalvar={lista.recarregar} />}
      {cancelar && <CancelarMatricula matricula={cancelar} aoFechar={() => setCancelar(null)} aoSalvar={lista.recarregar} />}
    </>
  );
}

function opcoesTurma(turmas, cursoId) {
  return turmas
    .filter((t) => t.Status === 'ativa' && (!cursoId || t.CursoID === cursoId))
    .map((t) => ({ valor: t.TurmaID, rotulo: `${t.Nome} · ${t.Periodo} · ${t.Vagas - t.Matriculados} vaga(s)`, desabilitado: t.Matriculados >= t.Vagas }));
}

function NovaMatricula({ turmas, aoFechar, aoSalvar }) {
  const [modo, setModo] = useState('existente');
  const alunos = useApi('/alunos');
  const form = useForm({ ...alunoVazio, turmaId: '', alunoId: '' });
  const [acesso, setAcesso] = useState(null);
  const semMatricula = (alunos.dados ?? []).filter((a) => !a.MatriculaID);

  const salvar = () =>
    form.enviar(async (v) => {
      const corpo = { turmaId: v.turmaId };
      if (modo === 'existente') corpo.alunoId = v.alunoId;
      else corpo.aluno = Object.fromEntries(Object.keys(alunoVazio).map((k) => [k, v[k]]));
      const r = await api.post('/matriculas', corpo);
      aoSalvar();
      setAcesso(r);
    });

  if (acesso) {
    return (
      <AcessoCriado acesso={acesso.acesso} titulo="Matrícula realizada" nome={acesso.nome} aoFechar={aoFechar}>
        <Alerta tipo="ok">RA <strong>{acesso.ra}</strong> · matrícula <strong>{acesso.numeroMatricula}</strong>.</Alerta>
      </AcessoCriado>
    );
  }

  // Erros de validação do aluno novo chegam como "aluno.Nome"
  const campo = (nome, t) => ({ ...form.campo(nome, t), erro: form.erros[nome] ?? form.erros[`aluno.${nome}`] });

  return (
    <Modal titulo="Nova matrícula" aberto grande aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Matricular</Botao></>}>
      <div className="stack">
        <Abas abas={[{ valor: 'existente', rotulo: 'Aluno já cadastrado' }, { valor: 'novo', rotulo: 'Cadastrar aluno novo' }]} ativa={modo} onChange={setModo} />
        {modo === 'existente' ? (
          <Selecao rotulo="Aluno (sem matrícula ativa)" {...campo('alunoId')}
            vazio={semMatricula.length ? 'Escolha o aluno...' : 'Todos os alunos já estão matriculados'}
            opcoes={semMatricula.map((a) => ({ valor: a.AlunoID, rotulo: `${a.Nome} · RA ${a.RA}` }))} />
        ) : (
          <FormPessoa campo={campo} aluno />
        )}
        <Selecao rotulo="Turma" obrigatorio {...campo('turmaId')} opcoes={opcoesTurma(turmas)} />
        <p className="muted small">Para candidatos que fizeram a pré-matrícula pelo site, use a tela Pré-matrículas.</p>
      </div>
    </Modal>
  );
}

function TrocarTurma({ matricula, turmas, aoFechar, aoSalvar }) {
  const toast = useToast();
  const form = useForm({ turmaId: '' });
  const salvar = () =>
    form.enviar(async (v) => {
      await api.patch(`/matriculas/${matricula.MatriculaID}/turma`, v);
      toast.sucesso('Turma alterada.');
      aoSalvar();
      aoFechar();
    });
  return (
    <Modal titulo="Trocar de turma" aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Voltar</Botao><Botao variante="primario" carregando={form.enviando} onClick={salvar}>Confirmar troca</Botao></>}>
      <div className="stack">
        <p><strong>{matricula.Aluno}</strong> está na turma <strong>{matricula.Turma}</strong>.</p>
        <Selecao rotulo="Nova turma (mesmo curso)" {...form.campo('turmaId')}
          opcoes={opcoesTurma(turmas.filter((t) => t.TurmaID !== matricula.TurmaID), matricula.CursoID)} vazio="Escolha..." />
        <p className="muted small">Notas e faltas já lançadas continuam no histórico da turma anterior.</p>
      </div>
    </Modal>
  );
}

function CancelarMatricula({ matricula, aoFechar, aoSalvar }) {
  const toast = useToast();
  const form = useForm({ motivo: '', senha: '' });
  const salvar = () =>
    form.enviar(async (v) => {
      const r = await api.post(`/matriculas/${matricula.MatriculaID}/cancelar`, v);
      toast.sucesso(r.mensagem);
      aoSalvar();
      aoFechar();
    });
  return (
    <Modal titulo="Cancelar matrícula" aberto aoFechar={aoFechar}
      rodape={<><Botao onClick={aoFechar}>Voltar</Botao><Botao variante="perigo" icone={Ban} carregando={form.enviando} onClick={salvar}>Cancelar matrícula</Botao></>}>
      <div className="stack">
        <Alerta tipo="aviso">
          Confira os dados: <strong>{matricula.Aluno}</strong> (RA {matricula.RA}), {matricula.Turma}, matrícula {matricula.NumeroMatricula}.
          O aluno será marcado como inativo e sairá da turma. Os registros não são apagados.
        </Alerta>
        <AreaTexto rotulo="Motivo" obrigatorio placeholder="Ex.: transferência para outra rede de ensino" {...form.campo('motivo')} />
        <Campo rotulo="Confirme sua senha" obrigatorio type="password" autoComplete="current-password" {...form.campo('senha')} ajuda="Verificação de segurança exigida para cancelar." />
      </div>
    </Modal>
  );
}
