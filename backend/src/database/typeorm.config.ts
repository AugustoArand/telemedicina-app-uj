import { join } from 'path';
import type { DataSourceOptions } from 'typeorm';

/** Configuração única do TypeORM, usada pela aplicação e pela CLI de migrations. */
export function typeOrmOptions(env: NodeJS.ProcessEnv = process.env): DataSourceOptions {
  const url = env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/healthtech';
  const ssl = env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined;
  return {
    type: 'postgres',
    url,
    ssl,
    entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    migrationsRun: true,
    synchronize: false,
  };
}
