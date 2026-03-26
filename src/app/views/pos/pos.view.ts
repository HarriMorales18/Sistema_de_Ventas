import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SalesController } from '../../controllers/sales.controller';
import { CompraRequest, Producto } from '../../models/product.model';

@Component({
  selector: 'app-pos-view',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './pos.view.html',
  styleUrl: './pos.view.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PosView {
  private readonly salesController = inject(SalesController);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly productos = signal<Producto[]>([]);
  protected readonly loading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  protected readonly selectedProductId = signal<number | null>(null);
  protected readonly selectedCantidad = signal(1);

  protected readonly posForm = this.fb.nonNullable.group({
    productoId: [0, [Validators.required, Validators.min(1)]],
    cantidad: [1, [Validators.required, Validators.min(1)]]
  });

  protected readonly selectedProducto = computed(() => {
    const id = this.selectedProductId();
    if (id === null) {
      return null;
    }
    return this.productos().find((producto) => producto.id === id) ?? null;
  });

  protected readonly total = computed(() => {
    const producto = this.selectedProducto();
    if (!producto) {
      return 0;
    }
    return producto.precio * this.selectedCantidad();
  });

  constructor() {
    this.loadProductos();

    this.posForm.controls.productoId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const numericValue = Number(value);
        this.selectedProductId.set(numericValue > 0 ? numericValue : null);
      });

    this.posForm.controls.cantidad.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        const numericValue = Number(value);
        this.selectedCantidad.set(numericValue > 0 ? numericValue : 1);
      });
  }

  protected loadProductos(): void {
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
        error: () => this.error.set('No se pudo cargar el catalogo para POS.')
      });
  }

  protected registrarVenta(): void {
    if (this.posForm.invalid || this.submitting()) {
      this.posForm.markAllAsTouched();
      return;
    }

    const rawPayload = this.posForm.getRawValue();
    const payload: CompraRequest = {
      productoId: Math.trunc(Number(rawPayload.productoId)),
      cantidad: Math.trunc(Number(rawPayload.cantidad))
    };
    this.submitting.set(true);
    this.error.set('');
    this.success.set('');

    this.salesController
      .registrarCompra(payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          this.success.set(`Venta registrada. Total: $${Math.trunc(this.total())}`);
          this.posForm.patchValue({ cantidad: 1 });
          this.selectedCantidad.set(1);
          this.loadProductos();
        },
        error: () => this.error.set('No se pudo registrar la compra.')
      });
  }
}
