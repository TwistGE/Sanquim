-- =====================================================================
-- ClassLogs - Colégio Sanquim
-- Esquema do banco de dados (MySQL 8 / MariaDB 10.6+)
-- Base: modelo lógico do documento ERS (Figura 14), com os ajustes
-- descritos em docs/BANCO_DE_DADOS.md
-- =====================================================================

DROP DATABASE IF EXISTS sanquim;
CREATE DATABASE sanquim CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sanquim;

-- ---------------------------------------------------------------------
-- Estrutura acadêmica
-- ---------------------------------------------------------------------
CREATE TABLE Periodos (
  PeriodoID   INT AUTO_INCREMENT PRIMARY KEY,
  Nome        VARCHAR(30) NOT NULL UNIQUE           -- Manhã, Tarde, Noite
);

CREATE TABLE Cursos (
  CursoID       INT AUTO_INCREMENT PRIMARY KEY,
  Nome          VARCHAR(100) NOT NULL,
  CargaHoraria  INT NOT NULL DEFAULT 0,
  Status        ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  Descricao     VARCHAR(500),
  PeriodoID     INT NULL,
  CONSTRAINT fk_cursos_periodo FOREIGN KEY (PeriodoID) REFERENCES Periodos(PeriodoID)
);

CREATE TABLE Disciplinas (
  DisciplinaID  INT AUTO_INCREMENT PRIMARY KEY,
  Nome          VARCHAR(100) NOT NULL,
  CursoID       INT NOT NULL,
  CargaHoraria  INT NOT NULL DEFAULT 0,
  Status        ENUM('ativa','inativa') NOT NULL DEFAULT 'ativa',
  CONSTRAINT fk_disciplinas_curso FOREIGN KEY (CursoID) REFERENCES Cursos(CursoID)
);

CREATE TABLE Turmas (
  TurmaID     INT AUTO_INCREMENT PRIMARY KEY,
  Nome        VARCHAR(60) NOT NULL,
  CursoID     INT NOT NULL,
  PeriodoID   INT NOT NULL,
  AnoLetivo   INT NOT NULL,
  Vagas       INT NOT NULL DEFAULT 40,
  Status      ENUM('ativa','encerrada') NOT NULL DEFAULT 'ativa',
  CONSTRAINT fk_turmas_curso   FOREIGN KEY (CursoID)   REFERENCES Cursos(CursoID),
  CONSTRAINT fk_turmas_periodo FOREIGN KEY (PeriodoID) REFERENCES Periodos(PeriodoID),
  CONSTRAINT ck_turmas_vagas CHECK (Vagas > 0)
);

