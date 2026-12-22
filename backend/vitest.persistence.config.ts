import { defineConfig } from 'vitest/config';
import { loadTestDatabaseEnv } from './tests/setup/test-database.ts';

loadTestDatabaseEnv();

export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/persistence/**/*.spec.ts'],
        setupFiles: ['tests/setup/persistence-setup.ts'],
        clearMocks: true,
    },
});