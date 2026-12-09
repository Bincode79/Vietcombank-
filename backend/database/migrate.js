import { initDb, closeDb } from '../src/config/database.js';

async function main() {
  await initDb();
  console.log('Migrations applied successfully');
  await closeDb();
}

main().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