-- ---------------------------------------------------------------------
-- Pessoas
-- ---------------------------------------------------------------------
CREATE TABLE Alunos (
  AlunoID              INT AUTO_INCREMENT PRIMARY KEY,
  RA                   VARCHAR(12) NOT NULL UNIQUE,
  Nome                 VARCHAR(120) NOT NULL,
  DataNascimento       DATE NOT NULL,
  Cpf                  CHAR(11) NOT NULL UNIQUE,
  Rg                   VARCHAR(15),
  Endereco             VARCHAR(150),
  Bairro               VARCHAR(80),
  Cidade               VARCHAR(80),
  Cep                  CHAR(8),
  Email                VARCHAR(120),
  Telefone             VARCHAR(15),
  NomeResponsavel      VARCHAR(120),
  TelefoneResponsavel  VARCHAR(15),
  Status               ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  CriadoEm             DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Professores (
  ProfessorID  INT AUTO_INCREMENT PRIMARY KEY,
  Nome         VARCHAR(120) NOT NULL,
  Cpf          CHAR(11) NOT NULL UNIQUE,
  Rg           VARCHAR(15),
  Endereco     VARCHAR(150),
  Bairro       VARCHAR(80),
  Cidade       VARCHAR(80),
  Cep          CHAR(8),
  Email        VARCHAR(120),
  Telefone     VARCHAR(15),
  Status       ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo'
);

CREATE TABLE Coordenadores (
  CoordenadorID  INT AUTO_INCREMENT PRIMARY KEY,
  Nome           VARCHAR(120) NOT NULL,
  Email          VARCHAR(120)
);

-- Usuário de acesso (classe abstrata Usuario do diagrama de classes).
-- Cada login aponta para exatamente uma pessoa, conforme o perfil.
CREATE TABLE Usuarios (
  UsuarioID      INT AUTO_INCREMENT PRIMARY KEY,
  Login          VARCHAR(60) NOT NULL UNIQUE,
  SenhaHash      VARCHAR(100) NOT NULL,
  Perfil         ENUM('coordenador','professor','aluno') NOT NULL,
  AlunoID        INT NULL UNIQUE,
  ProfessorID    INT NULL UNIQUE,
  CoordenadorID  INT NULL UNIQUE,
  Status         ENUM('ativo','bloqueado') NOT NULL DEFAULT 'ativo',
  TrocarSenha    TINYINT(1) NOT NULL DEFAULT 0,  -- 1 após redefinição pela secretaria
  UltimoAcesso   DATETIME NULL,
  CriadoEm       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_aluno       FOREIGN KEY (AlunoID)       REFERENCES Alunos(AlunoID),
  CONSTRAINT fk_usuarios_professor   FOREIGN KEY (ProfessorID)   REFERENCES Professores(ProfessorID),
  CONSTRAINT fk_usuarios_coordenador FOREIGN KEY (CoordenadorID) REFERENCES Coordenadores(CoordenadorID)
);

-- ---------------------------------------------------------------------
-- Pré-matrícula online e matrícula
-- ---------------------------------------------------------------------
CREATE TABLE PreMatriculas (
  PreMatriculaID       INT AUTO_INCREMENT PRIMARY KEY,
  Protocolo            CHAR(12) NOT NULL UNIQUE,
  Nome                 VARCHAR(120) NOT NULL,
  DataNascimento       DATE NOT NULL,
  Cpf                  CHAR(11) NOT NULL,
  Rg                   VARCHAR(15) NOT NULL,
  Endereco             VARCHAR(150) NOT NULL,
  Bairro               VARCHAR(80),
  Cidade               VARCHAR(80) NOT NULL,
  Cep                  CHAR(8),
  Telefone             VARCHAR(15) NOT NULL,
  Email                VARCHAR(120) NOT NULL,
  NomeResponsavel      VARCHAR(120),
  TelefoneResponsavel  VARCHAR(15),
  EscolaOrigem         VARCHAR(120) NOT NULL,
  SerieDesejada        VARCHAR(60) NOT NULL,
  CursoID              INT NOT NULL,
  PeriodoID            INT NULL,
  Status               ENUM('pendente','complemento','lista_espera','aprovada','recusada') NOT NULL DEFAULT 'pendente',
  Justificativa        VARCHAR(500),
  DataSolicitacao      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  DataAnalise          DATETIME NULL,
  AnalisadoPor         INT NULL,
  AlunoID              INT NULL,
  CONSTRAINT fk_pre_curso    FOREIGN KEY (CursoID)      REFERENCES Cursos(CursoID),
  CONSTRAINT fk_pre_periodo  FOREIGN KEY (PeriodoID)    REFERENCES Periodos(PeriodoID),
  CONSTRAINT fk_pre_analise  FOREIGN KEY (AnalisadoPor) REFERENCES Usuarios(UsuarioID),
  CONSTRAINT fk_pre_aluno    FOREIGN KEY (AlunoID)      REFERENCES Alunos(AlunoID),
  INDEX ix_pre_status (Status),
  INDEX ix_pre_cpf (Cpf)
);

CREATE TABLE Documentos (
  DocumentoID     INT AUTO_INCREMENT PRIMARY KEY,
  PreMatriculaID  INT NOT NULL,
  TipoDocumento   VARCHAR(60) NOT NULL,
  NomeArquivo     VARCHAR(200) NOT NULL,
  CaminhoArquivo  VARCHAR(255) NOT NULL,
  Tamanho         INT NOT NULL,
  EnviadoEm       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_doc_pre FOREIGN KEY (PreMatriculaID) REFERENCES PreMatriculas(PreMatriculaID) ON DELETE CASCADE
);

CREATE TABLE Matriculas (
  MatriculaID         INT AUTO_INCREMENT PRIMARY KEY,
  NumeroMatricula     VARCHAR(20) NOT NULL UNIQUE,
  AlunoID             INT NOT NULL,
  CursoID             INT NOT NULL,
  TurmaID             INT NOT NULL,
  DataMatricula       DATE NOT NULL,
  Status              ENUM('ativa','cancelada','concluida') NOT NULL DEFAULT 'ativa',
  DataCancelamento    DATETIME NULL,
  MotivoCancelamento  VARCHAR(300),
  PreMatriculaID      INT NULL,
  CONSTRAINT fk_mat_aluno FOREIGN KEY (AlunoID) REFERENCES Alunos(AlunoID),
  CONSTRAINT fk_mat_curso FOREIGN KEY (CursoID) REFERENCES Cursos(CursoID),
  CONSTRAINT fk_mat_turma FOREIGN KEY (TurmaID) REFERENCES Turmas(TurmaID),
  CONSTRAINT fk_mat_pre   FOREIGN KEY (PreMatriculaID) REFERENCES PreMatriculas(PreMatriculaID),
  INDEX ix_mat_turma_status (TurmaID, Status)
);

-- ---------------------------------------------------------------------
-- Docência
-- ---------------------------------------------------------------------
-- Professor responsável por uma disciplina em uma turma, num intervalo de datas.
CREATE TABLE ProfessorResponsavel (
  ID              INT AUTO_INCREMENT PRIMARY KEY,
  ProfessorID     INT NOT NULL,
  DisciplinaID    INT NOT NULL,
  TurmaID         INT NOT NULL,
  PeriodoInicial  DATE NOT NULL,
  PeriodoFinal    DATE NULL,
  CONSTRAINT fk_pr_prof  FOREIGN KEY (ProfessorID)  REFERENCES Professores(ProfessorID),
  CONSTRAINT fk_pr_disc  FOREIGN KEY (DisciplinaID) REFERENCES Disciplinas(DisciplinaID),
  CONSTRAINT fk_pr_turma FOREIGN KEY (TurmaID)      REFERENCES Turmas(TurmaID),
  UNIQUE KEY uq_pr (TurmaID, DisciplinaID, PeriodoInicial)
);

CREATE TABLE PlanoDeAula (
  PlanoID       INT AUTO_INCREMENT PRIMARY KEY,
  DisciplinaID  INT NOT NULL,
  TurmaID       INT NOT NULL,
  ProfessorID   INT NOT NULL,
  Data          DATE NOT NULL,
  Bimestre      TINYINT NOT NULL,
  AssuntoAula   VARCHAR(150) NOT NULL,
  Objetivos     TEXT NOT NULL,
  Conteudo      TEXT NOT NULL,
  Metodologia   TEXT,
  Recursos      TEXT,
  Avaliacao     TEXT,
  CriadoEm      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_plano_disc  FOREIGN KEY (DisciplinaID) REFERENCES Disciplinas(DisciplinaID),
  CONSTRAINT fk_plano_turma FOREIGN KEY (TurmaID)      REFERENCES Turmas(TurmaID),
  CONSTRAINT fk_plano_prof  FOREIGN KEY (ProfessorID)  REFERENCES Professores(ProfessorID),
  CONSTRAINT ck_plano_bim CHECK (Bimestre BETWEEN 1 AND 4),
  INDEX ix_plano_turma_data (TurmaID, DisciplinaID, Data)
);

-- Aula de uma disciplina numa turma, num dia. A chamada e o registro da
-- aula ministrada usam a mesma linha.
CREATE TABLE Aulas (
  AulaID              INT AUTO_INCREMENT PRIMARY KEY,
  TurmaID             INT NOT NULL,
  DisciplinaID        INT NOT NULL,
  ProfessorID         INT NOT NULL,
  PlanoID             INT NULL,
  DataAula            DATE NOT NULL,
  QtdAulas            TINYINT NOT NULL DEFAULT 1,
  Tema                VARCHAR(150),
  ConteudoMinistrado  TEXT,
  Observacoes         TEXT,
  Ocorrencias         TEXT,
  AulaDada            TINYINT(1) NOT NULL DEFAULT 0,  -- 1 quando o conteúdo ministrado foi registrado
  ChamadaFeita        TINYINT(1) NOT NULL DEFAULT 0,
  DataRegistro        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_aula_turma FOREIGN KEY (TurmaID)      REFERENCES Turmas(TurmaID),
  CONSTRAINT fk_aula_disc  FOREIGN KEY (DisciplinaID) REFERENCES Disciplinas(DisciplinaID),
  CONSTRAINT fk_aula_prof  FOREIGN KEY (ProfessorID)  REFERENCES Professores(ProfessorID),
  CONSTRAINT fk_aula_plano FOREIGN KEY (PlanoID)      REFERENCES PlanoDeAula(PlanoID) ON DELETE SET NULL,
  CONSTRAINT ck_aula_qtd CHECK (QtdAulas BETWEEN 1 AND 10),
  UNIQUE KEY uq_aula (TurmaID, DisciplinaID, DataAula)
);

-- Faltas do aluno em uma aula (0 até QtdAulas).
CREATE TABLE Frequencia (
  FrequenciaID  INT AUTO_INCREMENT PRIMARY KEY,
  AulaID        INT NOT NULL,
  AlunoID       INT NOT NULL,
  Faltas        TINYINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_freq_aula  FOREIGN KEY (AulaID)  REFERENCES Aulas(AulaID) ON DELETE CASCADE,
  CONSTRAINT fk_freq_aluno FOREIGN KEY (AlunoID) REFERENCES Alunos(AlunoID),
  CONSTRAINT ck_freq_faltas CHECK (Faltas >= 0),
  UNIQUE KEY uq_freq (AulaID, AlunoID)
);

-- Notas: uma linha por aluno em cada avaliação.
CREATE TABLE Atividades (
  AtividadeID   INT AUTO_INCREMENT PRIMARY KEY,
  DisciplinaID  INT NOT NULL,
  TurmaID       INT NOT NULL,
  ProfessorID   INT NOT NULL,
  AlunoID       INT NOT NULL,
  Bimestre      TINYINT NOT NULL,
  Tipo          ENUM('prova','trabalho','atividade','recuperacao') NOT NULL,
  Descricao     VARCHAR(120) NOT NULL,
  Nota          DECIMAL(4,2) NOT NULL,
  Data          DATE NOT NULL,
  CONSTRAINT fk_ativ_disc  FOREIGN KEY (DisciplinaID) REFERENCES Disciplinas(DisciplinaID),
  CONSTRAINT fk_ativ_turma FOREIGN KEY (TurmaID)      REFERENCES Turmas(TurmaID),
  CONSTRAINT fk_ativ_prof  FOREIGN KEY (ProfessorID)  REFERENCES Professores(ProfessorID),
  CONSTRAINT fk_ativ_aluno FOREIGN KEY (AlunoID)      REFERENCES Alunos(AlunoID),
  CONSTRAINT ck_ativ_nota CHECK (Nota BETWEEN 0 AND 10),
  CONSTRAINT ck_ativ_bim  CHECK (Bimestre BETWEEN 1 AND 4),
  UNIQUE KEY uq_ativ (TurmaID, DisciplinaID, AlunoID, Bimestre, Descricao)
);

-- ---------------------------------------------------------------------
-- Materiais didáticos e mensagens com a secretaria
-- ---------------------------------------------------------------------
CREATE TABLE Materiais (
  MaterialID      INT AUTO_INCREMENT PRIMARY KEY,
  TurmaID         INT NOT NULL,
  DisciplinaID    INT NOT NULL,
  Titulo          VARCHAR(150) NOT NULL,
  Descricao       VARCHAR(500),
  NomeArquivo     VARCHAR(200) NOT NULL,
  CaminhoArquivo  VARCHAR(255) NOT NULL,
  Tamanho         INT NOT NULL,
  EnviadoPor      INT NOT NULL,
  CriadoEm        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mat_did_turma FOREIGN KEY (TurmaID)      REFERENCES Turmas(TurmaID),
  CONSTRAINT fk_mat_did_disc  FOREIGN KEY (DisciplinaID) REFERENCES Disciplinas(DisciplinaID),
  CONSTRAINT fk_mat_did_user  FOREIGN KEY (EnviadoPor)   REFERENCES Usuarios(UsuarioID)
);

CREATE TABLE Mensagens (
  MensagemID      INT AUTO_INCREMENT PRIMARY KEY,
  RemetenteID     INT NOT NULL,
  Topico          VARCHAR(60) NOT NULL,
  Assunto         VARCHAR(150) NOT NULL,
  Conteudo        TEXT NOT NULL,
  NomeArquivo     VARCHAR(200),
  CaminhoArquivo  VARCHAR(255),
  Status          ENUM('aberta','respondida') NOT NULL DEFAULT 'aberta',
  Resposta        TEXT,
  RespondidoPor   INT NULL,
  CriadoEm        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  RespondidoEm    DATETIME NULL,
  CONSTRAINT fk_msg_rem  FOREIGN KEY (RemetenteID)   REFERENCES Usuarios(UsuarioID),
  CONSTRAINT fk_msg_resp FOREIGN KEY (RespondidoPor) REFERENCES Usuarios(UsuarioID)
);
