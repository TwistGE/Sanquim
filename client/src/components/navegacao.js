import {
  LayoutDashboard, ClipboardList, UserPlus, Users, GraduationCap, BookOpen, Layers, School, KeyRound, Search, FileBadge,
  NotebookPen, CalendarCheck, History, FolderOpen, MessageSquare, ClipboardCheck, BookMarked, CalendarX,
} from 'lucide-react';

export const rotuloPerfil = { coordenador: 'Secretaria', professor: 'Professor', aluno: 'Aluno' };

export const menus = {
  coordenador: [
    { itens: [{ para: '/secretaria', rotulo: 'Painel', icone: LayoutDashboard, fim: true }] },
    {
      grupo: 'Matrículas',
      itens: [
        { para: '/secretaria/pre-matriculas', rotulo: 'Pré-matrículas', icone: ClipboardList },
        { para: '/secretaria/matriculas', rotulo: 'Matrículas', icone: UserPlus },
        { para: '/secretaria/declaracao', rotulo: 'Declaração', icone: FileBadge },
      ],
    },
    {
      grupo: 'Cadastros',
      itens: [
        { para: '/secretaria/alunos', rotulo: 'Alunos', icone: GraduationCap },
        { para: '/secretaria/professores', rotulo: 'Professores', icone: Users },
        { para: '/secretaria/cursos', rotulo: 'Cursos', icone: School },
        { para: '/secretaria/disciplinas', rotulo: 'Disciplinas', icone: BookOpen },
        { para: '/secretaria/turmas', rotulo: 'Turmas', icone: Layers },
        { para: '/secretaria/usuarios', rotulo: 'Usuários e senhas', icone: KeyRound },
        { para: '/secretaria/consultas', rotulo: 'Consultas', icone: Search },
      ],
    },
    {
      grupo: 'Acadêmico',
      itens: [
        { para: '/secretaria/notas', rotulo: 'Notas e médias', icone: ClipboardCheck },
        { para: '/secretaria/planos', rotulo: 'Planos de aula', icone: NotebookPen },
        { para: '/secretaria/aulas', rotulo: 'Histórico de aulas', icone: History },
        { para: '/secretaria/materiais', rotulo: 'Materiais', icone: FolderOpen },
        { para: '/secretaria/mensagens', rotulo: 'Mensagens', icone: MessageSquare },
      ],
    },
  ],
  professor: [
    { itens: [{ para: '/professor', rotulo: 'Painel', icone: LayoutDashboard, fim: true }] },
    {
      grupo: 'Diário de classe',
      itens: [
        { para: '/professor/chamada', rotulo: 'Chamada', icone: CalendarCheck },
        { para: '/professor/aulas', rotulo: 'Aulas ministradas', icone: History },
        { para: '/professor/planos', rotulo: 'Planos de aula', icone: NotebookPen },
        { para: '/professor/notas', rotulo: 'Notas', icone: ClipboardCheck },
      ],
    },
    {
      grupo: 'Turmas',
      itens: [
        { para: '/professor/materiais', rotulo: 'Materiais didáticos', icone: FolderOpen },
        { para: '/professor/secretaria', rotulo: 'Fale com a secretaria', icone: MessageSquare },
      ],
    },
  ],
  aluno: [
    { itens: [{ para: '/aluno', rotulo: 'Início', icone: LayoutDashboard, fim: true }] },
    {
      grupo: 'Meu curso',
      itens: [
        { para: '/aluno/disciplinas', rotulo: 'Disciplinas', icone: BookMarked },
        { para: '/aluno/notas', rotulo: 'Notas', icone: ClipboardCheck },
        { para: '/aluno/faltas', rotulo: 'Faltas', icone: CalendarX },
        { para: '/aluno/materiais', rotulo: 'Materiais', icone: FolderOpen },
        { para: '/aluno/secretaria', rotulo: 'Fale com a secretaria', icone: MessageSquare },
      ],
    },
  ],
};
