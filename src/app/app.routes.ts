import { Routes } from '@angular/router';

export const routes: Routes = [
	{
		path: '',
		pathMatch: 'full',
		redirectTo: 'productos'
	},
	{
		path: 'productos',
		loadComponent: () => import('./views/products-crud/products-crud.view').then((m) => m.ProductsCrudView)
	},
	{
		path: 'ventas',
		loadComponent: () => import('./views/sales-history/sales-history.view').then((m) => m.SalesHistoryView)
	},
	{
		path: 'pos',
		loadComponent: () => import('./views/pos/pos.view').then((m) => m.PosView)
	},
	{
		path: '**',
		redirectTo: 'productos'
	}
];
