import { existsSync } from 'node:fs';

// Database-backed tests run against the local development database when one
// is configured, and are skipped otherwise (for example in CI).
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
