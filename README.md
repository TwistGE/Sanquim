# ClassLogs · Colégio Sanquim

Sistema acadêmico do Colégio Sanquim (Projeto Integrador), refeito em **Node.js + React + MySQL** seguindo a arquitetura **MVC** e padrões de projeto.

| Perfil | O que faz |
|---|---|
| **Secretaria / coordenação** | Analisa pré-matrículas, matricula, cancela e transfere alunos, cadastra cursos, disciplinas, turmas e professores, cria logins e **redefine senhas**, emite declaração de matrícula, responde mensagens. |
| **Professor** | Faz a chamada, registra as aulas ministradas, cadastra planos de aula, lança notas, publica materiais. |
| **Aluno** | Vê notas (boletim), faltas, disciplinas e materiais, e fala com a secretaria. |
| **Visitante** | Faz a pré-matrícula online com envio de documentos e acompanha pelo protocolo. |

Não há envio de e-mail: quem esquece a senha procura a secretaria, que gera uma **senha provisória** na tela *Usuários e senhas*. No primeiro acesso o sistema obriga a troca.

## Tecnologias

- **server/**: Node 22.9+ (testado no 24), Express 5, mysql2, zod (validação), bcryptjs, JWT em cookie httpOnly, multer (uploads).
- **client/**: React 19, Vite, React Router 7, ícones lucide-react, fonte Nunito.
- **database/**: script do banco (`schema.sql`) e dados de exemplo (`seed.sql`), para MySQL 8 ou MariaDB 10.4+ (o do XAMPP serve).

## Como rodar

Pré-requisitos: **Node.js 22.9 ou mais novo** e **MySQL/MariaDB** ligado (no XAMPP, clique em *Start* no MySQL).

```powershell
cd server
copy .env.example .env      # ajuste usuário/senha do banco se precisar
npm install
npm run db:setup            # cria o banco "sanquim" com dados de exemplo (apaga o anterior!)
npm run dev                 # API em http://localhost:3001
```

Em outro terminal:

```powershell
cd client
npm install
npm run dev                 # site em http://localhost:5173
```

### Usuários de demonstração

Todos usam a senha **`sanquim123`**.

| Perfil | Usuário |
|---|---|
| Secretaria | `secretaria` |
| Professores | `maria.prado`, `ricardo.nogueira`, `fernanda.lopes`, `carlos.ramos`, `juliana.batista` |
| Alunos (RA) | `20260001` a `20260024` (o `20260013` tem muitas faltas; o `20260025` tem matrícula cancelada) |

O calendário de exemplo é o ano letivo de **2026** (4 bimestres, em `server/src/config/calendario.js`).

### Testes

Com o MySQL ligado:

```powershell
cd server
npm test
```

Os testes usam um banco separado (`sanquim_teste`), recriado a cada execução, e cobrem: login e troca de senha obrigatória, permissões por perfil, pré-matrícula (documentos, CPF, protocolo), aprovação e turma lotada, chamada, notas, cancelamento de matrícula, redefinição de senha e os padrões de projeto.

## Produção (deploy)

```powershell
cd client
npm run build               # gera client/dist
cd ../server
npm start                   # com NODE_ENV=production a API também serve o site de client/dist
```

No servidor, defina no `.env`: `NODE_ENV=production`, um `JWT_SECRET` longo e aleatório e os dados do banco.

## Estrutura

```
SanquimSite/
├── database/      schema.sql, seed.sql, gerarSeed.js (gera o seed), seed-files/ (PDFs de exemplo)
├── server/        API (Model + Controller)
│   └── src/
│       ├── config/       env, conexão (Singleton), calendário letivo
│       ├── models/       acesso ao banco (Repository)
│       ├── services/     regras de negócio (matrícula, boletim, senhas...)
│       ├── controllers/  recebem a requisição e devolvem JSON
│       ├── middlewares/  autenticação, permissão, validação, upload, erros (Chain of Responsibility)
│       ├── patterns/     Factory, Strategy, State
│       └── routes/       todas as rotas da API
├── client/        site em React (View)
│   └── src/
│       ├── pages/        telas por perfil: publico, secretaria, professor, aluno, compartilhado
│       ├── components/   layout, menu e componentes de interface
│       ├── context/      sessão (AuthContext) e avisos (ToastContext)
│       ├── hooks/        useApi e useForm
│       └── services/     cliente HTTP da API
└── docs/          ARQUITETURA.md e BANCO_DE_DADOS.md
```

Detalhes da arquitetura e dos padrões em [docs/ARQUITETURA.md](docs/ARQUITETURA.md); mudanças no banco em relação ao documento em [docs/BANCO_DE_DADOS.md](docs/BANCO_DE_DADOS.md).
