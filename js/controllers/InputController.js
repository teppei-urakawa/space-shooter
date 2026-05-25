// マウス・タッチ入力の処理

export class InputController {
  constructor(canvas, { onMove, onDown, onUp }) {
    canvas.addEventListener('mousedown', () => onDown());
    canvas.addEventListener('mouseup',    () => onUp());
    canvas.addEventListener('mouseleave', () => onUp());

    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      onMove(e.clientX - rect.left);
    });

    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      onMove(e.touches[0].clientX - rect.left);
      onDown();
    }, { passive: false });

    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      onMove(e.touches[0].clientX - rect.left);
    }, { passive: false });

    canvas.addEventListener('touchend', () => onUp());
  }
}
