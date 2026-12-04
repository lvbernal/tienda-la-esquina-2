import express, {type ErrorRequestHandler, type RequestHandler} from 'express';
import type pg from 'pg';

const MAX_INTEGER = 2_147_483_647;
const entero = (valor: unknown, minimo: number): valor is number =>
  typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= MAX_INTEGER;

// Express 4 requiere propagar explícitamente los rechazos de handlers asíncronos.
const asyncRoute = (handler: RequestHandler): RequestHandler => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

export function createApp(db: pg.Pool) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '16kb'}));

  app.get('/api/inventario', asyncRoute(async (_req, res) => {
    const [productos, categorias, movimientos] = await Promise.all([
      db.query('SELECT * FROM vista_productos ORDER BY nombre'),
      db.query('SELECT id, nombre FROM categorias ORDER BY nombre'),
      db.query('SELECT count(*)::integer AS total FROM movimientos'),
    ]);
    res.json({
      productos: productos.rows,
      categorias: categorias.rows,
      totalMovimientos: movimientos.rows[0].total,
    });
  }));

  app.get('/api/movimientos', asyncRoute(async (_req, res) => {
    const result = await db.query(
      'SELECT id, producto_id, tipo, cantidad, nota, creado_en FROM movimientos ORDER BY creado_en DESC, id DESC',
    );
    res.json(result.rows);
  }));

  app.post('/api/productos', asyncRoute(async (req, res) => {
    const {nombre, categoria_id, precio, stock_minimo} = req.body ?? {};
    if (typeof nombre !== 'string' || !nombre.trim() || !entero(categoria_id, 1)
      || !entero(precio, 1) || !entero(stock_minimo, 0)) {
      res.status(400).json({error: 'Revisa el nombre, la categoría, el precio y el stock mínimo.'});
      return;
    }
    // El stock inicial lo define la base de datos, nunca el navegador.
    const result = await db.query(
      'INSERT INTO productos (nombre, categoria_id, precio, stock_minimo) VALUES ($1, $2, $3, $4) RETURNING id',
      [nombre.trim(), categoria_id, precio, stock_minimo],
    );
    res.status(201).json(result.rows[0]);
  }));

  app.post('/api/movimientos', asyncRoute(async (req, res) => {
    const {producto_id, tipo, cantidad, nota} = req.body ?? {};
    if (!entero(producto_id, 1) || !['entrada', 'salida'].includes(tipo)
      || !entero(cantidad, 1) || (nota != null && typeof nota !== 'string')) {
      res.status(400).json({error: 'Revisa el producto, el tipo, la cantidad y la nota del movimiento.'});
      return;
    }
    const result = await db.query(
      `INSERT INTO movimientos (producto_id, tipo, cantidad, nota) VALUES ($1, $2, $3, $4)
       RETURNING id, producto_id, tipo, cantidad, nota, creado_en`,
      [producto_id, tipo, cantidad, nota?.trim() || null],
    );
    res.status(201).json(result.rows[0]);
  }));

  app.use('/api', (_req, res) => {
    res.status(404).json({error: 'Ruta no encontrada.'});
  });

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error.code === 'P0001') {
      res.status(409).json({error: error.message});
    } else if (error.code === '23503') {
      res.status(400).json({error: 'La categoría o el producto seleccionado no existe.'});
    } else if (['23514', '22003', '22P02'].includes(error.code)) {
      res.status(400).json({error: 'Los datos del registro no son válidos.'});
    } else if (error.type === 'entity.parse.failed') {
      res.status(400).json({error: 'El cuerpo de la solicitud debe ser JSON válido.'});
    } else if (error.type === 'entity.too.large') {
      res.status(413).json({error: 'La solicitud es demasiado grande.'});
    } else {
      console.error('Error al procesar la solicitud:', error);
      res.status(500).json({error: 'No se pudo completar la operación con la base de datos.'});
    }
  };
  app.use(handleError);
  return app;
}
