import {
  RankedCandidate,
  RoomPlayer,
  RoomRankPrediction,
  RoomTop12Prediction,
  getRankingPoints,
} from '../../supabase.service';
import { AdminPlayerScore, PlayerPrediction, PlayerRankPrediction } from './admin.models';

export function groupUnrankedPredictions(
  players: RoomPlayer[],
  predictions: RoomTop12Prediction[],
): PlayerPrediction[] {
  const grouped = new Map<string, PlayerPrediction>();

  for (const player of players) {
    grouped.set(player.id, {
      joueurId: player.id,
      pseudo: player.pseudo,
      candidateIds: [],
    });
  }

  for (const prediction of predictions) {
    const player = grouped.get(prediction.joueur_id) ?? {
      joueurId: prediction.joueur_id,
      pseudo: prediction.pseudo,
      candidateIds: [],
    };
    player.candidateIds.push(prediction.candidate_id);
    grouped.set(prediction.joueur_id, player);
  }

  return [...grouped.values()];
}

export function groupRankedPredictions(
  players: RoomPlayer[],
  predictions: RoomRankPrediction[],
): PlayerRankPrediction[] {
  const grouped = new Map<string, PlayerRankPrediction>();

  for (const player of players) {
    grouped.set(player.id, {
      joueurId: player.id,
      pseudo: player.pseudo,
      candidateIds: [],
    });
  }

  for (const prediction of predictions) {
    const player = grouped.get(prediction.joueur_id);
    if (player) player.candidateIds[prediction.rang - 1] = prediction.candidate_id;
  }

  return [...grouped.values()];
}

export function calculateAdminScoreboard(
  top12Predictions: PlayerPrediction[],
  top5Predictions: PlayerPrediction[],
  rankingPredictions: PlayerRankPrediction[],
  officialTop12Ids: number[],
  officialTop5Ids: number[],
  officialRanking: RankedCandidate[],
): AdminPlayerScore[] {
  const officialTop12 = new Set(officialTop12Ids);
  const officialTop5 = new Set(officialTop5Ids);
  const top5ByPlayer = new Map(
    top5Predictions.map((player) => [player.joueurId, player.candidateIds]),
  );
  const rankingByPlayer = new Map(
    rankingPredictions.map((player) => [player.joueurId, player.candidateIds]),
  );

  return top12Predictions
    .map((player) => {
      const top12Points = player.candidateIds.filter((id) => officialTop12.has(id)).length;
      const top5Points = (top5ByPlayer.get(player.joueurId) ?? [])
        .filter((id) => officialTop5.has(id)).length;
      const rankedCandidates = rankingByPlayer.get(player.joueurId) ?? [];
      const { dauphinePoints, missFrancePoints } = getRankingPoints(
        rankedCandidates,
        officialRanking,
      );

      return {
        ...player,
        top12Points,
        top5Points,
        dauphinePoints,
        missFrancePoints,
        total: top12Points + top5Points + dauphinePoints + missFrancePoints,
      };
    })
    .sort((a, b) => b.total - a.total || a.pseudo.localeCompare(b.pseudo, 'fr'));
}
