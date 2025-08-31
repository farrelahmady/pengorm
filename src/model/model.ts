import { Database } from "../connection/database";

export class Model {
  protected static tableName: string;
  protected static db: Database;

  static useDatabase(db: Database) {
    this.db = db;
  }

  static async findAll(): Promise<any[]> {
    const result = await this.db.table(this.tableName).select().get();

    return result;
  }

  static async find(where: Record<string, any>): Promise<any[]> {
    let builder = this.db.table(this.tableName).select();
    for (const key in where) {
      builder = builder.where(key, "=", where[key]);
    }
    return builder.get();
  }

  static async insert(data: Record<string, any>): Promise<any> {
    return this.db.table(this.tableName).insert(data).execute();
  }

  static async update(
    where: Record<string, any>,
    data: Record<string, any>
  ): Promise<any> {
    let builder = this.db.table(this.tableName).update(data);
    for (const key in where) {
      builder = builder.where(key, "=", where[key]);
    }
    return builder.execute();
  }

  static async delete(where: Record<string, any>): Promise<any> {
    let builder = this.db.table(this.tableName).delete();
    for (const key in where) {
      builder = builder.where(key, "=", where[key]);
    }
    return builder.execute();
  }
}
