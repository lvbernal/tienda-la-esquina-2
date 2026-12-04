import {readFile} from 'node:fs/promises';
import {pool} from './db';

try {
  const sql = await readFile(new URL('../db/seed.sql', import.meta.url), 'utf8');
  const client = await pool.connect();
  try {
    client.on('notice', (notice) => console.log(notice.message));
    await client.query(sql);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} catch (error) {
  console.error('No se pudo cargar el seed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
