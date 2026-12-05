# Tienda La Esquina

Aplicación web para controlar el inventario y los movimientos de mercancía de una tienda de barrio. Permite consultar las unidades disponibles de cada producto a partir de las entradas y salidas registradas y detectar a tiempo qué productos tienen stock bajo.

## Ventanas de la aplicación

1. **Inventario**: muestra el total de productos, cuántos tienen stock bajo y el total de movimientos registrados. Incluye buscador por nombre, filtro por categoría y los productos con precio en pesos colombianos, stock actual, stock mínimo, faltantes para el mínimo y estado (`Stock bajo` u `OK`), tanto en escritorio como en móvil. Los faltantes se calculan como `max(stock_minimo - stock_actual, 0)` y se actualizan después de registrar movimientos. Al alcanzar exactamente el mínimo, los faltantes son `0` y el estado sigue siendo `Stock bajo`.
2. **Nuevo producto**: formulario para crear un producto con nombre, categoría, precio de venta y stock mínimo. Todo producto nuevo inicia con stock `0`, ya que el inventario solo cambia mediante movimientos.
3. **Movimientos**: formulario para registrar una **Entrada** o una **Salida** indicando producto, cantidad entera mayor que cero y una nota opcional, acompañado del historial ordenado del movimiento más reciente al más antiguo. Si una salida supera el stock disponible, la base de datos la rechaza y se muestra el aviso debajo del formulario.

El botón de luna o sol en la parte superior derecha permite alternar entre tema claro y oscuro. El tema se aplica a todas las ventanas y se conserva al navegar entre ellas. Puedes activarlo con el teclado; cambiar de tema conserva los filtros y los formularios en curso.

## Cómo ejecutar el proyecto

Requisitos: Node.js 22.12 o superior y Docker con Compose v2.

```bash
cp .env.example .env
docker compose up -d --wait
npm install
npm run dev
```

Abre `http://localhost:3000`. Un servidor Express atiende la API y sirve la interfaz con Vite durante el desarrollo. Solo el servidor se conecta a PostgreSQL; las credenciales no se incluyen en el navegador.

En el primer arranque, [db/init.sql](db/init.sql) crea las tablas, la vista `vista_productos`, el trigger de stock y cinco categorías iniciales. No se crean productos ni movimientos de ejemplo. Una salida sin existencias se rechaza de forma atómica; el bloqueo de la fila del producto evita que dos salidas simultáneas gasten el mismo stock.

## Productos de prueba

Con la base levantada y las dependencias instaladas, ejecuta:

```bash
npm run db:seed
```

El seed usa la conexión definida en `.env` y carga [db/seed.sql](db/seed.sql). En una base nueva crea 20 productos en las cinco categorías y 36 movimientos de compra y venta. Incluye 7 productos con stock bajo (2 agotados) y productos con existencias suficientes para probar los filtros, las alertas y el historial. Los precios son valores ficticios en pesos colombianos.

Puedes repetir el comando: omite los productos que ya existan con el mismo nombre y categoría, sin cambiar sus precios, agregarles movimientos ni reponer sus existencias. Los productos nuevos comienzan con stock cero y reciben existencias mediante movimientos, respetando el trigger. El seed se ejecuta en una transacción y no se carga automáticamente al arrancar Compose.

## Configuración local

El servidor y Compose leen `.env`. Los valores de `.env.example` permiten arrancar sin cambios:

| Variable | Valor predeterminado | Uso |
| --- | --- | --- |
| `POSTGRES_USER` | `tienda` | Usuario de PostgreSQL |
| `POSTGRES_PASSWORD` | `tienda_local` | Contraseña local |
| `POSTGRES_DB` | `tienda_la_esquina` | Nombre de la base |
| `POSTGRES_PORT` | `5432` | Puerto publicado en el equipo |
| `PGHOST` | `127.0.0.1` | Host al que se conecta el servidor |
| `PORT` | `3000` | Puerto de la aplicación |
| `DATABASE_URL` | Sin definir | Cadena de conexión alternativa; tiene prioridad sobre las variables de PostgreSQL |

