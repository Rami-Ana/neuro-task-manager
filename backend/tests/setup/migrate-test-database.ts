import { execSync } from 'node:child_process';
import { loadTestDatabaseEnv } from './test-database.js';

loadTestDatabaseEnv();

console.log('Test database connection validated.');

execSync('npx prisma migrate deploy --config prisma7.config.ts', {
    stdio: 'inherit',
    env: process.env,
});