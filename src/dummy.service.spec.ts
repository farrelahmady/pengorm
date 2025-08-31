import { Test, TestingModule } from "@nestjs/testing";
import { PengOrmModule } from "./pengorm.module";
import { DummyService } from "./dummy.service";
import { User } from "./model/user.model";

describe("DummyService", () => {
  let service: DummyService;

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
      providers: [DummyService],
    }).compile();
    service = module.get(DummyService);
  });

  it("should get users", async () => {
    const users = await service.getUsers();
    expect(Array.isArray(users)).toBe(true);
  });

  it("should insert, update, and delete user", async () => {
    expect.assertions(5);
    try {
      // Clean up if exists
      await service.deleteUser(300);

      // Insert
      const insertResult = await service.addUser(300, "DummyServiceUser");
      expect(insertResult.affectedRows).toBeGreaterThanOrEqual(1);

      // Update
      const updateResult = await service.updateUser(
        300,
        "UpdatedDummyServiceUser"
      );
      expect(updateResult.affectedRows).toBeGreaterThanOrEqual(1);

      // Query
      const result = await service.getUsers();
      console.log("Users after update:", result);
      const updatedUser = result.find((u) => u.id == 300);
      expect(updatedUser?.name).toBe("UpdatedDummyServiceUser");

      // Delete
      const deleteResult = await service.deleteUser(300);
      expect(deleteResult.affectedRows).toBeGreaterThanOrEqual(1);

      // Query after delete
      const afterDelete = await service.getUsers();
      const deletedUser = afterDelete.find((u) => u.id === 300);
      expect(deletedUser).toBeUndefined();
    } catch (err) {
      // Print error for debugging
      console.error("Test error:", err);
      throw err;
    }
  });
});
