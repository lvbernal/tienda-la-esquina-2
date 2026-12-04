import 'dotenv/config';
import pg from 'pg';

export const pool = new pg.Pool({
  ...(process.env.DATABASE_URL
    ? {connectionString: process.env.DATABASE_URL}
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.POSTGRES_PORT || 5432),
        user: process.env.POSTGRES_USER || 'tienda',
        password: process.env.POSTGRES_PASSWORD || 'tienda_local',
        database: process.env.POSTGRES_DB || 'tienda_la_esquina',
      }),
  connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
  console.error('Error en una conexión inactiva a PostgreSQL:', error);
});
