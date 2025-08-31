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
