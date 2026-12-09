// Padrão Singleton: a aplicação inteira usa um único pool de conexões com o MySQL.
import mysql from 'mysql2/promise';
import { env } from './env.js';

class Database {
  static #instancia = null;

  static getInstance() {
    if (!Database.#instancia) Database.#instancia = new Database();
    return Database.#instancia;
  }

  constructor() {
    if (Database.#instancia) throw new Error('Use Database.getInstance()');
    this.pool = mysql.createPool({
      ...env.db,
      waitForConnections: true,
      connectionLimit: 10,
      charset: 'utf8mb4',
      dateStrings: true, // DATE -> 'AAAA-MM-DD', evita problemas de fuso horário
      decimalNumbers: true,
    });
    // Modo estrito: valores grandes demais ou inválidos dão erro em vez de serem cortados em silêncio
    // (o MariaDB do XAMPP vem com o modo estrito desligado).
    this.pool.pool.on('connection', (conexao) => {
      conexao.query("SET SESSION sql_mode = 'STRICT_ALL_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'");
    });
  }

  /** Executa uma consulta e devolve as linhas (ou o resultado do INSERT/UPDATE). */
  async query(sql, params = []) {
    const [linhas] = await this.pool.query(sql, params);
    return linhas;
  }

  /**
   * Executa várias operações numa única transação.
   * A função recebe um executor com o mesmo método query() para repassar aos Models.
   */
  async transaction(fn) {
    const conexao = await this.pool.getConnection();
    const executor = {
      query: async (sql, params = []) => (await conexao.query(sql, params))[0],
    };
    try {
      await conexao.beginTransaction();
      const resultado = await fn(executor);
      await conexao.commit();
      return resultado;
    } catch (erro) {
      await conexao.rollback();
      throw erro;
    } finally {
      conexao.release();
    }
  }

  async close() {
    await this.pool.end();
    Database.#instancia = null;
  }
}

export default Database;
export const db = Database.getInstance();
