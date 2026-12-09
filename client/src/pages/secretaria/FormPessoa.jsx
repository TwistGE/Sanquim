// Campos de cadastro de pessoa (aluno ou professor), usados em várias telas da secretaria.
import { Campo, Selecao } from '../../components/ui';
import { mascara, hojeISO } from '../../utils/formato';

export const pessoaVazia = {
  Nome: '', Cpf: '', Rg: '', Endereco: '', Bairro: '', Cidade: 'Mogi Mirim', Cep: '', Email: '', Telefone: '',
};
export const alunoVazio = { ...pessoaVazia, DataNascimento: '', NomeResponsavel: '', TelefoneResponsavel: '' };

/** Preenche o formulário com os dados do banco, já mascarados. */
export const paraFormulario = (registro, modelo) =>
  Object.fromEntries(
    Object.keys(modelo).map((k) => {
      const v = registro?.[k] ?? '';
      if (k === 'Cpf') return [k, mascara.cpf(String(v))];
      if (k.startsWith('Telefone')) return [k, mascara.telefone(String(v))];
      if (k === 'Cep') return [k, mascara.cep(String(v))];
      return [k, v];
    })
  );

export default function FormPessoa({ campo, aluno, comStatus }) {
  return (
    <div className="form-grid">
      <Campo className="col-8" rotulo="Nome completo" obrigatorio {...campo('Nome')} />
      {aluno ? (
        <Campo className="col-4" rotulo="Data de nascimento" obrigatorio type="date" max={hojeISO()} {...campo('DataNascimento')} />
      ) : comStatus ? (
        <Selecao className="col-4" rotulo="Situação" vazio={false} {...campo('Status')} opcoes={[{ valor: 'ativo', rotulo: 'Ativo' }, { valor: 'inativo', rotulo: 'Inativo' }]} />
      ) : <div className="col-4" />}
      <Campo className="col-4" rotulo="CPF" obrigatorio inputMode="numeric" {...campo('Cpf', mascara.cpf)} />
      <Campo className="col-4" rotulo="RG" {...campo('Rg')} />
      <Campo className="col-4" rotulo="Telefone" inputMode="tel" {...campo('Telefone', mascara.telefone)} />
      <Campo className="col-6" rotulo="E-mail" type="email" {...campo('Email')} />
      <Campo className="col-6" rotulo="Endereço" {...campo('Endereco')} />
      <Campo className="col-4" rotulo="Bairro" {...campo('Bairro')} />
      <Campo className="col-4" rotulo="Cidade" {...campo('Cidade')} />
      <Campo className="col-4" rotulo="CEP" inputMode="numeric" {...campo('Cep', mascara.cep)} />
      {aluno && (
        <>
          <Campo className="col-8" rotulo="Nome do responsável" {...campo('NomeResponsavel')} />
          <Campo className="col-4" rotulo="Telefone do responsável" inputMode="tel" {...campo('TelefoneResponsavel', mascara.telefone)} />
        </>
      )}
    </div>
  );
}
