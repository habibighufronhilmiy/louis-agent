import { rm } from 'node:fs/promises';
import path from 'node:path';

const file = process.env.LOUIS_DB_FILE || path.join(process.cwd(), '.data', 'db.json');
await rm(file, { force: true });
console.log(`Data demo dihapus: ${file}`);
console.log('Mulai ulang server (npm run dev) supaya seed demo ditanam ulang.');
