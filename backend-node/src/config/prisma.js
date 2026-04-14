import { PrismaClient } from '@prisma/client';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

// Disassembling process.env.DATABASE_URL into a stable object format for pg Pool constructor
const pool = new pg.Pool({
  host: 'localhost',
  port: 5433,
  database: 'arttrident',
  user: 'admin',
  password: 'password'
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

export default prisma;
