// Padrão Strategy: diferentes formas de calcular a média do bimestre.
// A escola escolhe a estratégia em MEDIA_ESTRATEGIA (.env) sem mudar o restante do código.

const arred = (n) => Math.round(n * 10) / 10;

class MediaAritmetica {
  nome = 'Média aritmética das avaliações';
  calcular(atividades) {
    const notas = atividades.filter((a) => a.Tipo !== 'recuperacao');
    if (!notas.length) return null;
    return arred(notas.reduce((s, a) => s + Number(a.Nota), 0) / notas.length);
  }
}

class MediaPonderada {
  nome = 'Média ponderada (prova peso 2, demais peso 1)';
  pesos = { prova: 2, trabalho: 1, atividade: 1 };
  calcular(atividades) {
    const notas = atividades.filter((a) => a.Tipo !== 'recuperacao');
    if (!notas.length) return null;
    let soma = 0;
    let pesos = 0;
    for (const a of notas) {
      const p = this.pesos[a.Tipo] ?? 1;
      soma += Number(a.Nota) * p;
      pesos += p;
    }
    return arred(soma / pesos);
  }
}

// Decorador da estratégia: a nota de recuperação substitui a média se for maior.
class MediaComRecuperacao {
  constructor(base = new MediaAritmetica()) {
    this.base = base;
    this.nome = `${base.nome}; recuperação substitui se for maior`;
  }
  calcular(atividades) {
    const media = this.base.calcular(atividades);
    const recs = atividades.filter((a) => a.Tipo === 'recuperacao').map((a) => Number(a.Nota));
    if (!recs.length) return media;
    const rec = Math.max(...recs);
    return media === null ? arred(rec) : arred(Math.max(media, rec));
  }
}

const estrategias = {
  aritmetica: () => new MediaAritmetica(),
  ponderada: () => new MediaPonderada(),
  recuperacao: () => new MediaComRecuperacao(),
};

export function criarEstrategiaMedia(nome) {
  return (estrategias[nome] ?? estrategias.recuperacao)();
}

export { MediaAritmetica, MediaPonderada, MediaComRecuperacao };
