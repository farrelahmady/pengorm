import { Test, TestingModule } from "@nestjs/testing";
import { PengOrmModule } from "./pengorm.module";
import { Database } from "./connection/database";

describe("PengOrmModule", () => {
  let db: Database;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PengOrmModule.forRootAsync({
          useFactory: async () => ({
            type: "postgres",
            host: "localhost",
            port: 5432,
            user: "root",
            password: "",
            database: "test",
          }),
        }),
      ],
    }).compile();

    db = module.get(Database);
    await db.connect();
  });

  afterAll(async () => {
    await db.close();
  });

  it("should query users", async () => {
    const result = await db.table("users").select(["id", "name"]).get();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should insert, update, and delete user", async () => {
    // Insert
    const insertResult = await db
      .table("users")
      .insert({ id: 100, name: "SpecUser" })
      .execute();
    expect(insertResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Update
    const updateResult = await db
      .table("users")
      .update({ name: "UpdatedSpecUser" })
      .where("id", "=", 100)
      .execute();
    expect(updateResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query
    const result = await db
      .table("users")
      .select(["id", "name"])
      .where("id", "=", 100)
      .get();
    expect(result.length).toBe(1);
    expect(result[0].name).toBe("UpdatedSpecUser");

    // Delete
    const deleteResult = await db
      .table("users")
      .delete()
      .where("id", "=", 100)
      .execute();
    expect(deleteResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query after delete
    const afterDelete = await db
      .table("users")
      .select(["id", "name"])
      .where("id", "=", 100)
      .get();
    expect(afterDelete.length).toBe(0);
  });
});
