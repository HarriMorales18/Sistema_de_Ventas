import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SalesController } from '../../controllers/sales.controller';
import { Compra, Producto } from '../../models/product.model';

interface HistorialConProducto extends Compra {
  nombreProducto: string;
}

@Component({
  selector: 'app-sales-history-view',
  imports: [CommonModule],
  templateUrl: './sales-history.view.html',
  styleUrl: './sales-history.view.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SalesHistoryView {
  private readonly salesController = inject(SalesController);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly compras = signal<Compra[]>([]);
  protected readonly productos = signal<Producto[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected readonly historial = computed<HistorialConProducto[]>(() => {
    const productos = this.productos();
    const productosMap = new Map(productos.map((producto) => [producto.id, producto.nombre]));
    return this.compras().map((compra) => ({
      ...compra,
      nombreProducto: productosMap.get(compra.productoId) ?? `Producto #${compra.productoId}`
    }));
  });

  constructor() {
    this.loadData();
  }

  protected loadData(): void {
    this.loading.set(true);
    this.error.set('');

    this.salesController
      .getProductos()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: (productos) => this.productos.set(productos),
        error: () => this.error.set('No se pudo cargar la lista de productos para el historial.')
      });

    this.salesController
      .getHistorialCompras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (compras) => this.compras.set(compras),
        error: () => this.error.set('No se pudo cargar el historial de ventas.')
      });
  }
}
