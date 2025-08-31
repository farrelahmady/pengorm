import { Connection, ConnectionConfig } from "./connection";

describe("Connection", () => {
  describe("Postgres", () => {
    it("should fail to connect with wrong config", async () => {
      const config: ConnectionConfig = {
        type: "postgres",
        host: "localhost",
        port: 5432,
        user: "wronguser",
        password: "wrongpass",
        database: "wrongdb",
      };
      const conn = new Connection(config);
      await expect(conn.connect()).rejects.toThrow();
    });

    it("should connect successfully with correct config", async () => {
      const config: ConnectionConfig = {
        type: "postgres",
        host: "localhost",
        port: 5432,
        user: "root",
        password: "",
        database: "test",
      };
      const conn = new Connection(config);
      await expect(conn.connect()).resolves.toBeUndefined();
    });

    it("should commit transaction in postgres", async () => {
      const config: ConnectionConfig = {
        type: "postgres",
        host: "localhost",
        port: 5432,
        user: "root",
        password: "",
        database: "test",
      };
      const conn = new Connection(config);
      await conn.connect();

      await conn.beginTransaction();
      const insertResult = await conn.execute(
        "INSERT INTO users (name) VALUES ($1)",
        ["commit_test"]
      );

      expect(insertResult.affectedRows).toBeGreaterThan(0);
      await conn.commit();

      // Data seharusnya ada
      const result = await conn.query("SELECT * FROM users WHERE name = $1", [
        "commit_test",
      ]);
      console.log(result);

      expect(result.length).toBeGreaterThan(0);

      // Bersihkan data
      await conn.query("DELETE FROM users WHERE name = $1", ["commit_test"]);
      await conn.close();
    });
  });
});
