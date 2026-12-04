import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import type {Server} from 'node:http';
import {after, before, test} from 'node:test';
import 'dotenv/config';
import pg from 'pg';
import {createApp} from '../server/app';

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('Define TEST_DATABASE_URL para ejecutar las pruebas contra PostgreSQL. Consulta README.md.');
}

const schema = `inventario_test_${process.pid}_${Date.now()}`;
const admin = new pg.Pool({connectionString: process.env.TEST_DATABASE_URL});
const db = new pg.Pool({
  connectionString: process.env.TEST_DATABASE_URL,
  options: `-c search_path=${schema}`,
});
let server: Server | undefined;
let baseUrl: string;

before(async () => {
  await admin.query(`CREATE SCHEMA ${schema}`);
  await db.query(await readFile(new URL('../db/init.sql', import.meta.url), 'utf8'));
  server = createApp(db).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  if (server?.listening) {
    await new Promise<void>((resolve, reject) => {
      server!.close((error) => error ? reject(error) : resolve());
      server!.closeIdleConnections();
    });
  }
  await db.end();
  try {
    await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  } finally {
    await admin.end();
  }
});

async function get(path: string) {
  const response = await fetch(`${baseUrl}${path}`);
  assert.equal(response.status, 200);
  return response.json();
}

async function post(path: string, body: unknown) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });
  return {status: response.status, body: await response.json()};
}

