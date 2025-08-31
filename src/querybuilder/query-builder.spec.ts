import { QueryBuilder } from "./query-builder";

describe("QueryBuilder", () => {
  describe("SELECT", () => {
    it("should build SELECT with single where", () => {
      const qb = new QueryBuilder()
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 1);
      const { sql, params } = qb.build();
      expect(sql).toBe("SELECT id, name FROM users WHERE id = $1");
      expect(params).toEqual([1]);
    });

    it("should build SELECT with where and orWhere", () => {
      const qb = new QueryBuilder()
        .table("users")
        .select(["id", "name"])
        .where("id", "=", 1)
        .orWhere("name", "=", "John");
      const { sql, params } = qb.build();
      expect(sql).toBe("SELECT id, name FROM users WHERE id = $1 OR name = $2");
      expect(params).toEqual([1, "John"]);
    });

    it("should build SELECT with whereGroup", () => {
      const qb = new QueryBuilder()
        .table("users")
        .select(["id", "name"])
        .whereGroup((q) => {
          q.where("id", "=", 1);
          q.where("name", "=", "John");
        });
      const { sql, params } = qb.build();
      expect(sql).toBe(
        "SELECT id, name FROM users WHERE (id = $1 AND name = $2)"
      );
      expect(params).toEqual([1, "John"]);
    });

    it("should build SELECT with orWhereGroup", () => {
      const qb = new QueryBuilder()
        .table("users")
        .select(["id", "name"])
        .where("status", "=", "active")
        .orWhereGroup((q) => {
          q.where("role", "=", "admin");
          q.where("age", ">", 18);
        });
      const { sql, params } = qb.build();
      expect(sql).toBe(
        "SELECT id, name FROM users WHERE status = $1 OR (role = $2 AND age > $3)"
      );
      expect(params).toEqual(["active", "admin", 18]);
    });

    it("should build SELECT with complex combination", () => {
      const qb = new QueryBuilder()
        .table("users")
        .select(["id", "name"])
        .where("status", "=", "active")
        .orWhere("role", "=", "admin")
        .whereGroup((q) => {
          q.where("age", ">", 18);
          q.orWhere("country", "=", "ID");
        })
        .orWhereGroup((q) => {
          q.where("name", "=", "John");
          q.where("id", "=", 2);
        });
      const { sql, params } = qb.build();
      expect(sql).toBe(
        "SELECT id, name FROM users WHERE status = $1 OR role = $2 AND (age > $3 OR country = $4) OR (name = $5 AND id = $6)"
      );
      expect(params).toEqual(["active", "admin", 18, "ID", "John", 2]);
    });
  });

  describe("INSERT", () => {
    it("should build INSERT query", () => {
      const qb = new QueryBuilder()
        .table("users")
        .insert({ id: 1, name: "John" });
      const { sql, params } = qb.build();
      expect(sql).toBe("INSERT INTO users (id, name) VALUES ($1, $2)");
      expect(params).toEqual([1, "John"]);
    });
  });

  describe("UPDATE", () => {
    it("should build UPDATE query with where", () => {
      const qb = new QueryBuilder()
        .table("users")
        .update({ name: "Jane" })
        .where("id", "=", 1);
      const { sql, params } = qb.build();
      expect(sql).toBe("UPDATE users SET name = $1 WHERE id = $2");
      expect(params).toEqual(["Jane", 1]);
    });
  });

  describe("DELETE", () => {
    it("should build DELETE query with where", () => {
      const qb = new QueryBuilder().table("users").delete().where("id", "=", 1);
      const { sql, params } = qb.build();
      expect(sql).toBe("DELETE FROM users WHERE id = $1");
      expect(params).toEqual([1]);
    });
  });
});
