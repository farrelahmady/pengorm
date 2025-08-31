import { PostgresQueryBuilder } from "../querybuilder/postgres-query-builder";
import { QueryBuilder } from "../querybuilder/query-builder";
import {
  ConnectionConfig,
  IDatabaseConnection,
  QueryResult,
  QueryResultRow,
} from "./interface";
import { PostgresConnection } from "./postgres";

export class Database implements IDatabaseConnection {
  private db: IDatabaseConnection;
  private queryBuilder: QueryBuilder;

  constructor(config: ConnectionConfig) {
    switch (config.type) {
      case "postgres":
        this.db = new PostgresConnection(config);
        this.queryBuilder = new PostgresQueryBuilder(this.db);
        break;
      // case "mysql":
      //   this.db = new MySqlConnection(config);
      // case "sqlite":
      //   this.db = new SqliteConnection(config);
      // case 'mssql':
      //   // TODO: Add MSSQL support
      //   break;
      default:
        throw new Error(`Database type ${config.type} not supported yet.`);
    }
  }

  connect(): Promise<void> {
    return this.db.connect();
  }

  query<T extends QueryResultRow>(sql: string, params?: any[]): Promise<T[]> {
    return this.db.query(sql, params);
  }

  execute(sql: string, params?: any[]): Promise<QueryResult> {
    return this.db.execute(sql, params);
  }

  close(): Promise<void> {
    return this.db.close();
  }

  beginTransaction(): Promise<void> {
    return this.db.beginTransaction();
  }

  commit(): Promise<void> {
    return this.db.commit();
  }

  rollback(): Promise<void> {
    return this.db.rollback();
  }

  table(table: string) {
    // Builder yang terhubung ke Database
    const builder = this.queryBuilder.table(table);
    return builder;
  }
}
