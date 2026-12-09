// Padrão Repository: a classe base concentra o SQL comum (CRUD).
// Cada Model filho informa a tabela, a chave primária e as colunas que podem ser gravadas.
// Todos os métodos aceitam um executor opcional para participar de uma transação.
import { db } from '../config/database.js';

export default class BaseModel {
  constructor(tabela, chave, colunas) {
    this.tabela = tabela;
    this.chave = chave;
    this.colunas = colunas;
  }

  /** Mantém só as colunas permitidas (evita gravar campos que vieram a mais na requisição). */
  filtrar(dados) {
    return Object.fromEntries(Object.entries(dados).filter(([k, v]) => this.colunas.includes(k) && v !== undefined));
  }

  async listar(ordem = this.chave, ex = db) {
    return ex.query(`SELECT * FROM ${this.tabela} ORDER BY ${ordem}`);
  }

  async buscarPorId(id, ex = db) {
    const [linha] = await ex.query(`SELECT * FROM ${this.tabela} WHERE ${this.chave} = ?`, [id]);
    return linha ?? null;
  }

  async criar(dados, ex = db) {
    const r = await ex.query(`INSERT INTO ${this.tabela} SET ?`, [this.filtrar(dados)]);
    return r.insertId;
  }

  async atualizar(id, dados, ex = db) {
    const campos = this.filtrar(dados);
    if (!Object.keys(campos).length) return 0;
    const r = await ex.query(`UPDATE ${this.tabela} SET ? WHERE ${this.chave} = ?`, [campos, id]);
    return r.affectedRows;
  }

  async remover(id, ex = db) {
    const r = await ex.query(`DELETE FROM ${this.tabela} WHERE ${this.chave} = ?`, [id]);
    return r.affectedRows;
  }
}
