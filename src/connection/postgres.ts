import { Pool, PoolClient } from "pg";
import {
  ConnectionConfig,
  IDatabaseConnection,
  QueryResult,
  QueryResultRow,
} from "./interface";

export class PostgresConnection implements IDatabaseConnection {
  private pool: Pool;
  private client: PoolClient | undefined;
  private logging = false;

  constructor(config: ConnectionConfig) {
    console.log("Creating postgres connection...");
    this.pool = new Pool(config);
  }

  async connect(): Promise<void> {
    await this.pool.query("SELECT 1");
  }

  async query<T extends QueryResultRow>(
    sql: string,
    params?: any[]
  ): Promise<T[]> {
    const result = await this.pool.query<T>(sql, params);
    return result.rows;
  }

  async execute(sql: string, params?: any[]): Promise<QueryResult> {
    const result = await this.pool.query(sql, params);
    return { affectedRows: result.rowCount ?? 0 };
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async beginTransaction(): Promise<void> {
    this.client = await this.pool.connect();

    await this.client.query("BEGIN");
  }

  async commit(): Promise<void> {
    if (this.client) {
      await this.client.query("COMMIT");
      this.client.release();
      this.client = undefined;
    }
  }

  async rollback(): Promise<void> {
    if (this.client) {
      await this.client.query("ROLLBACK");
      this.client.release();
      this.client = undefined;
    }
  }
}
