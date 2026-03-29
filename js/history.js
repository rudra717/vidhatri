// ═══════════════════════════════════════════════════════
// OrgBrain Agent Builder — Run History
// Persists execution history in localStorage
// ═══════════════════════════════════════════════════════

const HISTORY_KEY = 'orgbrain_run_history';

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
  } catch { return []; }
}

function saveRun(run) {
  const history = getHistory();
  history.unshift({
    id: 'run_' + Date.now(),
    query: run.query,
    tools: run.tools,
    status: run.status,
    duration: run.totalTime,
    timestamp: new Date().toISOString(),
    results: run.results,
    finalResult: run.finalResult,
  });
  // Keep last 50 runs
  if (history.length > 50) history.length = 50;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function clearHistory() {
  localStorage.removeItem(HISTORY_KEY);
}

function formatDuration(ms) {
  if (ms < 1000) return Math.round(ms) + 'ms';
  return (ms / 1000).toFixed(1) + 's';
}

function formatTimestamp(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now - d;

  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
