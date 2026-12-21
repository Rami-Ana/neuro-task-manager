import { config } from 'dotenv';

export function loadTestDatabaseEnv(): void {
    const result = config({
        path: '.env.test',
        override: true,
    });

    if (result.error) {
        throw new Error('Unable to load .env.test');
    }

    const expectedDatabase = 'neuro-task-manager-test';

    const expectedHosts = {
        DATABASE_URL:
            'ep-fancy-darkness-bjzwdziq-pooler.c-3.eu-west-2.aws.neon.tech',
        DIRECT_URL:
            'ep-fancy-darkness-bjzwdziq.c-3.eu-west-2.aws.neon.tech',
    };

    for (const key of ['DATABASE_URL', 'DIRECT_URL'] as const) {
        const value = result.parsed?.[key];

        if (!value) {
            throw new Error(`Missing ${key} in .env.test`);
        }

        const url = new URL(value);

        if (
            url.hostname !== expectedHosts[key] ||
            url.pathname.slice(1) !== expectedDatabase
        ) {
            throw new Error(`Unsafe test database connection: ${key}`);
        }
    }
}