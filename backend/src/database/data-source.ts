import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from './typeorm.config';

// Usado pela CLI do TypeORM: npm run migration:generate / migration:run
export default new DataSource(typeOrmOptions());
