const BEST_SCORE_KEY = 'gorongi_run_best_score_v1';
const TOTAL_CLOVERS_KEY = 'gorongi_run_total_clovers_v1';
const MUTED_KEY = 'gorongi_run_muted_v1';

export function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.max(0, Math.floor(score))));
  } catch {
    // ignore storage errors
  }
}

export function loadTotalClovers(): number {
  try {
    const raw = localStorage.getItem(TOTAL_CLOVERS_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function addTotalClovers(count: number): number {
  const next = loadTotalClovers() + Math.max(0, Math.floor(count));
  try {
    localStorage.setItem(TOTAL_CLOVERS_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
