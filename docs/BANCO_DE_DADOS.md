# Banco de dados

Script: `database/schema.sql`. Dados de exemplo: `database/seed.sql` (gerado por `node database/gerarSeed.js`).
Para criar tudo: `npm run db:setup` na pasta `server`.

## Tabelas

| Grupo | Tabelas |
|---|---|
| Estrutura acadêmica | `Periodos`, `Cursos`, `Disciplinas`, `Turmas` |
| Pessoas e acesso | `Alunos`, `Professores`, `Coordenadores`, `Usuarios` |
| Matrícula | `PreMatriculas`, `Documentos`, `Matriculas` |
| Docência | `ProfessorResponsavel`, `PlanoDeAula`, `Aulas`, `Frequencia`, `Atividades` |
| Comunicação | `Materiais`, `Mensagens` |

## Mudanças em relação ao modelo lógico do documento (Figura 14)

O modelo do documento foi mantido como base. Os ajustes abaixo foram necessários para atender aos casos de uso e ao diagrama de classes, e **o documento deve ser atualizado com eles**.

| Mudança | Motivo |
|---|---|
| Nova tabela `Usuarios` (login, senha com hash, perfil, situação, senha provisória) | A classe `Usuario` existe no diagrama de classes, mas não no modelo lógico. Cada login aponta para um aluno, professor ou coordenador. |
| Nova tabela `Coordenadores` | O ator Coordenador/Secretaria precisa de cadastro próprio. |
| Novas tabelas `PreMatriculas` e `Documentos` | Caso de uso "Pré-matrícula online": dados do candidato, protocolo, situação e arquivos enviados (RG, comprovante, histórico, certidão). |
| Novas tabelas `Materiais` e `Mensagens` | Telas de materiais didáticos e "Fale com a secretaria" do site. |
| `Turmas` com `AnoLetivo`, `Vagas` e `Status` | Controle de vagas na matrícula (turma lotada é bloqueada). |
| `Disciplinas` com `CargaHoraria` | Cálculo do limite de faltas. |
| `Alunos` com `RA` e dados do responsável | O RA é o login do aluno; menores de 18 anos precisam de responsável. |
| `Matriculas` com número, situação e dados do cancelamento | O cancelamento não apaga dados: guarda motivo, data e quem cancelou. |
| `ProfessorResponsavel` com `TurmaID` | O professor é responsável por uma disciplina **numa turma**, não no curso inteiro. |
| `PlanoDeAula` com bimestre, objetivos, metodologia, recursos e avaliação | Campos pedidos no caso de uso e no diagrama de classes. |
| `Aulas` única por turma + disciplina + dia, com quantidade de aulas, conteúdo ministrado, ocorrências e marcadores de chamada feita/aula registrada | A chamada e o registro da aula ministrada usam a mesma aula. Permite várias aulas seguidas no mesmo dia. |
| `Frequencia` ligada à aula, com número de faltas (0 até a quantidade de aulas) | Um aluno pode faltar em só uma das aulas do dia. |
| `Atividades` com bimestre, tipo (prova, trabalho, atividade, recuperação) e nota de 0 a 10 | Necessário para calcular a média de cada bimestre e o boletim. |

## Regras garantidas pelo banco

- Chaves estrangeiras em todos os relacionamentos (não dá para apagar um curso com turmas, por exemplo).
- Campos únicos: CPF, RA, login, número de matrícula, protocolo.
- Nota entre 0 e 10, bimestre entre 1 e 4, vagas maiores que zero (`CHECK`).
- Uma aula por turma, disciplina e dia; uma frequência por aluno em cada aula.

Regras que ficam na camada de serviço (não no banco): uma matrícula ativa por aluno e o limite de vagas da turma (conferido com `SELECT ... FOR UPDATE` dentro da transação).
- Textos em `utf8mb4` (acentos e qualquer caractere).
