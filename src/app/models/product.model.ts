export interface Producto {
  id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  stock: number;
}

export interface ProductoRequest {
  nombre: string;
  descripcion: string;
  precio: number;
  stock: number;
}

export interface ProductoResponseDto {
  id: number;
  nombre: string;
  descripcion?: string;
  precio: number;
  cantidad?: number;
  stock?: number;
}

export interface CompraRequest {
  productoId: number;
  cantidad: number;
}

export interface Compra {
  id: number;
  productoId: number;
  cantidadComprada: number;
  total: number;
  fecha: string;
}
