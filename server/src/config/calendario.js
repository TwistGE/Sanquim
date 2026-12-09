// Calendário acadêmico: datas dos bimestres do ano letivo.
// Usado para validar datas de chamada, planos e notas (RF: "respeitar o calendário acadêmico").
export const calendario = {
  anoLetivo: 2026,
  bimestres: [
    { numero: 1, inicio: '2026-02-02', fim: '2026-04-17' },
    { numero: 2, inicio: '2026-04-27', fim: '2026-07-03' },
    { numero: 3, inicio: '2026-07-27', fim: '2026-09-30' },
    { numero: 4, inicio: '2026-10-05', fim: '2026-12-18' },
  ],
  regras: {
    mediaMinima: 6,
    frequenciaMinima: 75, // em %
  },
};

export const hoje = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** Bimestre da data (AAAA-MM-DD) ou null se cair fora do período letivo (férias, recesso). */
export function bimestreDaData(data) {
  const b = calendario.bimestres.find((x) => data >= x.inicio && data <= x.fim);
  return b ? b.numero : null;
}
