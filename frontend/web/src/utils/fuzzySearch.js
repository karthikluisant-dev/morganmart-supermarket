// ─────────────────────────────────────────────────────────────────────────────
// Tiny fuzzy search with no external dependencies. Designed for in-memory
// product catalogs of ~1k–5k SKUs where adding a library (Fuse.js, etc.) is
// overkill.
//
// Scoring tiers (per matched text field):
//   exact match               1000
//   prefix match              800
//   substring match           600
//   word-prefix match         500
//   subsequence match         300
//   levenshtein ≤ 2 (typo)    200
//
// The product score is the max across name (×1.5), sku (×1.2), brand (×0.8).
// ─────────────────────────────────────────────────────────────────────────────

const SCORE_EXACT = 1000;
const SCORE_PREFIX = 800;
const SCORE_SUBSTRING = 600;
const SCORE_WORD_PREFIX = 500;
const SCORE_SUBSEQUENCE = 300;
const SCORE_FUZZY = 200;

// Tight Levenshtein implementation. Only used for typo tolerance on queries
// of 4+ characters where the more naïve scoring tiers all missed.
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;
  let prev = new Array(b.length + 1);
  for (let i = 0; i <= b.length; i++) prev[i] = i;
  for (let i = 0; i < a.length; i++) {
    const curr = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const cost = a[i] === b[j] ? 0 : 1;
      curr.push(Math.min(curr[j] + 1, prev[j + 1] + 1, prev[j] + cost));
    }
    prev = curr;
  }
  return prev[b.length];
}

// Score a single text field against a query. Returns 0 for non-match.
function scoreText(query, text) {
  if (!query || !text) return 0;
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 0;
  if (t === q) return SCORE_EXACT;
  if (t.startsWith(q)) return SCORE_PREFIX;
  if (t.includes(q)) return SCORE_SUBSTRING;

  const words = t.split(/\s+/);
  if (words.some(w => w.startsWith(q))) return SCORE_WORD_PREFIX;

  // Subsequence match — characters appear in order, not necessarily contiguous.
  // "yog" matches "Yogurt", "grkyg" matches "Greek Yogurt".
  let i = 0;
  for (const c of t) {
    if (c === q[i]) i++;
    if (i === q.length) return SCORE_SUBSEQUENCE;
  }

  // Typo tolerance — only worth running on queries of meaningful length.
  if (q.length >= 4) {
    let minDist = Infinity;
    for (const w of words) {
      // Skip words that are way longer/shorter than the query.
      if (Math.abs(w.length - q.length) > 2) continue;
      const d = levenshtein(q, w);
      if (d < minDist) minDist = d;
      if (minDist === 0) break;
    }
    if (minDist <= 2) return SCORE_FUZZY;
  }

  return 0;
}

/**
 * Fuzzy-search products. Returns up to `limit` matches sorted by relevance.
 *
 * @param {Array} products - { id, name, sku, brand, ... }
 * @param {string} query
 * @param {number} limit
 */
export function fuzzySearchProducts(products, query, limit = 10) {
  if (!query || !query.trim()) return [];
  const q = query.toLowerCase().trim();
  const scored = [];
  for (const p of products) {
    const nameScore = scoreText(q, p.name) * 1.5;
    const skuScore = scoreText(q, p.sku || '') * 1.2;
    const brandScore = scoreText(q, p.brand || '') * 0.8;
    const total = Math.max(nameScore, skuScore, brandScore);
    if (total > 0) scored.push({ product: p, score: total });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.product);
}
