// HUD（スコア・レベル・ライフ・パワーアップ・ミュート）の表示管理

export class HudView {
  constructor() {
    this._score    = document.getElementById('hud-score');
    this._level    = document.getElementById('hud-level');
    this._life     = document.getElementById('hud-life');
    this._powerups = document.getElementById('hud-powerups');
    this._muteBtn  = document.getElementById('btn-mute');
  }

  setupMuteButton(soundManager) {
    this._muteBtn.addEventListener('click', () => {
      const muted = soundManager.toggleMute();
      this._muteBtn.textContent = muted ? '🔇' : '🔊';
    });
  }

  updateHUD(score, level, lives) {
    this._score.textContent = score.toLocaleString();
    this._level.textContent = level;
    this._life.textContent  = '❤️'.repeat(Math.max(0, lives));
  }

  updatePowerupHUD(activeItems) {
    const active = [];
    if (activeItems.twin   > 0) active.push({ label: 'TWIN',   color: '#00f5ff', t: activeItems.twin   });
    if (activeItems.spread > 0) active.push({ label: 'SPREAD', color: '#ff00ff', t: activeItems.spread });
    if (activeItems.rapid  > 0) active.push({ label: 'RAPID',  color: '#39ff14', t: activeItems.rapid  });
    if (activeItems.shield)     active.push({ label: 'SHIELD', color: '#ffd700', t: -1 });
    if (activeItems.laser  > 0) active.push({ label: 'LASER',  color: '#ff1155', t: activeItems.laser  });
    if (activeItems.freeze > 0) active.push({ label: 'FREEZE', color: '#88eeff', t: activeItems.freeze });

    this._powerups.innerHTML = active.map(p => {
      const sec = p.t > 0 ? Math.ceil(p.t / 60) + 's' : '★';
      return `<span class="powerup-badge" style="color:${p.color};border-color:${p.color};box-shadow:0 0 8px ${p.color}">${p.label} ${sec}</span>`;
    }).join('');
  }
}
