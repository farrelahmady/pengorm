import { PostgresConnection } from "./postgres";

export type DatabaseType = "postgres" | "mysql" | "sqlite" | "mssql";

export interface ConnectionConfig {
  type: DatabaseType;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  // Add more options as needed
}

export interface QueryResultRow {
  [key: string]: any;
}
export interface QueryResult {
  affectedRows: number;
}

export interface IDatabaseConnection {
  connect(): Promise<void>;
  query<T extends QueryResultRow>(sql: string, params?: any[]): Promise<T[]>;
  execute(sql: string, params?: any[]): Promise<QueryResult>;
  close(): Promise<void>;
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

export class Connection implements IDatabaseConnection {
  private db: IDatabaseConnection;

  constructor(config: ConnectionConfig) {
    this.db = Connection.create(config);
  }
  async connect(): Promise<void> {
    try {
      console.log("Connecting to database...");
      await this.db.connect();
    } catch (error) {
      console.error("Connection error:", error);
      throw error;
    }
  }
  query<T extends QueryResultRow>(sql: string, params?: any[]): Promise<T[]> {
    console.log(sql, params);
    return this.db.query<T>(sql, params);
  }
  execute(sql: string, params?: any[]): Promise<QueryResult> {
    console.log(sql, params);
    return this.db.execute(sql, params);
  }
  close(): Promise<void> {
    console.log("Closing database connection...");
    return this.db.close();
  }
  beginTransaction(): Promise<void> {
    console.log("BEGIN TRANSACTION");
    return this.db.beginTransaction();
  }
  commit(): Promise<void> {
    console.log("COMMIT");
    return this.db.commit();
  }
  rollback(): Promise<void> {
    console.log("ROLLBACK");
    return this.db.rollback();
  }

  private static create(config: ConnectionConfig): IDatabaseConnection {
    switch (config.type) {
      case "postgres":
        return new PostgresConnection(config);
      // case "mysql":
      //   return new MySqlConnection(config);
      // case "sqlite":
      //   return new SqliteConnection(config);
      // case 'mssql':
      //   // TODO: Add MSSQL support
      //   break;
      default:
        throw new Error(`Database type ${config.type} not supported yet.`);
    }
  }
}
