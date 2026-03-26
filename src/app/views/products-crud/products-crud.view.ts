import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SalesController } from '../../controllers/sales.controller';
import { Producto, ProductoRequest } from '../../models/product.model';

@Component({
  selector: 'app-products-crud-view',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './products-crud.view.html',
  styleUrl: './products-crud.view.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductsCrudView {
  private readonly salesController = inject(SalesController);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly productos = signal<Producto[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly editingId = signal<number | null>(null);

  private readonly integerValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const value = Number(control.value);
    return Number.isInteger(value) ? null : { integer: true };
  };

  protected readonly productForm = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(80)]],
    descripcion: ['', [Validators.maxLength(200)]],
    precio: [1, [Validators.required, Validators.min(1), this.integerValidator]],
    stock: [1, [Validators.required, Validators.min(1), this.integerValidator]]
  });

  constructor() {
    this.loadProductos();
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
        error: () => this.error.set('No se pudieron cargar los productos.')
      });
  }

  protected submitProducto(): void {
    if (this.productForm.invalid || this.saving()) {
      this.productForm.markAllAsTouched();
      return;
    }

    const rawPayload = this.productForm.getRawValue();
    const payload: ProductoRequest = {
      nombre: rawPayload.nombre,
      descripcion: rawPayload.descripcion,
      precio: Math.trunc(Number(rawPayload.precio)),
      stock: Math.trunc(Number(rawPayload.stock))
    };
    const editingId = this.editingId();

    this.saving.set(true);
    this.error.set('');

    if (editingId === null) {
      this.salesController
        .crearProducto(payload)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => this.saving.set(false))
        )
        .subscribe({
          next: () => {
            this.cancelEdit();
            this.loadProductos();
          },
          error: (error) => this.error.set(this.getErrorMessage(error, 'No se pudo crear el producto.'))
        });
      return;
    }

    this.salesController
      .actualizarProducto(editingId, payload)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: () => {
          this.cancelEdit();
          this.loadProductos();
        },
        error: (error) => this.error.set(this.getErrorMessage(error, 'No se pudo actualizar el producto.'))
      });
  }

  protected editProducto(producto: Producto): void {
    this.editingId.set(producto.id);
    this.productForm.setValue({
      nombre: producto.nombre,
      descripcion: producto.descripcion ?? '',
      precio: producto.precio,
      stock: producto.stock
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.productForm.reset({
      nombre: '',
      descripcion: '',
      precio: 1,
      stock: 1
    });
  }

  protected deleteProducto(id: number): void {
    this.error.set('');

    this.salesController
      .eliminarProducto(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.productos.update((productos) => productos.filter((producto) => producto.id !== id));
          if (this.editingId() === id) {
            this.cancelEdit();
          }
        },
        error: (error) => this.error.set(this.getErrorMessage(error, 'No se pudo eliminar el producto.'))
      });
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return fallback;
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.error && typeof error.error.message === 'string') {
      return error.error.message;
    }

    return `${fallback} (HTTP ${error.status || 'desconocido'})`;
  }
}
