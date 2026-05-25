// エントリポイント：各コンポーネントを組み立てて起動
import { HudView }          from './views/HudView.js';
import { ScreenManager }    from './views/ScreenManager.js';
import { GameController }   from './controllers/GameController.js';
import { ScreenController } from './controllers/ScreenController.js';
import { SoundManager }     from './controllers/SoundManager.js';

const canvas = document.getElementById('canvas-game');

const soundManager   = new SoundManager();
const hudView        = new HudView();
const screenManager  = new ScreenManager();
const gameController = new GameController({ canvas, hudView, screenManager, soundManager });
// eslint-disable-next-line no-unused-vars
const screenController = new ScreenController({ screenManager, gameController, soundManager });

hudView.setupMuteButton(soundManager);
