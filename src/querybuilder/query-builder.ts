// Builder khusus untuk group kondisi WHERE

import { IDatabaseConnection, QueryResultRow } from "../connection/interface";

export type QueryType = "select" | "insert" | "update" | "delete";

export interface BuiltQuery {
  sql: string;
  params: any[];
}

export interface IQueryBuilder {
  table(table: string): TableQueryBuilder;
}

export class QueryBuilder implements IQueryBuilder {
  protected _db: IDatabaseConnection | null; // Database instance

  constructor(db: IDatabaseConnection | null = null) {
    this._db = db;
  }

  public table(table: string): TableQueryBuilder {
    const builder = new TableQueryBuilder(table, this._db);
    return builder;
  }
}

export class BaseQueryBuilder {
  protected _table: string;
  protected _db: IDatabaseConnection | null; // Database instance

  constructor(table: string, db: IDatabaseConnection | null = null) {
    this._table = table;
    this._db = db;
  }

  /**
   * Generate parameter placeholder for SQL. Override in subclass for different DBs.
   * Default: Postgres style ($1, $2, ...)
   */
  protected generateParameter(index: number): string {
    return `$${index}`;
  }
}

export class TableQueryBuilder extends BaseQueryBuilder {
  constructor(table: string, db: IDatabaseConnection | null = null) {
    super(table, db);
  }

  select(fields: string[] = ["*"]): SelectQueryBuilder {
    const builder = new SelectQueryBuilder(this._table, fields, this._db);
    return builder;
  }

  insert(data: Record<string, any>) {
    return new InsertQueryBuilder(this._table, data, this._db);
  }

  update(data: Record<string, any>) {
    return new UpdateQueryBuilder(this._table, data, this._db);
  }

  delete() {
    return new DeleteQueryBuilder(this._table, this._db);
  }
}

export class SelectQueryBuilder extends BaseQueryBuilder {
  private _fields: string[];
  private _whereClauses: { type: "AND" | "OR"; sql: string; params: any[] }[] =
    [];
  private _orderBy: string[] = [];
  private _limit: number | null = null;
  private _offset: number | null = null;

  constructor(
    table: string,
    fields: string[] = ["*"],
    db: IDatabaseConnection | null = null
  ) {
    super(table, db);
    this._fields = fields;
  }

  /**
   * Add a simple WHERE condition: .where("id", "=", 1)
   */
  public where(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "AND",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }

  public orWhere(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "OR",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }

  /**
   * Add a grouped WHERE condition: .whereGroup(q => { ... })
   */
  public whereGroup(callback: (qb: WhereGroupBuilder) => void): this {
    const groupBuilder = new WhereGroupBuilder();
    callback(groupBuilder);
    const { sql, nextIndex } = groupBuilder.getSQL(
      this._whereClauses.reduce((acc, c) => acc + c.params.length, 1)
    );
    if (sql) {
      this._whereClauses.push({
        type: "AND",
        sql: `(${sql})`,
        params: groupBuilder.getParams(),
      });
    }
    return this;
  }

  public orWhereGroup(callback: (qb: WhereGroupBuilder) => void): this {
    const groupBuilder = new WhereGroupBuilder();
    callback(groupBuilder);
    const { sql, nextIndex } = groupBuilder.getSQL(
      this._whereClauses.reduce((acc, c) => acc + c.params.length, 1)
    );
    if (sql) {
      this._whereClauses.push({
        type: "OR",
        sql: `(${sql})`,
        params: groupBuilder.getParams(),
      });
    }
    return this;
  }

  public orderBy(field: string, sort?: string): this {
    this._orderBy.push(`${field} ${sort || "ASC"}`);
    return this;
  }

  public limit(limit: number): this {
    this._limit = limit;
    return this;
  }

  public offset(offset: number): this {
    this._offset = offset;
    return this;
  }

