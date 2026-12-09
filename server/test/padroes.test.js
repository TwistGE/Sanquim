// Testes de unidade dos padrões de projeto (não precisam de banco).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MediaAritmetica, MediaPonderada, MediaComRecuperacao, criarEstrategiaMedia } from '../src/patterns/mediaStrategy.js';
import { estadoDe } from '../src/patterns/PreMatriculaState.js';
import { UsuarioFactory, UsuarioAluno, UsuarioCoordenador, Usuario } from '../src/patterns/UsuarioFactory.js';
import { cpfEhValido } from '../src/utils/validacao.js';

const notas = [
  { Tipo: 'prova', Nota: 8 },
  { Tipo: 'trabalho', Nota: 5 },
];

test('Strategy: média aritmética', () => {
  assert.equal(new MediaAritmetica().calcular(notas), 6.5);
  assert.equal(new MediaAritmetica().calcular([]), null);
});

test('Strategy: média ponderada (prova peso 2)', () => {
  assert.equal(new MediaPonderada().calcular(notas), 7);
});

test('Strategy: recuperação substitui só se for maior', () => {
  const e = new MediaComRecuperacao();
  assert.equal(e.calcular([...notas, { Tipo: 'recuperacao', Nota: 9 }]), 9);
  assert.equal(e.calcular([...notas, { Tipo: 'recuperacao', Nota: 4 }]), 6.5);
  assert.equal(criarEstrategiaMedia('inexistente').constructor, MediaComRecuperacao);
});

test('State: transições permitidas e negadas', () => {
  assert.equal(estadoDe('pendente').aprovar(), 'aprovada');
  assert.equal(estadoDe('pendente').solicitarComplemento(), 'complemento');
  assert.equal(estadoDe('complemento').reenviarDocumentos(), 'pendente');
  assert.equal(estadoDe('lista_espera').aprovar(), 'aprovada');
  assert.throws(() => estadoDe('aprovada').recusar(), { status: 409 });
  assert.throws(() => estadoDe('recusada').aprovar(), { status: 409 });
  assert.throws(() => estadoDe('complemento').aprovar(), { status: 409 });
});

test('Factory: cria a classe certa para cada perfil', () => {
  const aluno = UsuarioFactory.criar({ UsuarioID: 1, Login: '20260001', Nome: 'Ana', Perfil: 'aluno', AlunoID: 7 });
  assert.ok(aluno instanceof UsuarioAluno);
  assert.equal(aluno.pessoaId, 7);
  assert.equal(aluno.paginaInicial, '/aluno');
  const coord = UsuarioFactory.criar({ UsuarioID: 2, Login: 'sec', Nome: 'Bia', Perfil: 'coordenador', CoordenadorID: 1 });
  assert.ok(coord instanceof UsuarioCoordenador);
  assert.equal(coord.paginaInicial, '/secretaria');
  assert.throws(() => new Usuario({}));
  assert.throws(() => UsuarioFactory.criar({ Perfil: 'visitante' }));
});

test('Validação de CPF', () => {
  assert.equal(cpfEhValido('529.982.247-25'), true);
  assert.equal(cpfEhValido('111.111.111-11'), false);
  assert.equal(cpfEhValido('529.982.247-24'), false);
});
