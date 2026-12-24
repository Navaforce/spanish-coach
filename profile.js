(function (root) {
  const START_RATING = 47.5;
  const STEP = 0.1;
  const MIN_TURNS = 3;
  const BASELINE = 4;       // performance score that means "exactly at my level"
  const PER_STEP = 1;       // evidence needed for one 0.1 step
  const MIN_EVIDENCE = -1.5;

  const LABELS = {
    'tense': 'Verb tense', 'agreement': 'Agreement (gender and number)', 'ser-estar': 'Ser vs estar',
    'por-para': 'Por vs para', 'subjunctive': 'Subjunctive', 'preposition': 'Prepositions',
    'word-choice': 'Word choice', 'false-friend': 'False friends', 'register': 'Register (tú and usted)', 'other': 'Other'
  };

  function round1(x) { return Math.round(x * 10) / 10; }
  function dayKey(t) { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  function fresh() {
    return { rating: START_RATING, evidence: 0, log: [], concepts: {}, words: {}, good: [], sessions: 0, minutes: 0, spoken: 0, days: [] };
  }
  function load(raw) {
    let o = {}; try { o = JSON.parse(raw || '{}'); } catch (e) {}
    return Object.assign(fresh(), o);
  }

  function tokens(s) { return (String(s || '').toLowerCase().match(/[\p{L}]+/gu) || []); }
  function wordsToLearn(said, correct) {
    const have = new Set(tokens(said));
    return [...new Set(tokens(correct))].filter(w => w.length >= 3 && !have.has(w)).slice(0, 3);
  }

  // Performance 1-10, where 4 = exactly at my level. Mostly measured (errors per 10 words,
  // sentence length); the model's own dimension scores only nudge it because they compress to the middle.
  function performance(j, nTurns, nWords) {
    const words = Math.max(nWords || 0, 1);
    const errRate = (j.mistakes || []).length / (words / 10);
    const d = j.dimensions || {};
    const dv = ['grammar', 'vocabulary', 'fluency', 'complexity'].map(k => Number(d[k])).filter(x => x >= 1 && x <= 10);
    const dimAvg = dv.length ? dv.reduce((a, b) => a + b, 0) / dv.length : BASELINE;
    const avgLen = words / Math.max(nTurns || 1, 1);
    const lenTerm = Math.max(-1, Math.min(1, (avgLen - 7) / 4));
    return Math.min(10, Math.max(1, BASELINE + (1 - errRate) * 2 + (dimAvg - BASELINE) * 0.5 + lenTerm));
  }

  function applyReview(P, j, nTurns, now, nWords) {
    now = now || Date.now();
    (j.mistakes || []).forEach(m => {
      const type = LABELS[m.type] ? m.type : 'other';
      const c = P.concepts[type] || (P.concepts[type] = { count: 0, last: 0, recent: [] });
      c.count++; c.last = now; c.recent.push(now); c.recent = c.recent.slice(-30);
      wordsToLearn(m.said, m.correct).forEach(w => {
        const e = P.words[w] || (P.words[w] = { errors: 0, lookups: 0, last: 0, example: '' });
        e.errors++; e.last = now; e.example = m.correct;
      });
    });
    (j.good || []).forEach(g => { if (g) P.good.unshift(String(g)); });
    P.good = P.good.slice(0, 10);

    const result = { up: false, from: P.rating, to: P.rating, counted: false };
    if (nTurns >= MIN_TURNS) {
      const perf = performance(j, nTurns, nWords);
      result.perf = perf;
      const weight = Math.min(nTurns, 12) / 12;
      P.evidence = Math.max(MIN_EVIDENCE, P.evidence + ((perf - BASELINE) / 3) * weight);
      result.counted = true;
      while (P.evidence >= PER_STEP) {
        P.evidence -= PER_STEP;
        P.rating = round1(P.rating + STEP);
        P.log.unshift({ t: now, rating: P.rating, why: String(j.reason || '').slice(0, 200) });
        result.up = true;
      }
      result.to = P.rating;
    }
    P.log = P.log.slice(0, 200);
    return result;
  }

  function noteLookup(P, word, now) {
    const w = String(word).toLowerCase();
    const e = P.words[w] || (P.words[w] = { errors: 0, lookups: 0, last: 0, example: '' });
    e.lookups++; e.last = now || Date.now();
  }

  function noteDay(P, now) {
    const k = dayKey(now || Date.now());
    if (!P.days.includes(k)) P.days.push(k);
    P.days = P.days.slice(-400);
  }
  function streak(P, now) {
    let n = 0, t = now || Date.now();
    if (!P.days.includes(dayKey(t))) t -= 86400000;
    while (P.days.includes(dayKey(t))) { n++; t -= 86400000; }
    return n;
  }

  function topConcepts(P, now) {
    now = now || Date.now();
    const week = 7 * 86400000;
    return Object.entries(P.concepts).map(([type, c]) => {
      const thisWeek = c.recent.filter(t => now - t < week).length;
      const before = c.recent.filter(t => now - t >= week && now - t < 2 * week).length;
      const trend = thisWeek > before ? 'rising' : thisWeek < before ? 'easing' : 'steady';
      return { type, label: LABELS[type], count: c.count, trend };
    }).sort((a, b) => b.count - a.count);
  }
  function topWords(P, n) {
    return Object.entries(P.words).map(([word, e]) => ({ word, errors: e.errors, lookups: e.lookups, example: e.example, score: e.errors * 2 + e.lookups }))
      .sort((a, b) => b.score - a.score).slice(0, n || 15);
  }
  function weak(P) {
    return { concepts: topConcepts(P).slice(0, 3).map(c => c.label), words: topWords(P, 5).map(w => w.word) };
  }

  root.Profile = { performance, START_RATING, LABELS, fresh, load, applyReview, noteLookup, noteDay, streak, topConcepts, topWords, weak, wordsToLearn };
  if (typeof module !== 'undefined') module.exports = root.Profile;
})(typeof window !== 'undefined' ? window : globalThis);
