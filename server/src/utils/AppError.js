// Erro de negócio com código HTTP. O middleware de erros transforma em resposta JSON.
export default class AppError extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }

  static naoEncontrado(oQue = 'Registro') {
    return new AppError(404, `${oQue} não encontrado.`);
  }

  static proibido(mensagem = 'Você não tem permissão para esta ação.') {
    return new AppError(403, mensagem);
  }

  static conflito(mensagem) {
    return new AppError(409, mensagem);
  }
}
