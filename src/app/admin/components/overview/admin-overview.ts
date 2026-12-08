import { Component, input } from '@angular/core';
import { RankedCandidate, RoomPlayer, Salon } from '../../../supabase.service';

@Component({
  selector: 'app-admin-overview',
  templateUrl: './admin-overview.html',
  styleUrl: './admin-overview.css',
})
export class AdminOverview {
  readonly salon = input.required<Salon>();
  readonly roomPlayers = input.required<RoomPlayer[]>();
  readonly playersError = input.required<string>();
  readonly officialIds = input.required<number[]>();
  readonly officialTop5Ids = input.required<number[]>();
  readonly officialRanking = input.required<RankedCandidate[]>();
  readonly predictionsLocked = input.required<boolean>();

  top5Validated(): boolean {
    return this.officialTop5Ids().length === 5;
  }

  rankingValidated(): boolean {
    return this.officialRanking().length === 5;
  }
}
