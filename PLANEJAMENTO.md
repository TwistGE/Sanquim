# Planejamento: remodelação do sistema acadêmico Sanquim

Status: **aguardando aprovação**. Nenhum código foi criado ainda.

Base: documento ERS do grupo e repositório `TwistGE/Sanquim`.

## 1. Situação atual

- PHP usado só para incluir os menus; HTML, CSS e JavaScript em cada tela.
- Sem banco de dados: alunos, turmas e matrículas são fixos no código e somem ao recarregar.
- Login com usuários e senhas escritos no próprio JavaScript.
- Menu e estilos repetidos para cada perfil.

## 2. Tecnologias

| Parte | Escolha |
|---|---|
| Front-end | React + Vite + React Router, CSS Modules |
| Back-end | Node.js + Express (API REST) |
| Banco | MySQL, com `mysql2` e SQL escrito à mão (sem ORM, para o Model ficar visível) |
| Login | Senha com `bcrypt`, sessão com JWT em cookie `httpOnly` |
| Validação e upload | `zod` e `multer` |
| Linguagem | JavaScript |

## 3. Arquitetura MVC

```
View (React)  ->  Routes  ->  Controller  ->  Model  ->  MySQL
```

```
SanquimSite/
  client/                 VIEW
    src/
      pages/              telas por perfil (secretaria, professor, aluno, publico)
      components/         botões, tabelas, formulários, menu
      services/           chamadas à API
      context/            usuário logado
  server/
    src/
      routes/             URLs da API
      controllers/        CONTROL: recebe a requisição, valida, responde
      services/           regras de negócio (média, frequência, matrícula)
      models/             MODEL: acesso às tabelas
      middlewares/        autenticação, perfil, erros
      config/             conexão com o banco
  database/
    schema.sql            criação das tabelas
    seed.sql              dados de exemplo
  docs/                   MVC e padrões usados, para a apresentação
```

### Padrões de projeto

| Padrão | Onde é usado |
|---|---|
| MVC | Estrutura geral |
| Singleton | Uma única conexão (pool) com o banco |
| Repository | Models concentram todo o SQL |
| Factory | Cria o usuário conforme o perfil (aluno, professor, coordenador) |
| Strategy | Cálculo de média e situação do aluno |
| State | Pré-matrícula: pendente, aguardando complemento, lista de espera, aprovada, recusada |
| Chain of Responsibility | Middlewares: autenticação, perfil, validação |

## 4. Telas por perfil

**Público**
- Login e recuperação de senha
- Pré-matrícula online com anexo de documentos e número de protocolo (RF do documento, não existe no site)

**Coordenador / Secretaria**
- Painel com totais (alunos, turmas, pré-matrículas pendentes)
- Análise de pré-matrículas: aprovar, recusar, pedir complemento
- Matrículas, incluindo cancelamento com confirmação de senha
- Cadastros: cursos, disciplinas, turmas, alunos, professores, usuários
- Consultas e declaração de matrícula para impressão/PDF
- Notas, planos de aula, histórico de aulas, materiais

**Professor**
- Painel com turmas e próximas aulas
- Chamada
- Lançamento de notas
- Plano de aula
- Aulas ministradas (sugerindo o conteúdo do plano)
- Materiais didáticos e fale com a secretaria

**Aluno**
- Painel, disciplinas, notas, faltas, materiais e fale com a secretaria

## 5. Banco de dados

Mantém o modelo lógico do documento: Periodo, Cursos, Disciplinas, Turmas, Alunos, Professores, Matriculas, ProfessorResponsavel, PlanoDeAula, Aulas, Atividades, Frequencia.

Ajustes necessários (o documento precisa ser atualizado junto):

| Ajuste | Motivo |
|---|---|
| Nova tabela `Usuarios` | Existe no diagrama de classes, falta no modelo lógico |
| Novas tabelas `PreMatriculas` e `Documentos` | Mesmo caso; necessárias para a pré-matrícula |
| Novas tabelas `Materiais` e `Mensagens` | Telas que já existem no site |
| `PlanoDeAula` com objetivos, metodologia, recursos e avaliação | Pedidos no caso de uso e no diagrama de classes |
| `Frequencia` ligada à aula | Permite mais de uma aula no mesmo dia |
| `Atividades` com bimestre | Necessário para calcular média e boletim |

## 6. Design

- Mantém a identidade: logo, amarelo e verde-azulado do Colégio Sanquim.
- Menu lateral no computador e menu recolhível no celular (RNF05).
- Um único layout para os três perfis; muda só o menu.
- Painéis com cartões, tabelas com busca, avisos na tela no lugar de `alert()`, confirmação antes de ações importantes.
- Contraste legível e navegação por teclado.

## 7. Etapas

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | Estrutura do projeto e banco | `schema.sql` e `seed.sql` rodam e a API conecta |
| 2 | Login, perfis e layout novo | Cada perfil entra e vê só o que pode |
| 3 | Cadastros da secretaria | Dados são salvos e consultados no banco |
| 4 | Pré-matrícula e matrícula | Da inscrição online até a turma, e cancelamento |
| 5 | Professor | Chamada, notas, plano e aula ministrada |
| 6 | Aluno e extras | Boletim, faltas, materiais, mensagens, declaração |
| 7 | Testes, ajustes e documentação | Fluxos conferidos no navegador, em desktop e celular |
| 8 | Deploy | No final; hospedagem a definir |

## 8. Decisões para confirmar

Se não houver mudança, vale o padrão sugerido.

| Pergunta | Padrão sugerido |
|---|---|
| Nome do sistema: o documento usa "ClassLogs", o site usa "Sanquim" | "Colégio Sanquim" na tela, ClassLogs como nome do produto |
| Banco: há XAMPP (MariaDB, compatível com MySQL) nesta máquina | Desenvolver no XAMPP. Se o professor exigir MySQL, instalar o MySQL 8 |
| Regra de aprovação (não está no documento) | 4 bimestres, média mínima 6,0 e frequência mínima 75% |
| Recuperação de senha sem servidor de e-mail | A secretaria redefine a senha |
| Notificações por e-mail da pré-matrícula | Consulta de status pelo protocolo, sem e-mail |

## 9. Observação sobre o documento

Os códigos RF não batem entre as seções: nas fichas, RF01 é "Realizar Matrícula" e RF02 é "Registrar frequência"; nos casos de uso, RF01 é "Pré-matrícula" e RF02 é "Matricular Aluno". Vale padronizar antes da entrega.
