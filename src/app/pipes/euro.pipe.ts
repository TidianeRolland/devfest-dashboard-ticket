import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'euro',
  standalone: true,
  pure: true,
})
export class EuroPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value == null || Number.isNaN(value as number)) {
      return '--';
    }
    const n = Number(value);
    return `${n.toFixed(2)} €`;
  }
}
