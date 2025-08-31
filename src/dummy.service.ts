import { Injectable } from "@nestjs/common";
import { Database } from "./connection/database";

@Injectable()
export class DummyService {
  constructor(private readonly db: Database) {}

  async getUsers() {
    return this.db.table("users").select(["id", "name"]).get();
  }

  async addUser(id: number, name: string) {
    return this.db.table("users").insert({ id, name }).execute();
  }

  async updateUser(id: number, name: string) {
    return this.db
      .table("users")
      .update({ name })
      .where("id", "=", id)
      .execute();
  }

  async deleteUser(id: number) {
    return this.db.table("users").delete().where("id", "=", id).execute();
  }
}
