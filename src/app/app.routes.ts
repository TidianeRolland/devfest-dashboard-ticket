import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./components/ticket-price/ticket-price.component').then(m => m.TicketPriceComponent),
  },
];
