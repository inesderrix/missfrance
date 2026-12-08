import { Component, input, output } from '@angular/core';
import type { Candidate } from '../../../supabase.service';
import type { PlayerPrediction } from '../../shared/admin.models';

@Component({
  selector: 'app-admin-player-predictions',
  templateUrl: './admin-player-predictions.html',
  styleUrl: './admin-player-predictions.css',
})
export class AdminPlayerPredictions {
  readonly title = input.required<string>();
  readonly headingId = input.required<string>();
  readonly stageLabel = input.required<string>();
  readonly predictions = input.required<PlayerPrediction[]>();
  readonly candidates = input.required<Candidate[]>();
  readonly officialIds = input.required<number[]>();
  readonly isOpen = input.required<boolean>();
  readonly transitionVisible = input.required<boolean>();
  readonly transitionMessage = input.required<string>();
  readonly transitionLabel = input.required<string>();
  readonly saving = input.required<boolean>();
  readonly transition = output<void>();

  candidateForId(candidateId: number): Candidate | undefined {
    return this.candidates().find((candidate) => candidate.id === candidateId);
  }

  isCorrect(candidateId: number): boolean {
    return this.officialIds().includes(candidateId);
  }
}
