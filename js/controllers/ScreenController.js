// 画面遷移・ボタンイベント管理
import { SHIP_COLORS }    from '../data/ships.js';
import { drawPlayerShip } from '../views/DrawUtils.js';
import { renderRanking }  from '../views/RankingView.js';

export class ScreenController {
  constructor({ screenManager, gameController, soundManager }) {
    this.screenManager  = screenManager;
    this.gameController = gameController;
    this.soundManager   = soundManager;

    this._previewCanvas = document.getElementById('canvas-preview');
    this._previewCtx    = this._previewCanvas.getContext('2d');
    this._previewAnimId = null;

    this._buildColorGrid();
    this._setupDifficultyButtons();
    this._bindButtons();

    screenManager.show('title');
  }

  _buildColorGrid() {
    const grid = document.getElementById('color-grid');
    SHIP_COLORS.forEach((col, i) => {
      const chip      = document.createElement('div');
      chip.className  = 'color-chip' + (i === 0 ? ' selected' : '');
      chip.innerHTML  = `
        <span class="color-dot" style="background:${col.hex};color:${col.hex};box-shadow:0 0 12px ${col.glow}"></span>
        <span>${col.label}</span>
      `;
      chip.addEventListener('click', () => {
        document.querySelectorAll('.color-chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        this.gameController.selectedColor = col;
        this._updatePreviewColor();
      });
      grid.appendChild(chip);
    });
  }

  _updatePreviewColor() {
    if (this._previewAnimId) cancelAnimationFrame(this._previewAnimId);
    const loop = () => {
      this._previewCtx.clearRect(0, 0, 120, 140);
      const col = this.gameController.selectedColor;
      drawPlayerShip(this._previewCtx, 60, 65, col.hex, col.glow, 1.2);
      this._previewAnimId = requestAnimationFrame(loop);
    };
    loop();
  }

  _setupDifficultyButtons() {
    document.querySelectorAll('.btn-difficulty').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.btn-difficulty').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.gameController.selectedDiff = btn.dataset.diff;
      });
    });
  }

  _bindButtons() {
    const sm = this.screenManager;
    const gc = this.gameController;

    document.getElementById('btn-start').addEventListener('click', () => {
      this.soundManager.startBgm('title');
      sm.show('color');
      this._updatePreviewColor();
    });

    document.getElementById('btn-color-next').addEventListener('click', () => sm.show('difficulty'));

    document.getElementById('btn-diff-start').addEventListener('click', () => gc.startGame());

    document.getElementById('btn-view-ranking').addEventListener('click', () => {
      document.getElementById('game-overlay').style.display = 'none';
      renderRanking(document.getElementById('ranking-list'));
      sm.show('ranking');
    });

    document.getElementById('btn-retry').addEventListener('click', () => gc.startGame());

    document.getElementById('btn-title-from-gameover').addEventListener('click', () => {
      document.getElementById('game-overlay').style.display = 'none';
      this.soundManager.startBgm('title');
      sm.show('title');
    });

    document.getElementById('btn-pause-to-title').addEventListener('click', () => {
      const s = gc.state;
      s.paused      = false;
      s.gameRunning = false;
      document.getElementById('pause-overlay').style.display = 'none';
      document.getElementById('btn-pause').textContent = '⏸';
      this.soundManager.startBgm('title');
      sm.show('title');
    });

    document.getElementById('btn-ranking-back').addEventListener('click', () => {
      this.soundManager.startBgm('title');
      sm.show('title');
    });

    document.getElementById('btn-ranking-title').addEventListener('click', () => {
      renderRanking(document.getElementById('ranking-list'));
      sm.show('ranking');
    });
  }
}
