// ランキングデータ管理（LocalStorage）
import { SHIP_COLORS } from '../data/ships.js';

const RANKING_KEY = 'galactic_striker_ranking';
const MAX_RECORDS = 10;

export function saveScore(score, colorId, difficulty) {
  const records = getTopScores();
  const date    = new Date().toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' });
  const color   = SHIP_COLORS.find(c => c.id === colorId);
  records.push({
    score,
    colorId,
    colorHex:   color ? color.hex   : '#00f5ff',
    colorLabel: color ? color.label : colorId.toUpperCase(),
    difficulty,
    date,
  });
  records.sort((a, b) => b.score - a.score);
  const top = records.slice(0, MAX_RECORDS);
  localStorage.setItem(RANKING_KEY, JSON.stringify(top));
  return top;
}

export function getTopScores() {
  try {
    return JSON.parse(localStorage.getItem(RANKING_KEY)) || [];
  } catch {
    return [];
  }
}
