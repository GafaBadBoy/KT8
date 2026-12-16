const DIRECTIONS = ['left', 'right', 'up', 'down'];
const noMove = () => ({ moved: false, gainedScore: 0, spawned: null });

export class Game2048 {
  constructor(size = 4, maxHistory = 10, random = Math.random) {
    this.size = size;
    this.maxHistory = maxHistory;
    this.random = random;
    this.reset();
  }

  emptyBoard() {
    return Array.from({ length: this.size }, () => Array(this.size).fill(0));
  }

  reset() {
    this.board = this.emptyBoard();
    this.score = 0;
    this.status = 'playing';
    this.keepPlaying = false;
    this.history = [];
    this.spawnTile();
    this.spawnTile();
  }

  spawnTile() {
    const available = [];
    this.board.forEach((line, row) => line.forEach((value, col) => {
      if (value === 0) available.push({ row, col });
    }));
    if (!available.length) return null;
    const { row, col } = available[Math.floor(this.random() * available.length)];
    const value = this.random() < 0.9 ? 2 : 4;
    this.board[row][col] = value;
    return { row, col, value };
  }

  transform(direction) {
    const vertical = ['up', 'down'].includes(direction);
    const backwards = ['right', 'down'].includes(direction);
    const transpose = board => board[0].map((_, col) => board.map(line => line[col]));
    const lanes = vertical ? transpose(this.board) : this.board;
    let gainedScore = 0;
    const changed = lanes.map(line => {
      const positions = backwards ? [...line].reverse() : line;
      const result = this.slideAndMergeRow(positions);
      gainedScore += result.gained;
      return backwards ? result.row.reverse() : result.row;
    });
    return { board: vertical ? transpose(changed) : changed, gainedScore };
  }

  slideAndMergeRow(row) {
    const input = row.filter(tile => tile > 0);
    const result = [];
    let gained = 0;
    while (input.length) {
      const current = input.shift();
      if (current === input[0]) {
        input.shift();
        result.push(current * 2);
        gained += current * 2;
      } else {
        result.push(current);
      }
    }
    return { row: [...result, ...Array(this.size - result.length).fill(0)], gained };
  }

  preview(direction) {
    if (this.status !== 'playing' || !DIRECTIONS.includes(direction)) return null;
    const { board, gainedScore } = this.transform(direction);
    const moved = board.some((row, y) => row.some((value, x) => value !== this.board[y][x]));
    return { board, gainedScore, moved };
  }

  move(direction) {
    const result = this.preview(direction);
    if (!result?.moved) return noMove();
    this.history.push(this.serialize());
    if (this.history.length > this.maxHistory) this.history.shift();
    this.board = result.board;
    this.score += result.gainedScore;
    const spawned = this.spawnTile();
    this.updateStatus();
    return { moved: true, gainedScore: result.gainedScore, spawned };
  }

  hasAvailableMoves() {
    return this.board.some((line, row) => line.some((value, col) =>
      value === 0 || value === line[col + 1] || value === this.board[row + 1]?.[col]
    ));
  }

  updateStatus() {
    if (!this.keepPlaying && this.board.some(row => row.some(tile => tile >= 2048))) {
      this.status = 'won';
    } else {
      this.status = this.hasAvailableMoves() ? 'playing' : 'lost';
    }
    return this.status;
  }

  continueGame() {
    if (this.status === 'won') {
      this.keepPlaying = true;
      this.updateStatus();
    }
    return this.status;
  }

  undo() {
    const previous = this.history.pop();
    if (!previous) return false;
    this.board = previous.board;
    this.score = previous.score;
    this.keepPlaying = previous.keepPlaying;
    this.status = 'playing';
    return true;
  }

  serialize() {
    return {
      board: this.board.map(row => [...row]),
      score: this.score,
      status: this.status,
      keepPlaying: this.keepPlaying
    };
  }

  restore(snapshot) {
    const { board, score = 0, keepPlaying = false } = snapshot ?? {};
    if (!Array.isArray(board) || board.length !== this.size || !board.every(row =>
      Array.isArray(row) && row.length === this.size && row.every(tile => Number.isSafeInteger(tile) && tile >= 0)
    ) || !Number.isSafeInteger(score) || score < 0 || typeof keepPlaying !== 'boolean') return false;
    this.board = board.map(row => [...row]);
    this.score = score;
    this.keepPlaying = keepPlaying;
    this.history = [];
    this.updateStatus();
    return true;
  }
}