  public build(): BuiltQuery {
    // Generate SQL with $n placeholders
    let sql = `SELECT ${this._fields.join(", ")} FROM ${this._table}`;
    let { sql: whereSQL, nextIndex } = this.buildWhereClauses();

    const params = this._whereClauses.flatMap((c) => c.params);
    sql += whereSQL ? ` ${whereSQL}` : "";
    sql +=
      this._orderBy.length > 0 ? ` ORDER BY ${this._orderBy.join(", ")}` : "";
    sql += this._limit ? ` LIMIT ${this._limit}` : "";
    sql += this._offset ? ` OFFSET ${this._offset}` : "";
    return {
      sql: sql.replace(/\s+/g, " ").trim(),
      params,
    };
  }

  protected buildWhereClauses() {
    let paramIndex = 1;
    let whereSQL = "";
    if (this._whereClauses.length > 0) {
      whereSQL = "WHERE ";
      for (let i = 0; i < this._whereClauses.length; i++) {
        const clause = this._whereClauses[i];
        let clauseSQL = clause.sql;
        if (clauseSQL.startsWith("(")) {
          // Replace all ? in group with correct placeholder
          let groupSQL = clauseSQL;
          const paramCount = clause.params.length;
          let groupParamIndex = paramIndex;
          groupSQL = groupSQL.replace(/\?/g, () =>
            this.generateParameter(groupParamIndex++)
          );
          clauseSQL = groupSQL;
          paramIndex += paramCount;
        } else {
          clauseSQL += ` ${this.generateParameter(paramIndex)}`;
          paramIndex++;
        }
        if (i === 0) {
          whereSQL += clauseSQL;
        } else {
          whereSQL += ` ${clause.type} ${clauseSQL}`;
        }
      }
    }
    return {
      sql: whereSQL,
      nextIndex: paramIndex,
    };
  }
  /**
   * Eksekusi query ke database
   */
  async get<T extends QueryResultRow>(): Promise<T[]> {
    if (!this._db) throw new Error("Database instance not attached to builder");
    const built = this.build();
    return this._db.query<T>(built.sql, built.params);
  }

  async getOne<T extends QueryResultRow>(): Promise<T | undefined> {
    const result = await this.get<T>();
    return result[0];
  }
}

export class WhereGroupBuilder {
  private _clauses: {
    type: "AND" | "OR";
    sql: string;
    params: any[];
    isGroup?: boolean;
    groupObj?: WhereGroupBuilder;
  }[] = [];

