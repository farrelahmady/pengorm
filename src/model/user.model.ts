import { Model } from "./model";

export class User extends Model {
  static tableName = "users";
  id!: number;
  name!: string;
}
