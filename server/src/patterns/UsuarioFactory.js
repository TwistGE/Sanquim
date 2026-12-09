// Padrão Factory Method + herança do diagrama de classes:
// Usuario (abstrata) -> UsuarioAluno, UsuarioProfessor, UsuarioCoordenador.
// A fábrica decide qual classe criar a partir do perfil gravado no banco.

export class Usuario {
  constructor(linha) {
    if (new.target === Usuario) throw new Error('Usuario é abstrata: use UsuarioFactory.criar()');
    this.id = linha.UsuarioID;
    this.login = linha.Login;
    this.nome = linha.Nome;
    this.email = linha.Email ?? null;
    this.trocarSenha = Boolean(linha.TrocarSenha);
  }

  get perfil() {
    throw new Error('Subclasse deve definir o perfil');
  }

  /** Página aberta depois do login. */
  get paginaInicial() {
    return `/${this.perfil}`;
  }

  ehCoordenador() {
    return false;
  }

  toJSON() {
    return {
      id: this.id,
      login: this.login,
      nome: this.nome,
      email: this.email,
      perfil: this.perfil,
      pessoaId: this.pessoaId,
      paginaInicial: this.paginaInicial,
      trocarSenha: this.trocarSenha,
    };
  }
}

export class UsuarioAluno extends Usuario {
  constructor(linha) {
    super(linha);
    this.pessoaId = linha.AlunoID;
  }
  get perfil() {
    return 'aluno';
  }
}

export class UsuarioProfessor extends Usuario {
  constructor(linha) {
    super(linha);
    this.pessoaId = linha.ProfessorID;
  }
  get perfil() {
    return 'professor';
  }
}

export class UsuarioCoordenador extends Usuario {
  constructor(linha) {
    super(linha);
    this.pessoaId = linha.CoordenadorID;
  }
  get perfil() {
    return 'coordenador';
  }
  get paginaInicial() {
    return '/secretaria';
  }
  ehCoordenador() {
    return true;
  }
}

const classes = {
  aluno: UsuarioAluno,
  professor: UsuarioProfessor,
  coordenador: UsuarioCoordenador,
};

export const UsuarioFactory = {
  perfis: Object.keys(classes),

  criar(linha) {
    const Classe = classes[linha.Perfil];
    if (!Classe) throw new Error(`Perfil desconhecido: ${linha.Perfil}`);
    return new Classe(linha);
  },

  /** Coluna de Usuarios que liga o login à pessoa, conforme o perfil. */
  colunaPessoa(perfil) {
    return { aluno: 'AlunoID', professor: 'ProfessorID', coordenador: 'CoordenadorID' }[perfil];
  },
};
