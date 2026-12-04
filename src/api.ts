import type {Categoria, Movimiento, ProductoVista, TipoMovimiento} from './types';

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.error || 'No se pudo completar la solicitud.');
  }
  return response.json() as Promise<T>;
}

export const api = {
  inventario: () => request<{
    productos: ProductoVista[];
    categorias: Categoria[];
    totalMovimientos: number;
  }>('/inventario'),
  movimientos: () => request<Movimiento[]>('/movimientos'),
  crearProducto: (producto: {
    nombre: string;
    categoria_id: number;
    precio: number;
    stock_minimo: number;
  }) => request<{id: number}>('/productos', producto),
  registrarMovimiento: (movimiento: {
    producto_id: number;
    tipo: TipoMovimiento;
    cantidad: number;
    nota: string | null;
  }) => request<Movimiento>('/movimientos', movimiento),
};
