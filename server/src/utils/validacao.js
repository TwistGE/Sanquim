// Peças reutilizáveis de validação (zod) usadas pelos Controllers.
import { z } from 'zod';

export const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');

export function cpfEhValido(valor) {
  const cpf = soDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (n) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(cpf[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(cpf[9]) && dv(10) === Number(cpf[10]);
}

export const texto = (max, msg = 'Campo obrigatório') => z.string({ error: msg }).trim().min(1, msg).max(max, `Máximo de ${max} caracteres`);
export const textoOpcional = (max) =>
  z.string().trim().max(max, `Máximo de ${max} caracteres`).optional().nullable().transform((v) => (v ? v : null));
export const id = z.coerce.number({ error: 'Informe um valor válido' }).int().positive('Selecione uma opção');
export const idOpcional = z.preprocess((v) => (v === '' || v === null || v === undefined ? null : v), z.coerce.number().int().positive().nullable());
export const data = z.string({ error: 'Informe a data' }).regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida');
export const dataOpcional = z.preprocess((v) => (v ? v : null), data.nullable());
export const cpf = z
  .string({ error: 'Informe o CPF' })
  .transform(soDigitos)
  .refine(cpfEhValido, 'CPF inválido');
export const telefone = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? soDigitos(v) : null))
  .refine((v) => v === null || (v.length >= 10 && v.length <= 11), 'Telefone deve ter DDD + número');
export const telefoneObrigatorio = z
  .string({ error: 'Informe o telefone' })
  .transform(soDigitos)
  .refine((v) => v.length >= 10 && v.length <= 11, 'Telefone deve ter DDD + número');
export const cep = z
  .string()
  .optional()
  .nullable()
  .transform((v) => (v ? soDigitos(v) : null))
  .refine((v) => v === null || v.length === 8, 'CEP deve ter 8 dígitos');
export const email = z.string().trim().email('E-mail inválido').max(120);
export const emailOpcional = z.preprocess((v) => (v ? v : null), email.nullable());
export const senha = z.string({ error: 'Informe a senha' }).min(6, 'A senha precisa de pelo menos 6 caracteres').max(72);
export const bimestre = z.coerce.number().int().min(1, 'Bimestre inválido').max(4, 'Bimestre inválido');
