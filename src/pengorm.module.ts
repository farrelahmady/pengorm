import { Module, DynamicModule, Global } from "@nestjs/common";
import { Database } from "./connection/database";
import { ConnectionConfig } from "./connection/interface";

export interface PengOrmModuleAsyncOptions {
  useFactory: (...args: any[]) => Promise<ConnectionConfig> | ConnectionConfig;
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
            return new Database(config);
          },
          inject: options.inject || [],
        },
      ],
      exports: [Database],
    };
  }
}
