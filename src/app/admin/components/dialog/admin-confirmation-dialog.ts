import { Component, input, output } from '@angular/core';
import { PendingAdminConfirmation } from '../../shared/admin.models';

@Component({
  selector: 'app-admin-confirmation-dialog',
  templateUrl: './admin-confirmation-dialog.html',
})
export class AdminConfirmationDialog {
  readonly pending = input.required<PendingAdminConfirmation>();
  readonly saving = input.required<boolean>();
  readonly errorMessage = input.required<string>();
  readonly officialTop12Count = input.required<number>();
  readonly officialTop5Count = input.required<number>();
  readonly officialRankingCount = input.required<number>();
  readonly cancel = output<void>();
  readonly confirm = output<void>();

  rankingLabel(rank: number): string {
    return [
      '',
      'Miss France',
      '1re dauphine',
      '2e dauphine',
      '3e dauphine',
      '4e dauphine',
    ][rank] ?? `${rank}e place`;
  }
}
