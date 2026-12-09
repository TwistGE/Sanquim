# Arquitetura e padrões de projeto

## MVC

O sistema separa as três camadas do MVC:

| Camada | Onde | Responsabilidade |
|---|---|---|
| **Model** | `server/src/models/` | Única camada que escreve SQL. Cada tabela tem um modelo (`AlunoModelo`, `TurmaModelo`, `FrequenciaModelo`...). |
| **View** | `client/` (React) | Telas. Não conhece o banco: só conversa com a API em JSON. |
| **Controller** | `server/src/controllers/` | Recebe a requisição já validada, chama o modelo ou o serviço e devolve a resposta. |

Entre o Controller e o Model existe uma camada de **Services** (`server/src/services/`) para regras que envolvem várias tabelas ou transações, por exemplo aprovar uma pré-matrícula (cria aluno, matrícula e login de uma vez) ou calcular o boletim. Assim os controllers ficam curtos e as regras ficam num lugar só.

### Caminho de uma requisição

Exemplo: o professor salva a chamada (`PUT /api/chamadas`).

```
React (Chamada.jsx)
  └─ api.put('/chamadas', {...})
      └─ routes/index.js
          ├─ autenticar              lê o cookie e carrega o usuário
          ├─ exigirSenhaDefinitiva   bloqueia quem ainda está com senha provisória (428)
          ├─ permitir('professor')   confere o perfil (403)
          ├─ validar(schema)         valida o corpo com zod (400 com os campos errados)
          └─ diarioController.salvarChamada
              ├─ AcessoService       o professor dá essa disciplina nessa turma?
              ├─ AulaModelo          cria/atualiza a aula do dia
              └─ FrequenciaModelo    grava as faltas (numa transação)
```

## Padrões de projeto

| Padrão | Arquivo | Uso |
|---|---|---|
| **Singleton** | `config/database.js` | Uma única conexão (pool) com o MySQL para a aplicação inteira: `Database.getInstance()`. |
| **Repository** | `models/BaseModel.js` | Classe base com `listar`, `buscarPorId`, `criar`, `atualizar`, `remover`. Cada modelo herda e adiciona consultas próprias. |
| **Factory Method** | `patterns/UsuarioFactory.js` | Cria `UsuarioAluno`, `UsuarioProfessor` ou `UsuarioCoordenador` a partir do perfil gravado no banco. Cada classe sabe sua página inicial e qual pessoa representa. |
| **Strategy** | `patterns/mediaStrategy.js` | Forma de calcular a média do bimestre: aritmética, ponderada (prova vale 2) ou com recuperação. Escolhida no `.env` (`MEDIA_ESTRATEGIA`) sem mudar o resto do código. |
| **Decorator** | `patterns/mediaStrategy.js` | `MediaComRecuperacao` envolve outra estratégia e só troca a média pela nota de recuperação quando ela é maior. |
| **State** | `patterns/PreMatriculaState.js` | Cada situação da pré-matrícula (pendente, aguardando complemento, lista de espera, aprovada, recusada) é uma classe que diz quais ações são permitidas. Ex.: não dá para aprovar uma pré-matrícula recusada. |
| **Chain of Responsibility** | `middlewares/` | Autenticação → senha definitiva → permissão → validação → controller. Cada elo pode parar a requisição. |

No React também aparecem padrões:

- **Context / Provider**: `AuthContext` (sessão) e `ToastContext` (avisos) ficam disponíveis para todas as telas.
- **Custom Hooks**: `useApi` (carregar dados com estado de carregando e erro) e `useForm` (formulário com erros vindos da API).
- **Componentes de apresentação** reutilizáveis em `components/ui.jsx` (Tabela, Modal, Campo, Botão...).

## Segurança

- Senhas com **bcrypt**. A sessão é um JWT em cookie `httpOnly` (o JavaScript da página não lê).
- Toda rota confere o perfil no servidor; o menu do React só esconde o que o usuário não pode usar.
- O professor só acessa turmas e disciplinas atribuídas a ele.
- Validação de todos os dados com **zod** (CPF com dígito verificador, datas, notas de 0 a 10...).
- Uploads limitados a 5 MB e a tipos de arquivo conhecidos; os arquivos são servidos só para quem pode vê-los.
- Limite de tentativas de login (rate limit) e cabeçalhos de segurança (helmet).
- Cancelar matrícula pede a senha de quem está cancelando.

## Regras acadêmicas

Configuradas em `server/src/config/calendario.js`:

- Ano letivo em 4 bimestres.
- Aprovado com **média final ≥ 6,0** e **frequência ≥ 75%** em cada disciplina.
- A chamada só pode ser feita em datas do calendário letivo e até o dia de hoje; as notas só dentro do bimestre.
