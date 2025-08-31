import { Test, TestingModule } from "@nestjs/testing";
import { PengOrmModule } from "../pengorm.module";
import { User } from "./user.model";

describe("User Model", () => {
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
            models: [User],
          }),
        }),
      ],
    }).compile();
    // Database sudah otomatis diinject ke User
  });

  it("should find all users", async () => {
    const users = await User.findAll();
    expect(Array.isArray(users)).toBe(true);
  });

  it("should insert, update, and delete user", async () => {
    // Insert
    const insertResult = await User.insert({ id: 200, name: "ModelUser" });
    expect(insertResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Update
    const updateResult = await User.update(
      { id: 200 },
      { name: "UpdatedModelUser" }
    );
    expect(updateResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query
    const result = await User.find({ id: 200 });
    expect(result.length).toBe(1);
    expect(result[0].name).toBe("UpdatedModelUser");

    // Delete
    const deleteResult = await User.delete({ id: 200 });
    expect(deleteResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query after delete
    const afterDelete = await User.find({ id: 200 });
    expect(afterDelete.length).toBe(0);
  });
});
