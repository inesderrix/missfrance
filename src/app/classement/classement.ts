import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, OnDestroy, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageNavigation } from '../page-navigation/page-navigation';
import {
  Candidate,
  RankedCandidate,
  SupabaseService,
} from '../supabase.service';

@Component({
  selector: 'app-classement',
  imports: [PageNavigation, RouterLink],
  templateUrl: './classement.html',
  styleUrl: './classement.css',
})
export class Classement implements OnInit, OnDestroy {
  private readonly supabase = inject(SupabaseService);
  private readonly platformId = inject(PLATFORM_ID);
  private refreshTimer?: ReturnType<typeof setInterval>;
  readonly candidates = signal<Candidate[]>([]);
  readonly finalistIds = signal<number[]>([]);
  readonly rankingIds = signal<(number | null)[]>(Array(5).fill(null));
  readonly officialRanking = signal<RankedCandidate[]>([]);
  readonly salon = this.supabase.salon;
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly saveStatus = signal('');
  readonly saveError = signal('');
  readonly openRankIndex = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly resultsError = signal('');
  readonly hasRanking = computed(() => this.rankingIds().some((candidateId) => candidateId !== null));
  readonly selectedRankingCount = computed(
    () => this.rankingIds().filter((candidateId) => candidateId !== null).length,
  );
  readonly rankingLocked = computed(
    () =>
      this.salon()?.etape !== 'classement' ||
      this.salon()?.statut !== 'ouvert' ||
      this.officialRanking().length === 5,
  );
  async ngOnInit() {
    if (!isPlatformBrowser(this.platformId)) {
      this.loading.set(false);
      return;
    }

    const salon = this.supabase.salon();
    const joueur = this.supabase.joueur();
    if (!salon || !joueur) {
      this.errorMessage.set('Rejoins un salon pour préparer le classement final.');
      this.loading.set(false);
      return;
    }

    try {
      await this.supabase.refreshSalon(salon.id);
      const [candidates, finalists, ranking, officialRanking] = await Promise.all([
        this.supabase.getCandidates(),
        this.supabase.getOfficialTop5(salon.id),
        this.supabase.getRanking(joueur.id),
        this.supabase.getOfficialRanking(salon.id),
      ]);
      this.candidates.set(candidates);
      this.finalistIds.set(finalists.map(({ candidate_id }) => candidate_id));
      this.rankingIds.set(ranking);
      this.officialRanking.set(officialRanking);
      this.saveStatus.set(ranking.some((candidateId) => candidateId !== null) ? 'Classement enregistré.' : '');
    } catch (error) {
      console.error('Impossible de charger le classement final.', error);
      this.errorMessage.set('Impossible de charger le classement. Réessaie plus tard.');
    } finally {
      this.loading.set(false);
    }

    this.refreshTimer = setInterval(() => {
      void this.refreshStage();
    }, 5000);
  }

  ngOnDestroy() {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  rankLabel(rank: number): string {
    return [
      '',
      'Miss France',
      '1re dauphine',
      '2e dauphine',
      '3e dauphine',
      '4e dauphine',
    ][rank] ?? `${rank}e place`;
  }

  getCandidate(candidateId: number): Candidate | undefined {
    return this.candidates().find((candidate) => candidate.id === candidateId);
  }

  selectedCandidateForRank(rankIndex: number): Candidate | undefined {
    const candidateId = this.rankingIds()[rankIndex];
    return candidateId === null || candidateId === undefined
      ? undefined
      : this.getCandidate(candidateId);
  }

  getPhotoUrl(candidate: Candidate): string {
    const photoUrl = candidate.photo_url?.trim();
    if (photoUrl) {
      if (/^(https?:)?\/\//i.test(photoUrl) || photoUrl.startsWith('/')) return photoUrl;
      return `/img/${photoUrl.replace(/^img[\\/]/i, '')}`;
    }

    const regionSlug = candidate.region
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/^miss\s+/, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `/img/460x0_miss-${regionSlug}-2026.webp`;
  }

  isCorrectRank(candidateId: number, rank: number): boolean {
    return this.officialRanking().some(
      (result) => result.candidate_id === candidateId && result.rang === rank,
    );
  }

  finalists(): Candidate[] {
    return this.finalistIds()
      .map((candidateId) => this.getCandidate(candidateId))
      .filter((candidate): candidate is Candidate => candidate !== undefined);
  }

  isCandidateUsedElsewhere(candidateId: number, rankIndex: number): boolean {
    return this.rankingIds().some(
      (selectedId, index) => index !== rankIndex && selectedId === candidateId,
    );
  }

  isCandidateSelectedForRank(candidateId: number, rankIndex: number): boolean {
    return this.rankingIds()[rankIndex] === candidateId;
  }

  async selectRank(rankIndex: number, value: string) {
    if (rankIndex < 0 || rankIndex >= 5 || this.saving() || this.rankingLocked()) return;
    const previousRanking = [...this.rankingIds()];
    const candidateId = value === '' ? null : Number(value);

    if (candidateId !== null && candidateId === previousRanking[rankIndex]) {
      const updatedRanking = [...previousRanking];
      updatedRanking[rankIndex] = null;
      this.rankingIds.set(updatedRanking);
      this.openRankIndex.set(null);
      await this.persistRanking(updatedRanking, previousRanking);
      return;
    }

    if (
      candidateId !== null &&
      (!Number.isInteger(candidateId) ||
        !this.finalistIds().includes(candidateId) ||
        previousRanking.some((selectedId, index) => index !== rankIndex && selectedId === candidateId))
    ) {
      return;
    }

    const updatedRanking = [...previousRanking];
    updatedRanking[rankIndex] = candidateId;
    this.rankingIds.set(updatedRanking);
    this.openRankIndex.set(null);
    await this.persistRanking(updatedRanking, previousRanking);
  }

  toggleRankPicker(rankIndex: number) {
    if (this.saving() || this.rankingLocked()) return;
    this.openRankIndex.update((openIndex) => openIndex === rankIndex ? null : rankIndex);
  }

  private async persistRanking(
    candidateIds: (number | null)[],
    previousRanking: (number | null)[],
  ) {
    const joueur = this.supabase.joueur();
    if (!joueur) return;
    this.saving.set(true);
    this.saveStatus.set('Enregistrement…');
    this.saveError.set('');
    try {
      await this.supabase.saveRanking(joueur.id, candidateIds);
      this.saveStatus.set('Classement enregistré automatiquement.');
    } catch (error) {
      console.error('Impossible d’enregistrer le classement.', error);
      this.saveError.set('Ton classement n’a pas pu être enregistré. Réessaie.');
      this.rankingIds.set(previousRanking);
      this.saveStatus.set('');
    } finally {
      this.saving.set(false);
    }
  }

  private async refreshStage() {
    const salon = this.supabase.salon();
    if (!salon) return;
    try {
      await this.supabase.refreshSalon(salon.id);
      const [finalists, officialRanking] = await Promise.all([
        this.supabase.getOfficialTop5(salon.id),
        this.supabase.getOfficialRanking(salon.id),
      ]);
      this.finalistIds.set(finalists.map(({ candidate_id }) => candidate_id));
      this.officialRanking.set(officialRanking);
      this.resultsError.set('');
    } catch (error) {
      console.error('Impossible d’actualiser le classement final.', error);
      this.resultsError.set('Le classement final n’est pas disponible pour le moment.');
    }
  }

}
