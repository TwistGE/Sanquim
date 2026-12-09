// Rotas da View. Cada perfil tem sua área; o layout é o mesmo para todos.
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Carregando } from './components/ui';

import Login from './pages/publico/Login';
import EsqueciSenha from './pages/publico/EsqueciSenha';
import PreMatricula from './pages/publico/PreMatricula';
import ConsultaProtocolo from './pages/publico/ConsultaProtocolo';
import Conta from './pages/Conta';

import PainelSecretaria from './pages/secretaria/Painel';
import PreMatriculas from './pages/secretaria/PreMatriculas';
import Matriculas from './pages/secretaria/Matriculas';
import Alunos from './pages/secretaria/Alunos';
import Professores from './pages/secretaria/Professores';
import Cursos from './pages/secretaria/Cursos';
import Disciplinas from './pages/secretaria/Disciplinas';
import Turmas from './pages/secretaria/Turmas';
import TurmaDetalhe from './pages/secretaria/TurmaDetalhe';
import Usuarios from './pages/secretaria/Usuarios';
import Consultas from './pages/secretaria/Consultas';
import Declaracao from './pages/secretaria/Declaracao';
import Mensagens from './pages/secretaria/Mensagens';

import PainelProfessor from './pages/professor/Painel';
import Chamada from './pages/professor/Chamada';
import Aulas from './pages/professor/Aulas';
import Planos from './pages/professor/Planos';
import Notas from './pages/professor/Notas';

import PainelAluno from './pages/aluno/Painel';
import DisciplinasAluno from './pages/aluno/Disciplinas';
import Boletim from './pages/aluno/Boletim';
import Faltas from './pages/aluno/Faltas';

import Materiais from './pages/compartilhado/Materiais';
import FaleSecretaria from './pages/compartilhado/FaleSecretaria';

function Protegida({ perfil, children }) {
  const { usuario, carregando } = useAuth();
  const local = useLocation();
  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/login" replace state={{ de: local.pathname }} />;
  if (usuario.trocarSenha && local.pathname !== '/conta') return <Navigate to="/conta" replace />;
  if (perfil && usuario.perfil !== perfil) return <Navigate to={usuario.paginaInicial} replace />;
  return children;
}

function Inicio() {
  const { usuario, carregando } = useAuth();
  if (carregando) return <Carregando />;
  return <Navigate to={usuario ? usuario.paginaInicial : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/pre-matricula" element={<PreMatricula />} />
      <Route path="/pre-matricula/consulta" element={<ConsultaProtocolo />} />

      <Route element={<Protegida><Layout /></Protegida>}>
        <Route path="/conta" element={<Conta />} />
      </Route>

      <Route path="/secretaria" element={<Protegida perfil="coordenador"><Layout /></Protegida>}>
        <Route index element={<PainelSecretaria />} />
        <Route path="pre-matriculas" element={<PreMatriculas />} />
        <Route path="matriculas" element={<Matriculas />} />
        <Route path="alunos" element={<Alunos />} />
        <Route path="professores" element={<Professores />} />
        <Route path="cursos" element={<Cursos />} />
        <Route path="disciplinas" element={<Disciplinas />} />
        <Route path="turmas" element={<Turmas />} />
        <Route path="turmas/:id" element={<TurmaDetalhe />} />
        <Route path="usuarios" element={<Usuarios />} />
        <Route path="consultas" element={<Consultas />} />
        <Route path="declaracao" element={<Declaracao />} />
        <Route path="notas" element={<Notas />} />
        <Route path="planos" element={<Planos />} />
        <Route path="aulas" element={<Aulas somenteHistorico />} />
        <Route path="materiais" element={<Materiais />} />
        <Route path="mensagens" element={<Mensagens />} />
      </Route>

      <Route path="/professor" element={<Protegida perfil="professor"><Layout /></Protegida>}>
        <Route index element={<PainelProfessor />} />
        <Route path="chamada" element={<Chamada />} />
        <Route path="aulas" element={<Aulas />} />
        <Route path="planos" element={<Planos />} />
        <Route path="notas" element={<Notas />} />
        <Route path="materiais" element={<Materiais />} />
        <Route path="secretaria" element={<FaleSecretaria />} />
      </Route>

      <Route path="/aluno" element={<Protegida perfil="aluno"><Layout /></Protegida>}>
        <Route index element={<PainelAluno />} />
        <Route path="disciplinas" element={<DisciplinasAluno />} />
        <Route path="notas" element={<Boletim />} />
        <Route path="faltas" element={<Faltas />} />
        <Route path="materiais" element={<Materiais />} />
        <Route path="secretaria" element={<FaleSecretaria />} />
      </Route>

      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
