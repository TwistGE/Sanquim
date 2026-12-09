// Formatação para exibição (datas, CPF, telefone etc.).
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

const partes = (iso) => {
  if (!iso) return null;
  const [d, h] = String(iso).split(/[ T]/);
  const [a, m, dia] = d.split('-').map(Number);
  return { a, m, dia, h: h?.slice(0, 5) };
};

export const data = (iso) => {
  const p = partes(iso);
  return p ? `${String(p.dia).padStart(2, '0')}/${String(p.m).padStart(2, '0')}/${p.a}` : '—';
};
export const dataHora = (iso) => {
  const p = partes(iso);
  return p ? `${data(iso)}${p.h ? ` às ${p.h}` : ''}` : '—';
};
export const diaMes = (iso) => {
  const p = partes(iso);
  return p ? { dia: String(p.dia).padStart(2, '0'), mes: MESES[p.m - 1] } : null;
};
export const diaSemana = (iso) => {
  const p = partes(iso);
  return p ? DIAS[new Date(p.a, p.m - 1, p.dia).getDay()] : '';
};
export const dataExtenso = (iso) => {
  const p = partes(iso);
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  return p ? `${p.dia} de ${meses[p.m - 1]} de ${p.a}` : '';
};
/** Hoje no fuso local, no formato AAAA-MM-DD. */
export const hojeISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const cpf = (v) => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : v || '—';
};
export const telefone = (v) => {
  const d = String(v ?? '').replace(/\D/g, '');
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return v || '—';
};
export const cep = (v) => {
  const d = String(v ?? '').replace(/\D/g, '');
  return d.length === 8 ? d.replace(/(\d{5})(\d{3})/, '$1-$2') : v || '—';
};
export const nota = (n) => (n === null || n === undefined ? '—' : Number(n).toFixed(1).replace('.', ','));
export const pct = (n) => (n === null || n === undefined ? '—' : `${String(n).replace('.', ',')}%`);
export const tamanho = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
};
export const iniciais = (nome = '') =>
  nome.split(' ').filter(Boolean).map((p) => p[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();

/** Máscaras aplicadas enquanto o usuário digita. */
export const mascara = {
  cpf: (v) => v.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2'),
  telefone: (v) => {
    const d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  },
  cep: (v) => v.replace(/\D/g, '').slice(0, 8).replace(/(\d{5})(\d)/, '$1-$2'),
};
