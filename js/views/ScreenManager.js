// 画面切り替え管理

export class ScreenManager {
  constructor() {
    this._screens = {
      title:      document.getElementById('screen-title'),
      color:      document.getElementById('screen-color'),
      difficulty: document.getElementById('screen-difficulty'),
      game:       document.getElementById('screen-game'),
      ranking:    document.getElementById('screen-ranking'),
    };
  }

  show(name) {
    Object.values(this._screens).forEach(s => s.classList.remove('active'));
    this._screens[name].classList.add('active');
  }
}