  public where(field: string, op: string, value: any): this {
    this._clauses.push({
      type: "AND",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }

  public orWhere(field: string, op: string, value: any): this {
    this._clauses.push({
      type: "OR",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }

  public whereGroup(callback: (qb: WhereGroupBuilder) => void): this {
    const subGroup = new WhereGroupBuilder();
    callback(subGroup);
    this._clauses.push({
      type: "AND",
      sql: "",
      params: subGroup.getParams(),
      isGroup: true,
      groupObj: subGroup,
    });
    return this;
  }

  public orWhereGroup(callback: (qb: WhereGroupBuilder) => void): this {
    const subGroup = new WhereGroupBuilder();
    callback(subGroup);
    this._clauses.push({
      type: "OR",
      sql: "",
      params: subGroup.getParams(),
      isGroup: true,
      groupObj: subGroup,
    });
    return this;
  }

  getSQL(startIndex: number = 1): { sql: string; nextIndex: number } {
    let sql = "";
    let paramIndex = startIndex;
    for (let i = 0; i < this._clauses.length; i++) {
      const clause = this._clauses[i];
      let clauseSQL = "";
      if (clause.isGroup && clause.groupObj) {
        const { sql: groupSQL, nextIndex } = clause.groupObj.getSQL(paramIndex);
        clauseSQL = `(${groupSQL})`;
        paramIndex = nextIndex;
      } else {
        clauseSQL = `${clause.sql} $${paramIndex}`;
        paramIndex++;
      }
      if (i === 0) {
        sql += clauseSQL;
      } else {
        sql += ` ${clause.type} ${clauseSQL}`;
      }
    }
    return { sql, nextIndex: paramIndex };
  }
  getParams(): any[] {
    return this._clauses.flatMap((c) => c.params);
  }
}

export class InsertQueryBuilder extends BaseQueryBuilder {
  private _data: Record<string, any>;
  constructor(
    table: string,
    data: Record<string, any>,
    db: IDatabaseConnection | null = null
  ) {
    super(table, db);
    this._data = data;
  }
  build(): BuiltQuery {
    const fields = Object.keys(this._data);
    const values = Object.values(this._data);
    const placeholders = fields.map((_, i) => this.generateParameter(i + 1));
    const sql = `INSERT INTO ${this._table} (${fields.join(
      ", "
    )}) VALUES (${placeholders.join(", ")})`;
    return { sql, params: values };
  }
  async execute(): Promise<any> {
    if (!this._db) throw new Error("Database instance not attached to builder");
    const built = this.build();
    return this._db.execute(built.sql, built.params);
  }
}

export class UpdateQueryBuilder extends BaseQueryBuilder {
  private _data: Record<string, any>;
  private _whereClauses: { type: "AND" | "OR"; sql: string; params: any[] }[] =
    [];
  constructor(
    table: string,
    data: Record<string, any>,
    db: IDatabaseConnection | null = null
  ) {
    super(table, db);
    this._data = data;
  }
  where(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "AND",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }
  orWhere(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "OR",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }
  build(): BuiltQuery {
    const setFields = Object.keys(this._data).map(
      (f, i) => `${f} = ${this.generateParameter(i + 1)}`
    );
    const setValues = Object.values(this._data);
    let sql = `UPDATE ${this._table} SET ${setFields.join(", ")}`;
    let paramIndex = setFields.length + 1;
    if (this._whereClauses.length > 0) {
      sql += " WHERE ";
      for (let i = 0; i < this._whereClauses.length; i++) {
        const clause = this._whereClauses[i];
        let clauseSQL = `${clause.sql} ${this.generateParameter(paramIndex)}`;
        paramIndex++;
        if (i === 0) {
          sql += clauseSQL;
        } else {
          sql += ` ${clause.type} ${clauseSQL}`;
        }
      }
    }
    const params = [
      ...setValues,
      ...this._whereClauses.flatMap((c) => c.params),
    ];
    return { sql, params };
  }
  async execute(): Promise<any> {
    if (!this._db) throw new Error("Database instance not attached to builder");
    const built = this.build();
    return this._db.execute(built.sql, built.params);
  }
}

export class DeleteQueryBuilder extends BaseQueryBuilder {
  private _whereClauses: { type: "AND" | "OR"; sql: string; params: any[] }[] =
    [];
  constructor(table: string, db: IDatabaseConnection | null = null) {
    super(table, db);
  }
  where(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "AND",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }
  orWhere(field: string, op: string, value: any): this {
    this._whereClauses.push({
      type: "OR",
      sql: `${field} ${op}`,
      params: [value],
    });
    return this;
  }
  build(): BuiltQuery {
    let sql = `DELETE FROM ${this._table}`;
    let paramIndex = 1;
    if (this._whereClauses.length > 0) {
      sql += " WHERE ";
      for (let i = 0; i < this._whereClauses.length; i++) {
        const clause = this._whereClauses[i];
        let clauseSQL = `${clause.sql} ${this.generateParameter(paramIndex)}`;
        paramIndex++;
        if (i === 0) {
          sql += clauseSQL;
        } else {
          sql += ` ${clause.type} ${clauseSQL}`;
        }
      }
    }
    const params = this._whereClauses.flatMap((c) => c.params);
    return { sql, params };
  }
  async execute(): Promise<any> {
    if (!this._db) throw new Error("Database instance not attached to builder");
    const built = this.build();
    return this._db.execute(built.sql, built.params);
  }
}
