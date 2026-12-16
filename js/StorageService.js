const namespace = 'pressrun_';
function stored(action, fallback) {
  try { return action(window.localStorage); } catch { return fallback; }
}
export class StorageService {
  getBestScore() {
    return stored(db => {
      const value = Number(db[namespace + 'best']);
      return Number.isInteger(value) && value > 0 ? value : 0;
    }, 0);
  }
  saveBestScore(score) {
    if (this.getBestScore() < score) stored(db => db.setItem(namespace + 'best', String(score)));
  }
  loadGameState() {
    return stored(db => JSON.parse(db.getItem(namespace + 'state')), null);
  }
  saveGameState(state) {
    stored(db => db.setItem(namespace + 'state', JSON.stringify(state)));
  }
  clearGameState() { stored(db => db.removeItem(namespace + 'state')); }
}