test('inventario y movimientos con PostgreSQL real', async (t) => {
  let productoId: number;
  let categoriaId: number;

  await t.test('base nueva con categorías y sin datos de ejemplo', async () => {
    const inventario = await get('/inventario');
    assert.equal(inventario.categorias.length, 5);
    assert.deepEqual(inventario.productos, []);
    assert.equal(inventario.totalMovimientos, 0);
    categoriaId = inventario.categorias[0].id;
  });

  await t.test('validaciones de producto y referencias inexistentes', async () => {
    const producto = {nombre: 'Arroz', categoria_id: categoriaId, precio: 2500, stock_minimo: 2};
    for (const invalido of [
      {...producto, nombre: ' '},
      {...producto, precio: 1.5},
      {...producto, precio: 0},
      {...producto, stock_minimo: -1},
      {...producto, categoria_id: 2_147_483_647},
    ]) {
      assert.equal((await post('/productos', invalido)).status, 400);
    }
  });

  await t.test('producto nuevo con stock cero y texto tratado como dato', async () => {
    const nombre = "Arroz'); DROP TABLE productos; --";
    const result = await post('/productos', {
      nombre, categoria_id: categoriaId, precio: 2500, stock_minimo: 2, stock_actual: 999,
    });
    assert.equal(result.status, 201);
    productoId = result.body.id;
    const {productos} = await get('/inventario');
    assert.equal(productos[0].nombre, nombre);
    assert.equal(productos[0].stock_actual, 0);
    assert.equal(productos[0].stock_bajo, true);
  });

  await t.test('entrada y salida actualizan stock y calculan el umbral de stock bajo', async () => {
    assert.equal((await post('/movimientos', {
      producto_id: productoId, tipo: 'entrada', cantidad: 5, nota: '  Compra  ',
    })).status, 201);
    let inventario = await get('/inventario');
    assert.equal(inventario.productos[0].stock_actual, 5);
    assert.equal(inventario.productos[0].stock_bajo, false);
    assert.equal((await post('/movimientos', {
      producto_id: productoId, tipo: 'salida', cantidad: 3,
    })).status, 201);
    inventario = await get('/inventario');
    assert.equal(inventario.productos[0].stock_actual, 2);
    assert.equal(inventario.productos[0].stock_bajo, true);
    assert.equal(inventario.totalMovimientos, 2);
    const movimientos = await get('/movimientos');
    assert.equal(movimientos[0].tipo, 'salida');
    assert.equal(movimientos[1].nota, 'Compra');
  });

  await t.test('rechazo de salida sin stock no guarda movimiento ni cambia existencias', async () => {
    const result = await post('/movimientos', {
      producto_id: productoId, tipo: 'salida', cantidad: 3,
    });
    assert.equal(result.status, 409);
    assert.equal(result.body.error, 'No hay suficiente stock: quedan 2 unidades');
    const inventario = await get('/inventario');
    assert.equal(inventario.productos[0].stock_actual, 2);
    assert.equal(inventario.totalMovimientos, 2);
  });

  await t.test('rechaza movimientos inválidos tanto en API como en SQL directo', async () => {
    const movimiento = {producto_id: productoId, tipo: 'salida', cantidad: 1};
    for (const invalido of [
      {...movimiento, cantidad: 0},
      {...movimiento, cantidad: -1},
      {...movimiento, cantidad: 1.5},
      {...movimiento, tipo: 'ajuste'},
      {...movimiento, producto_id: 2_147_483_647},
      {...movimiento, nota: 123},
    ]) {
      assert.equal((await post('/movimientos', invalido)).status, 400);
    }
    await assert.rejects(db.query(
      "INSERT INTO movimientos (producto_id, tipo, cantidad) VALUES ($1, 'entrada', -1)",
      [productoId],
    ), {code: '23514'});
    await assert.rejects(db.query(
      "INSERT INTO movimientos (producto_id, tipo, cantidad) VALUES ($1, 'salida', 3)",
      [productoId],
    ), {code: 'P0001'});
    const inventario = await get('/inventario');
    assert.equal(inventario.productos[0].stock_actual, 2);
    assert.equal(inventario.totalMovimientos, 2);
  });

  await t.test('dos salidas concurrentes no pueden consumir las mismas existencias', async () => {
    assert.equal((await post('/movimientos', {
      producto_id: productoId, tipo: 'entrada', cantidad: 3,
    })).status, 201);
    const results = await Promise.all([
      post('/movimientos', {producto_id: productoId, tipo: 'salida', cantidad: 4}),
      post('/movimientos', {producto_id: productoId, tipo: 'salida', cantidad: 4}),
    ]);
    assert.deepEqual(results.map((result) => result.status).sort(), [201, 409]);
    const inventario = await get('/inventario');
    assert.equal(inventario.productos[0].stock_actual, 1);
    assert.equal(inventario.totalMovimientos, 4);
  });

  await t.test('errores HTTP conservan respuestas JSON', async () => {
    const missing = await fetch(`${baseUrl}/no-existe`);
    assert.equal(missing.status, 404);
    assert.equal(typeof (await missing.json()).error, 'string');
    const malformed = await fetch(`${baseUrl}/productos`, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: '{',
    });
    assert.equal(malformed.status, 400);
    assert.equal(typeof (await malformed.json()).error, 'string');
  });

  await t.test('seed crea escenarios de inventario y conserva datos al repetirlo', async () => {
    const seed = await readFile(new URL('../db/seed.sql', import.meta.url), 'utf8');
    const anterior = await get('/inventario');
    const idsExistentes = new Set(anterior.productos.map((producto: {id: number}) => producto.id));

    await db.query(seed);
    const inventario = await get('/inventario');
    const nuevos = inventario.productos.filter((producto: {id: number}) => !idsExistentes.has(producto.id));
    assert.equal(nuevos.length, 20);
    assert.equal(inventario.totalMovimientos - anterior.totalMovimientos, 36);
    assert.equal(nuevos.filter((producto: {stock_bajo: boolean}) => producto.stock_bajo).length, 7);
    assert.equal(nuevos.filter((producto: {stock_actual: number}) => producto.stock_actual === 0).length, 2);

    const arroz = nuevos.find((producto: {nombre: string}) => producto.nombre === 'Arroz blanco 1 kg');
    assert.ok(arroz);
    // Una venta y un precio cambiado por el usuario deben sobrevivir a otro seed.
    assert.equal((await post('/movimientos', {
      producto_id: arroz.id, tipo: 'salida', cantidad: 1,
    })).status, 201);
    await db.query('UPDATE productos SET precio = 4700 WHERE id = $1', [arroz.id]);
    const esperado = await get('/inventario');
    const movimientosEsperados = await get('/movimientos');

    await db.query(seed);
    assert.deepEqual(await get('/inventario'), esperado);
    assert.deepEqual(await get('/movimientos'), movimientosEsperados);
  });
});
