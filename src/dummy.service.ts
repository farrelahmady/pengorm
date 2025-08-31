import { Injectable } from "@nestjs/common";
import { User } from "./model/user.model";

@Injectable()
export class DummyService {
  async getUsers() {
    return User.findAll();
  }

  async addUser(id: number, name: string) {
    return User.insert({ id, name });
  }

  async updateUser(id: number, name: string) {
    return User.update({ id }, { name });
  }

  async deleteUser(id: number) {
    return User.delete({ id });
  }
}
