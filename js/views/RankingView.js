// ランキング画面のHTML生成
import { getTopScores } from '../models/RankingModel.js';

const DIFF_LABEL  = { easy: 'EASY', normal: 'NORMAL', hard: 'HARD' };
const DIFF_COLOR  = { easy: '#39ff14', normal: '#00f5ff', hard: '#ff00ff' };

export function renderRanking(listEl) {
  const scores = getTopScores();
  listEl.innerHTML = '';

  if (scores.length === 0) {
    listEl.innerHTML = '<li class="no-records">— NO RECORDS YET —</li>';
    return;
  }

  scores.forEach((rec, i) => {
    const li        = document.createElement('li');
    li.className    = 'ranking-item';
    const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    const diffColor = DIFF_COLOR[rec.difficulty] || '#fff';

    li.innerHTML = `
      <span class="rank-num ${rankClass}">${i + 1}</span>
      <span class="rank-color-dot" style="background:${rec.colorHex};color:${rec.colorHex}"></span>
      <div class="rank-info">
        <span class="rank-score">${rec.score.toLocaleString()} pts</span>
        <span class="rank-meta">${rec.colorLabel} · <span style="color:${diffColor}">${DIFF_LABEL[rec.difficulty] || rec.difficulty}</span> · ${rec.date}</span>
      </div>
    `;
    listEl.appendChild(li);
  });
}
