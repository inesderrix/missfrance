import type { Candidate } from '../../supabase.service';

export interface PlayerPrediction {
  joueurId: string;
  pseudo: string;
  candidateIds: number[];
}

export interface PlayerRankPrediction {
  joueurId: string;
  pseudo: string;
  candidateIds: number[];
}

export interface AdminPlayerScore extends PlayerPrediction {
  top12Points: number;
  top5Points: number;
  dauphinePoints: number;
  missFrancePoints: number;
  total: number;
}

export type PendingAdminConfirmation =
  | { kind: 'publication'; candidate: Candidate; stage: 'top12' | 'top5' }
  | {
      kind: 'ranking';
      candidate: Candidate;
      rank: number;
      firstDauphine?: Candidate;
    };
