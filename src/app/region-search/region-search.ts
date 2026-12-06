import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-region-search',
  templateUrl: './region-search.html',
  styleUrl: './region-search.css',
})
export class RegionSearch {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly placeholder = input('Ex. Bretagne');
  readonly value = input('');
  readonly valueChange = output<string>();

  clearSearch(input: HTMLInputElement) {
    this.valueChange.emit('');
    input.value = '';
    input.focus();
  }
}
