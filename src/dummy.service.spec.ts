import { Test, TestingModule } from "@nestjs/testing";
import { PengOrmModule } from "./pengorm.module";
import { DummyService } from "./dummy.service";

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
    await service.deleteUser(101);
    // Insert
    const insertResult = await service.addUser(101, "DummyUser");
    expect(insertResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Update
    const updateResult = await service.updateUser(101, "UpdatedDummyUser");
    expect(updateResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query
    const result = await service.getUsers();
    console.log(result);

    const updatedUser = result.find((u) => u.id == 101);
    expect(updatedUser?.name).toBe("UpdatedDummyUser");

    // Delete
    const deleteResult = await service.deleteUser(101);
    expect(deleteResult.affectedRows).toBeGreaterThanOrEqual(1);

    // Query after delete
    const afterDelete = await service.getUsers();
    const deletedUser = afterDelete.find((u) => u.id === 101);
    expect(deletedUser).toBeUndefined();
  });
});
