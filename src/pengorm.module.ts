import { Module, DynamicModule, Global } from "@nestjs/common";
import { Database } from "./connection/database";
import { ConnectionConfig } from "./connection/interface";
import { Model } from "./model/model";

type PengOrmConfig = {
  models?: Array<typeof Model>;
} & ConnectionConfig;

export interface PengOrmModuleAsyncOptions {
  useFactory: (...args: any[]) => Promise<PengOrmConfig> | PengOrmConfig;
  inject?: any[];
}

@Global()
@Module({})
export class PengOrmModule {
  static forRootAsync(options: PengOrmModuleAsyncOptions): DynamicModule {
    return {
      module: PengOrmModule,
      providers: [
        {
          provide: Database,
          useFactory: async (...args: any[]) => {
            const config = await options.useFactory(...args);
            const db = new Database(config);

            // Inject db ke semua model
            if (config.models) {
              for (const ModelClass of config.models) {
                ModelClass.useDatabase(db);
              }
            }

            return db;
          },
          inject: options.inject || [],
        },
      ],
      exports: [Database],
    };
  }
}
