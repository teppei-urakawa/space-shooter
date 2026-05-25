// エントリポイント：各コンポーネントを組み立てて起動
import { HudView }          from './views/HudView.js';
import { ScreenManager }    from './views/ScreenManager.js';
import { GameController }   from './controllers/GameController.js';
import { ScreenController } from './controllers/ScreenController.js';

const canvas = document.getElementById('canvas-game');

const hudView       = new HudView();
const screenManager = new ScreenManager();
const gameController   = new GameController({ canvas, hudView, screenManager });
const screenController = new ScreenController({ screenManager, gameController }); // eslint-disable-line no-unused-vars
