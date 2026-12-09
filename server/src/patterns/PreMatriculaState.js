// Padrão State: cada situação da pré-matrícula sabe quais ações são permitidas.
// Fluxo do caso de uso "Matricular Aluno (Confirmação da Pré-matrícula)":
//
//   pendente ──aprovar──> aprovada
//      │  ├──recusar──> recusada
//      │  ├──solicitarComplemento──> complemento ──reenviarDocumentos──> pendente
//      │  └──listaEspera──> lista_espera ──aprovar / recusar
//
import AppError from '../utils/AppError.js';

class EstadoPreMatricula {
  constructor(nome, rotulo) {
    this.nome = nome;
    this.rotulo = rotulo;
  }
  #negar(acao) {
    throw AppError.conflito(`Não é possível ${acao} uma pré-matrícula com status "${this.rotulo}".`);
  }
  aprovar() { this.#negar('aprovar'); }
  recusar() { this.#negar('recusar'); }
  solicitarComplemento() { this.#negar('pedir complemento de'); }
  colocarEmEspera() { this.#negar('colocar em lista de espera'); }
  reenviarDocumentos() { this.#negar('reenviar documentos de'); }
  /** Ações exibidas como botões na tela da secretaria. */
  get acoes() { return []; }
}

class Pendente extends EstadoPreMatricula {
  constructor() { super('pendente', 'Pendente'); }
  aprovar() { return 'aprovada'; }
  recusar() { return 'recusada'; }
  solicitarComplemento() { return 'complemento'; }
  colocarEmEspera() { return 'lista_espera'; }
  get acoes() { return ['aprovar', 'complemento', 'lista_espera', 'recusar']; }
}

class AguardandoComplemento extends EstadoPreMatricula {
  constructor() { super('complemento', 'Aguardando complemento'); }
  reenviarDocumentos() { return 'pendente'; }
  recusar() { return 'recusada'; }
  get acoes() { return ['recusar']; }
}

class ListaDeEspera extends EstadoPreMatricula {
  constructor() { super('lista_espera', 'Lista de espera'); }
  aprovar() { return 'aprovada'; }
  recusar() { return 'recusada'; }
  get acoes() { return ['aprovar', 'recusar']; }
}

class Aprovada extends EstadoPreMatricula {
  constructor() { super('aprovada', 'Aprovada'); }
}

class Recusada extends EstadoPreMatricula {
  constructor() { super('recusada', 'Recusada'); }
}

const estados = Object.fromEntries(
  [new Pendente(), new AguardandoComplemento(), new ListaDeEspera(), new Aprovada(), new Recusada()].map((e) => [e.nome, e])
);

export function estadoDe(status) {
  const estado = estados[status];
  if (!estado) throw new Error(`Status de pré-matrícula desconhecido: ${status}`);
  return estado;
}

export const rotulosPreMatricula = Object.fromEntries(Object.values(estados).map((e) => [e.nome, e.rotulo]));