Los puertos de la aplicación y de PostgreSQL se enlazan a la interfaz local. Si el puerto `5432` está ocupado, cambia `POSTGRES_PORT` en `.env` antes de levantar Compose. No uses el prefijo `VITE_` para credenciales.

Para abrir `psql` dentro del contenedor:

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Puedes administrar las categorías desde `psql`, por ejemplo: `INSERT INTO categorias (nombre) VALUES ('Panadería');`.

`docker compose down` detiene la base conservando los datos en el volumen `postgres_data`. El script de inicialización solo se ejecuta con un volumen vacío; cambiar `.env` no modifica los usuarios ni contraseñas de un volumen existente. Este comportamiento corresponde a la [imagen oficial de PostgreSQL](https://hub.docker.com/_/postgres).

## Compilación y comprobaciones

Para ejecutar la versión compilada con la misma API:

```bash
npm run build
npm start
```

La salida de la interfaz queda en `dist/` y el servidor en `build/`. El despliegue requiere un proceso Node.js con acceso a PostgreSQL; servir únicamente `dist/` no incluye la API. `npm run preview` solo previsualiza los archivos de la interfaz.

```bash
npm run lint
TEST_DATABASE_URL=postgresql://tienda:tienda_local@127.0.0.1:5432/tienda_la_esquina npm run test:integration
```

Las pruebas de integración requieren PostgreSQL disponible. Crean y eliminan un esquema aislado en la base indicada, y comprueban validaciones, entradas, salidas, rechazo por falta de stock y salidas concurrentes. Ajusta la URL si cambias las credenciales o el puerto.

## Datos anteriores de Supabase

La configuración local crea una base nueva. Los datos del proyecto de Supabase no se copian automáticamente. El esquema local conserva los nombres y campos usados por la aplicación, pero antes de importar datos existentes hay que revisar su esquema real y evitar que el trigger vuelva a contabilizar movimientos históricos sobre un stock ya calculado.

## Gobernanza y solicitudes de cambio

Cada issue de `lvbernal/tienda-la-esquina-2` representa una solicitud de cambio. La [plantilla de issue](.github/ISSUE_TEMPLATE/solicitud-cambio.md) establece tipo y prioridad, problema, cambio solicitado, alcance, criterios de aceptación, validación, impacto y referencias. La [plantilla de pull request](.github/pull_request_template.md) vincula el cambio con su issue y documenta la evidencia de validación.

Los skills del proyecto están versionados en `.agents/skills/`:

| Skill | Uso |
| --- | --- |
| [crear-solicitud-cambio](.agents/skills/crear-solicitud-cambio/SKILL.md) | Ayuda a concretar el cambio, busca duplicados y publica el issue con la estructura estándar. |
| [trabajar-issue](.agents/skills/trabajar-issue/SKILL.md) | Lee un issue, crea una rama local desde `origin/main`, implementa, valida, hace commit y push, y abre un PR a `main`. |

Ejemplos de invocación en Codex:

```text
Usa $crear-solicitud-cambio para definir y publicar un issue que permita editar el precio de un producto.
Usa $trabajar-issue para implementar el issue #42 y abrir su pull request a main.
```

Para publicar se necesita acceso al repositorio mediante el conector GitHub o GitHub CLI (`gh auth login`). El segundo flujo requiere además acceso Git de lectura y escritura a `origin`. Usa ramas `issue/<numero>-<descripcion>` y enlaza el PR mediante `Closes #<numero>`; conserva el trabajo local existente y comprueba si hay una implementación previa antes de crear otra. Si solo necesitas redactar o preparar cambios, indica ese límite al invocar el skill.

El flujo termina al abrir el PR; su revisión e integración en `main` quedan a cargo del equipo. Las plantillas estarán disponibles en GitHub cuando estos archivos se publiquen en el repositorio.
