export function formatDate(dateStr) {
  if (!dateStr) return 'Present';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatNumber(num) {
  return Number(num || 0).toLocaleString('en-US');
}

export function getWinRate(wins = 0, losses = 0, draws = 0) {
  const total = Number(wins) + Number(losses) + Number(draws);
  if (total === 0) return '0.0%';
  return `${((Number(wins) / total) * 100).toFixed(1)}%`;
}

export function getInitials(name = '') {
  const clean = name.replace(/"[^"]*"/g, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
