BEGIN;

-- Evita duplicados si se ejecutan dos seeds al mismo tiempo.
SELECT pg_advisory_xact_lock(hashtext('tienda_la_esquina_seed'));

DO $$
DECLARE
  dato record;
  categoria integer;
  producto integer;
  creados integer := 0;
  omitidos integer := 0;
BEGIN
  FOR dato IN
    SELECT * FROM (VALUES
      -- Nombre, categoría, precio COP, stock mínimo, entrada inicial, salida de prueba.
      ('Arroz blanco 1 kg',        'Abarrotes',  4500,  5, 25,  5),
      ('Azúcar 1 kg',              'Abarrotes',  4200,  5, 15, 12),
      ('Aceite vegetal 900 ml',    'Abarrotes',  9800,  3, 10,  2),
      ('Lentejas 500 g',           'Abarrotes',  3200,  4,  0,  0),
      ('Agua sin gas 600 ml',      'Bebidas',    1800, 12, 48, 10),
      ('Gaseosa cola 1.5 L',       'Bebidas',    6500,  6, 24, 19),
      ('Jugo de mango 1 L',        'Bebidas',    5200,  6, 18,  4),
      ('Café molido 250 g',        'Bebidas',    8900,  4, 12,  3),
      ('Leche entera 1 L',         'Lácteos',    4800,  6, 24, 18),
      ('Queso campesino 250 g',    'Lácteos',    7500,  3,  8,  2),
      ('Yogur de fresa 200 ml',    'Lácteos',    2800,  8, 20,  6),
      ('Mantequilla 125 g',        'Lácteos',    4500,  3, 10,  3),
      ('Jabón de baño 125 g',      'Aseo',       3200, 10, 30,  8),
      ('Detergente en polvo 1 kg', 'Aseo',      12500,  4, 12, 10),
      ('Papel higiénico 4 rollos', 'Aseo',       8900,  6, 16,  4),
      ('Lavaloza líquido 500 ml',  'Aseo',       6200,  4, 10,  2),
      ('Huevos por unidad',       'Otros',       700, 12, 30, 10),
      ('Pan tajado 500 g',         'Otros',      5800,  5, 12, 10),
      ('Pilas AA paquete de 2',   'Otros',      6500,  2,  0,  0),
      ('Servilletas 100 unidades', 'Otros',      3500,  5, 15,  3)
    ) AS datos(nombre, categoria_nombre, precio, stock_minimo, entrada, salida)
  LOOP
    INSERT INTO categorias (nombre) VALUES (dato.categoria_nombre)
      ON CONFLICT (nombre) DO NOTHING;
    SELECT id INTO categoria FROM categorias WHERE nombre = dato.categoria_nombre;

    -- No modifica precios ni existencias de productos que ya tenga la tienda.
    IF EXISTS (
      SELECT 1 FROM productos WHERE nombre = dato.nombre AND categoria_id = categoria
    ) THEN
      omitidos := omitidos + 1;
      CONTINUE;
    END IF;

    INSERT INTO productos (nombre, categoria_id, precio, stock_minimo)
      VALUES (dato.nombre, categoria, dato.precio, dato.stock_minimo)
      RETURNING id INTO producto;

    -- El stock siempre se calcula mediante el trigger de movimientos.
    IF dato.entrada > 0 THEN
      INSERT INTO movimientos (producto_id, tipo, cantidad, nota, creado_en)
        VALUES (producto, 'entrada', dato.entrada,
          'Seed: compra inicial de prueba', now() - interval '3 days');
    END IF;
    IF dato.salida > 0 THEN
      INSERT INTO movimientos (producto_id, tipo, cantidad, nota, creado_en)
        VALUES (producto, 'salida', dato.salida,
          'Seed: venta de prueba', now() - interval '1 day');
    END IF;
    creados := creados + 1;
  END LOOP;

  RAISE NOTICE 'Seed completado: % productos creados, % existentes omitidos.', creados, omitidos;
END;
$$;

COMMIT;
