import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import {
  Compra,
  CompraRequest,
  Producto,
  ProductoRequest,
  ProductoResponseDto
} from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class SalesController {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:8080/api';

  getProductos(): Observable<Producto[]> {
    return this.http
      .get<ProductoResponseDto[]>(`${this.apiUrl}/productos`)
      .pipe(map((productos) => productos.map((producto) => this.toProducto(producto))));
  }

  crearProducto(payload: ProductoRequest): Observable<Producto[]> {
    return this.http
      .post<ProductoResponseDto | ProductoResponseDto[]>(
        `${this.apiUrl}/productos`,
        this.toBackendPayload(payload)
      )
      .pipe(map((response) => this.toProductoList(response)));
  }

  actualizarProducto(id: number, payload: ProductoRequest): Observable<Producto> {
    return this.http
      .put<ProductoResponseDto>(`${this.apiUrl}/productos/${id}`, this.toBackendPayload(payload))
      .pipe(map((producto) => this.toProducto(producto)));
  }

  eliminarProducto(id: number): Observable<void> {
    return this.http
      .delete(`${this.apiUrl}/productos/${id}`, { responseType: 'text' })
      .pipe(map(() => void 0));
  }

  registrarCompra(payload: CompraRequest): Observable<void> {
    const params = new HttpParams()
      .set('productoId', String(payload.productoId))
      .set('cantidad', String(payload.cantidad));

    return this.http.post<void>(`${this.apiUrl}/compras`, payload, { params });
  }

  getHistorialCompras(): Observable<Compra[]> {
    return this.http.get<Compra[]>(`${this.apiUrl}/compras/historial`);
  }

  private toProducto(producto: ProductoResponseDto): Producto {
    return {
      id: producto.id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio: producto.precio,
      stock: producto.stock ?? producto.cantidad ?? 0
    };
  }

  private toProductoList(response: ProductoResponseDto | ProductoResponseDto[]): Producto[] {
    const list = Array.isArray(response) ? response : [response];
    return list.map((producto) => this.toProducto(producto));
  }

  private toBackendPayload(payload: ProductoRequest): {
    nombre: string;
    descripcion: string;
    precio: number;
    stock: number;
    cantidad: number;
  } {
    return {
      nombre: payload.nombre,
      descripcion: payload.descripcion,
      precio: payload.precio,
      stock: payload.stock,
      cantidad: payload.stock
    };
  }
}
