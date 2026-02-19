import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { ENTITIES } from './database.module';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: ENTITIES,
  synchronize: false,
  migrations: ['src/database/migrations/*.ts'],
});
