// Seleção de turma + disciplina usada no diário (chamada, notas, aulas, planos, materiais).
// Professor vê só as suas; a secretaria vê todas.
import { useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { Selecao } from './ui';

export const chaveTD = (a) => `${a.TurmaID}-${a.DisciplinaID}`;

export function useMinhasTurmas() {
  return useApi('/minhas-turmas');
}

/**
 * valor: "turmaId-disciplinaId". Seleciona a primeira opção automaticamente se `autoSelecionar`.
 */
export default function SeletorTurma({ atribuicoes = [], valor, onChange, rotulo = 'Turma e disciplina', vazio = 'Escolha a turma...', autoSelecionar = true, erro, mostrarProfessor }) {
  useEffect(() => {
    if (autoSelecionar && !valor && atribuicoes.length) onChange(chaveTD(atribuicoes[0]), atribuicoes[0]);
  }, [autoSelecionar, valor, atribuicoes, onChange]);

  const opcoes = atribuicoes.map((a) => ({
    valor: chaveTD(a),
    rotulo: `${a.Turma} — ${a.Disciplina}${mostrarProfessor ? ` (${a.Professor})` : ''}`,
  }));
  return (
    <Selecao
      rotulo={rotulo}
      opcoes={opcoes}
      vazio={vazio}
      value={valor ?? ''}
      erro={erro}
      onChange={(e) => onChange(e.target.value, atribuicoes.find((a) => chaveTD(a) === e.target.value))}
    />
  );
}

export const separarTD = (valor) => {
  if (!valor) return { turmaId: null, disciplinaId: null };
  const [t, d] = valor.split('-').map(Number);
  return { turmaId: t, disciplinaId: d };
};
