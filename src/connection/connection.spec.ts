import { Database } from "./database";
import { ConnectionConfig } from "./interface";

describe("Connection", () => {
  describe("Postgres", () => {
    const config: ConnectionConfig = {
      type: "postgres",
      host: "localhost",
      port: 5432,
      user: "root",
      password: "",
      database: "test",
    };

    it("should query users by id", async () => {
      const db = new Database(config);
      await db.connect();

      const result = await db
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 1)
        .get();

      expect(Array.isArray(result)).toBe(true);
      if (result.length > 0) {
        expect(result[0]).toHaveProperty("id");
        expect(result[0]).toHaveProperty("name");
      }

      await db.close();
    });

    it("should insert a user", async () => {
      const db = new Database(config);
      await db.connect();

      const insertResult = await db
        .table("users")
        .insert({ id: 99, name: "TestUser" })
        .execute();
      expect(insertResult.affectedRows).toBeGreaterThanOrEqual(1);

      const result = await db
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 99)
        .get();
      expect(result.length).toBe(1);
      expect(result[0].name).toBe("TestUser");

      await db.close();
    });

    it("should update a user", async () => {
      const db = new Database(config);
      await db.connect();

      const updateResult = await db
        .table("users")
        .update({ name: "UpdatedUser" })
        .where("id", "=", 99)
        .execute();
      expect(updateResult.affectedRows).toBeGreaterThanOrEqual(1);

      const result = await db
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 99)
        .get();
      expect(result.length).toBe(1);
      expect(result[0].name).toBe("UpdatedUser");

      await db.close();
    });

    it("should delete a user", async () => {
      const db = new Database(config);
      await db.connect();

      const deleteResult = await db
        .table("users")
        .delete()
        .where("id", "=", 99)
        .execute();
      expect(deleteResult.affectedRows).toBeGreaterThanOrEqual(1);

      const result = await db
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 99)
        .get();
      expect(result.length).toBe(0);

      await db.close();
    });
  });
});
