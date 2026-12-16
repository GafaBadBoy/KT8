const id = value => document.getElementById(value);
const codes = { ArrowRight: 'right', KeyD: 'right', ArrowLeft: 'left', KeyA: 'left',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };

function registerTouch(field, play) {
  let start;
  field.addEventListener('touchstart', event => {
    start = !event.target.closest('button') && event.touches.length === 1 ? event.touches[0] : undefined;
  }, { passive: true });
  field.addEventListener('touchcancel', () => { start = undefined; });
  field.addEventListener('touchend', event => {
    const initial = start;
    start = undefined;
    const end = initial && [...event.changedTouches].find(touch => touch.identifier === initial.identifier);
    if (!end) return;
    const dx = end.clientX - initial.clientX;
    const dy = end.clientY - initial.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
    let direction;
    if (Math.abs(dy) > Math.abs(dx)) direction = dy < 0 ? 'up' : 'down';
    else direction = dx < 0 ? 'left' : 'right';
    play(direction);
  }, { passive: true });
}

export class GameUI {
  constructor(model, cache) {
    this.model = model;
    this.cache = cache;
    this.field = id('board');
    const fragment = document.createDocumentFragment();
    this.cells = this.model.board.map(row => row.map(() => {
      const tile = document.createElement('div');
      fragment.appendChild(tile);
      return tile;
    }));
    this.field.prepend(fragment);
    this.best = Math.max(cache.getBestScore(), model.score);

    const reset = () => { this.cache.clearGameState(); model.reset(); this.show(); };
    const undo = () => { if (model.undo()) this.record(); };
    id('restart').onclick = id('retry').onclick = reset;
    id('undo').onclick = id('undo-lost').onclick = undo;
    id('continue').onclick = () => { model.continueGame(); this.record(); };
    id('gain').onanimationend = event => { event.target.hidden = true; };
    const play = direction => {
      const result = model.move(direction);
      if (result.moved) this.record(result);
    };
    document.addEventListener('keydown', event => {
      if (event.altKey) return;
      const undoShortcut = (event.ctrlKey || event.metaKey) && event.code === 'KeyZ';
      const move = !event.ctrlKey && !event.metaKey && codes[event.code];
      if (!undoShortcut && !move) return;
      event.preventDefault();
      if (undoShortcut) undo();
      else play(move);
    });
    registerTouch(this.field, play);
    this.show();
  }

  record(result) {
    this.best = Math.max(this.best, this.model.score, this.cache.getBestScore());
    this.cache.saveBestScore(this.best);
    this.cache.saveGameState(this.model.serialize());
    this.show(result);
  }

  show(result = {}) {
    const { board, history, score, status } = this.model;
    const totals = Array(board.length).fill(0);
    board.forEach((row, r) => row.forEach((value, c) => {
      const tile = this.cells[r][c];
      tile.textContent = value === 0 ? '' : value;
      tile.className = 'cell tile-' + (value > 2048 ? 'super' : value);
      if (value >= 16) totals[c] += 1;
    }));
    id('objective').textContent = 'Столбец: ' + Math.max(...totals) + ' плиток из ' + totals.length;
    id('score').textContent = score;
    id('best').textContent = this.best;
    id('undo').disabled = !history.length;
    id('undo').textContent = 'Отменить ход (' + history.length + ')';
    this.decorate(result);
    this.overlay(status, score, history.length);
  }

  decorate({ spawned, gainedScore }) {
    if (spawned) {
      const fresh = this.cells[spawned.row][spawned.col];
      void fresh.offsetHeight;
      fresh.classList.add('tile-new');
    }
    const point = id('gain');
    point.hidden = true;
    if (gainedScore > 0) {
      point.textContent = '+' + gainedScore;
      void point.offsetHeight;
      point.hidden = false;
    }
  }

  overlay(status, score, undoCount) {
    const layer = id('overlay');
    const previous = layer.hidden;
    layer.hidden = status === 'playing';
    if (layer.hidden) {
      if (!previous) this.field.focus({ preventScroll: true });
      return;
    }
    const victory = status === 'won';
    id('outcome').textContent = victory ? 'Победа! Вы собрали 2048' : 'Игра окончена';
    id('result').textContent = score + ' очков';
    id('retry').textContent = victory ? 'Начать заново' : 'Попробовать снова';
    id('continue').hidden = !victory;
    id('undo-lost').hidden = victory || !undoCount;
    if (previous) id(victory ? 'continue' : 'retry').focus({ preventScroll: true });
  }
}
