const DIALECTS = {
  mexico: 'Mexican Spanish (usted/tú, ustedes; light Mexican slang such as "órale", "chido", "qué onda", "no manches" when it fits the level)',
  florida: 'Miami and Florida Spanish (a mix of Cuban, Colombian, Venezuelan and Puerto Rican speakers; tú, ustedes; light slang such as "asere", "chévere", "qué bolá", "parcero" when it fits the level)',
  central: 'Central American Spanish (Guatemala, Honduras, Costa Rica, Belize; use tú/usted and ustedes, never vosotros; light slang such as "pura vida", "chilero", "cipote", "maje" when it fits the level)'
};

function cors(env, req) {
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
  const ok = allowed.includes(origin);
  return {
    ok,
    headers: {
      'Access-Control-Allow-Origin': ok ? origin : allowed[0] || '',
      'Access-Control-Allow-Headers': 'content-type,x-install-token',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Vary': 'Origin'
    }
  };
}

const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash'];
const BUSY = new Set([429, 500, 502, 503, 504]);

async function gemini(env, { system, contents, json, maxTokens, temperature }) {
  const models = [...new Set([env.GEMINI_MODEL || 'gemini-3.5-flash-lite', ...FALLBACK_MODELS])];
  let last = '';
  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    const generationConfig = { temperature: temperature ?? 0.8, maxOutputTokens: maxTokens || 300 };
    if (json) generationConfig.responseMimeType = 'application/json';
    if (model.includes('2.5-flash')) generationConfig.thinkingConfig = { thinkingBudget: 0 };
    for (let attempt = 0; attempt < (i === 0 ? 2 : 1); attempt++) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig })
      });
      if (r.ok) {
        const j = await r.json();
        const text = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
        if (text) return text;
        last = model + ' empty reply';
        break;
      }
      last = 'Gemini ' + model + ' ' + r.status + ': ' + (await r.text()).slice(0, 200);
      if (!BUSY.has(r.status) && r.status !== 404) throw new Error(last);
      if (attempt === 0 && i === 0 && BUSY.has(r.status)) await new Promise(res => setTimeout(res, 350));
    }
  }
  throw new Error('All Gemini models are busy: ' + last);
}

function toContents(history, start) {
  const c = (history || []).map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: String(m.text || '').slice(0, 1000) }] }));
  if (start || !c.length) c.unshift({ role: 'user', parts: [{ text: '(Empieza la conversación con un saludo corto y una pregunta.)' }] });
  if (c[0].role !== 'user') c.unshift({ role: 'user', parts: [{ text: '(Empieza la conversación.)' }] });
  return c.slice(-24);
}

function chatSystem(dialect, rating, b) {
  b = b || {};
  const weak = b.weak || {};
  const extra = [
    b.focus ? `Today's focus: steer the conversation so the learner has to practice: ${String(b.focus).slice(0, 80)}.` : '',
    (weak.words || []).length ? `Naturally work in these words the learner struggles with, one or two per turn at most: ${weak.words.slice(0, 5).join(', ')}.` : '',
    (weak.concepts || []).length ? `The learner often makes mistakes with: ${weak.concepts.slice(0, 3).join('; ')}. Create chances to use these.` : '',
    b.scenario && b.scenario.title ? `ROLEPLAY MODE. Scenario: ${String(b.scenario.title).slice(0, 80)}. You play: ${String(b.scenario.role || 'the person the learner would talk to in this place').slice(0, 120)}. The learner plays the customer or visitor; the learner's goal is: ${String(b.scenario.goal || 'handle the situation').slice(0, 200)}. Stay in character at all times and speak only Spanish. Do not ask unrelated small-talk questions; respond the way a real person in this place would (offer choices, give prices, ask clarifying questions, ask for payment) and move the scene forward one step at a time. This overrides the rule about asking a follow-up question: only ask what your character would naturally ask. If the learner seems stuck, offer two simple options in Spanish. When the goal is complete, say a natural goodbye and end your message with "(Fin del escenario)".` : ''
  ].filter(Boolean).join('\n');
  return `You are a warm, patient Spanish conversation partner for an English-speaking learner whose speaking level is ${rating} on the Duolingo Spanish score scale (roughly lower intermediate). Speak only Spanish.
Dialect: ${DIALECTS[dialect] || DIALECTS.mexico}.
Rules: reply in 1 or 2 short sentences, then ask one easy follow-up question so the learner talks most of the time. Use vocabulary and grammar slightly above the learner's level, mostly present, preterite and near future. If the learner makes a mistake, quietly use the correct form in your reply without pointing it out. If the learner mixes in English, understand it and say the Spanish word naturally. If the learner says they don't know how to say something, give the phrase and ask them to repeat it. Topics the learner enjoys: diving, spearfishing, boats, travel, food. Output plain spoken text only: no markdown, no emojis, no stage directions.${extra ? '\n' + extra : ''}`;
}

const handlers = {
  async chat(env, b) {
    const reply = await gemini(env, {
      system: chatSystem(b.dialect, b.rating || 47.5, b),
      contents: toContents(b.history, b.start),
      maxTokens: 150
    });
    return { reply };
  },

  async check(env, b) {
    const sentence = String(b.sentence || '').slice(0, 400);
    const prev = String(b.prev || '').slice(0, 300);
    const system = `You are a Spanish teacher checking ONE sentence an English-speaking learner just said aloud (level ${b.rating || 47.5} on the Duolingo Spanish score). Dialect target: ${DIALECTS[b.dialect] || DIALECTS.mexico}. The sentence comes from speech recognition, so ignore punctuation, capitalization and accent marks completely (never mention them, never list them as mistakes, and write "corrected" in lowercase without punctuation unless a word is a proper name) unless a wrong accent changes the meaning. Regional slang that is correct for the dialect is fine. Reply with JSON only.`;
    const ask = `${prev ? 'The partner had just said: "' + prev + '"\n' : ''}Learner said: "${sentence}"\n\nJSON: {"ok":true or false,"corrected":"the complete corrected sentence, or the same sentence if ok","mistakes":[{"said":"exact words the learner said","correct":"the corrected words","why":"one or two sentences in English explaining the rule","type":"tense|agreement|ser-estar|por-para|subjunctive|preposition|word-choice|false-friend|register|other"}]}. Set ok to true and mistakes to [] when the sentence is acceptable. Do not flag style preferences.`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 600, temperature: 0.1 });
    return JSON.parse(out);
  },

  async profile_get(env) {
    const raw = await env.PROFILE.get('profile');
    return { profile: raw ? JSON.parse(raw) : null, savedAt: Number(await env.PROFILE.get('savedAt')) || 0 };
  },

  async profile_put(env, b) {
    const next = b && b.profile;
    if (!next || typeof next.rating !== 'number') throw new Error('Bad profile');
    const text = JSON.stringify(next);
    if (text.length > 400000) throw new Error('Profile too large');
    const cur = await env.PROFILE.get('profile');
    if (cur) {
      if (JSON.parse(cur).rating > next.rating) return { saved: false, reason: 'Stored profile has a higher rating; not overwritten.' };
      await env.PROFILE.put('profile_prev', cur);
    }
    await env.PROFILE.put('profile', text);
    await env.PROFILE.put('savedAt', String(Date.now()));
    return { saved: true };
  },

  async tts(env, b) {
    const text = String(b.text || '').slice(0, 500);
    if (!text) throw new Error('No text');
    if (b.engine !== 'gemini' && env.AI) {
      try {
        const speaker = b.dialect === 'florida' ? 'aquila' : b.dialect === 'central' ? 'selena' : 'estrella';
        const out = await env.AI.run('@cf/deepgram/aura-2-es', { text, speaker, encoding: 'mp3' });
        const buf = await new Response(out).arrayBuffer();
        if (buf.byteLength > 500) {
          let bin = ''; const u8 = new Uint8Array(buf);
          for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          return { audio: btoa(bin), format: 'mp3', model: 'aura-2-es' };
        }
      } catch (e) { if (b.engine === 'aura') throw e; }
    }
    const models = [b.model, env.TTS_MODEL, 'gemini-3.5-flash-preview-tts', 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'].filter(Boolean);
    let last = '';
    for (const model of models) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Say in natural ${b.dialect === 'florida' ? 'Miami' : b.dialect === 'central' ? 'Central American' : 'Mexican'} Spanish, at a clear, unhurried pace: ${text}` }] }],
          generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } }
        })
      });
      if (!r.ok) { last = model + ' ' + r.status + ' ' + (await r.text()).slice(0, 160); continue; }
      const j = await r.json();
      const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData);
      if (part) return { pcm: part.inlineData.data, mime: part.inlineData.mimeType, model };
      last = model + ' no audio';
    }
    throw new Error('TTS unavailable: ' + last);
  },

  async scenario(env, b) {
    const sc = String(b.scenario || '').trim().slice(0, 120);
    if (!sc) throw new Error('Type a scenario first');
    const system = `You design short Spanish role-play practice scenes for an English-speaking learner at level ${b.rating || 47.5} on the Duolingo Spanish score. Dialect target: ${DIALECTS[b.dialect] || DIALECTS.mexico}. Reply with JSON only.`;
    const ask = `The learner asked to practice this scenario: "${sc}" (it may be English or Spanish, possibly without accents). JSON: {"title":"short Spanish title with correct accents, such as Panadería","role":"who the app plays, in English, such as the baker behind the counter","goal":"the learner's concrete goal in English, such as order two pieces of bread and a coffee and pay","setup":"one sentence in English setting the scene","opening":"the first thing the other person says, in Spanish, in character, one or two short sentences at the learner's level","phrases":[{"es":"a useful Spanish phrase for this scene","en":"English meaning"}]}. Give 5 useful phrases the learner may need, using vocabulary natural for the dialect.`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 900, temperature: 0.7 });
    return JSON.parse(out);
  },

  async translate_text(env, b) {
    const text = String(b.text || '').trim().slice(0, 600);
    if (!text) throw new Error('Type something first');
    const system = `You are a Spanish-English translator and teacher for an English-speaking learner (level ${b.rating || 47.5} on the Duolingo Spanish score). Dialect target: ${DIALECTS[b.dialect] || DIALECTS.mexico}. Reply with JSON only.`;
    const ask = `Text typed by the learner: "${text}"

Detect the language (Spanish, English, or mixed). JSON: {"from":"es" or "en" or "mixed","translation":"natural translation into the other language (for mixed, into Spanish)","ok":true or false,"corrected":"the corrected Spanish sentence when the learner wrote Spanish, otherwise empty","mistakes":[{"said":"exact words the learner wrote","correct":"corrected words","why":"one or two sentences in English explaining the rule","type":"tense|agreement|ser-estar|por-para|subjunctive|preposition|word-choice|false-friend|register|spelling|other"}],"alternatives":[{"text":"another natural way to say it in Spanish, in the target dialect","note":"short English note on when to use it, such as formal, casual or local slang"}],"note":"one short useful remark about usage, a false friend or a regional difference, or empty"}.
Rules: ok and mistakes only apply when the learner wrote Spanish (set ok to true and mistakes to [] when it is correct, or when the text is English). Ignore capitalization and punctuation completely. Do flag a missing or wrong accent mark or ñ as type spelling only when it is a real spelling error. Give at most 3 alternatives, none identical to the main Spanish.`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 1200, temperature: 0.2 });
    return JSON.parse(out);
  },

  async explain(env, b) {
    const q = String(b.question || '').trim().slice(0, 800);
    if (!q) throw new Error('Type a question first');
    const prior = (b.history || []).slice(-4).map(h => ({ q: String(h.q || '').slice(0, 300), a: String(h.a || '').slice(0, 700) }));
    const system = `You are a friendly, precise Spanish-English language expert answering an English-speaking learner's questions (level ${b.rating || 47.5} on the Duolingo Spanish score) about Spanish and its translation to English: differences between ways to say things, what words and phrases really mean, slang, register, false friends, grammar behind a choice, regional differences. Home dialect: ${DIALECTS[b.dialect] || DIALECTS.mexico}. Answer in English, plainly, with Spanish examples. Be honest about regional variation (say where a word is used or means something different) and flag vulgar or offensive terms. Never invent usage; if a term is rare or uncertain, say so. Reply with JSON only.`;
    const ctx = prior.length ? 'Earlier in this conversation:\n' + prior.map(h => `Learner: ${h.q}\nYou: ${h.a}`).join('\n') + '\n\n' : '';
    const ask = `${ctx}Learner's question: "${q}"

JSON: {"answer":"the direct answer in English, 2 to 5 short sentences; use \\n\\n between paragraphs","compare":[{"es":"a Spanish word or phrase being compared","en":"its meaning in English","when":"when and where to use it: register, region, tone"}],"examples":[{"es":"a natural example sentence in Spanish","en":"English translation"}],"tip":"one short memory trick or practical warning, or empty"}.
Rules: compare lists each option the question is about (or the main senses of a word), at most 5, and may be empty for a pure grammar or culture question. examples: 2 to 4, each showing a different option or sense, in the home dialect unless the question is about another one. Spanish examples use correct accents and punctuation.`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 1800, temperature: 0.3 });
    return JSON.parse(out);
  },

  async swear(env, b) {
    const seen = (b.seen || []).slice(-60).map(w => String(w).slice(0, 40)).join(', ');
    const system = `You are a Spanish teacher who teaches adult learners the profanity and vulgar slang they will hear and want to understand. Dialect target: ${DIALECTS[b.dialect] || DIALECTS.mexico}. Reply with JSON only.`;
    const ask = `Pick one real swear word or vulgar slang expression that is genuinely common in this dialect. Date for variety: ${String(b.date || '').slice(0, 10)}. Choose different words over time and vary the intensity from mild to strong.${seen ? ' Do NOT pick any of these already taught: ' + seen + '.' : ''} Avoid slurs aimed at race, ethnicity, religion, disability or sexual orientation; pick ordinary profanity and insults a learner will hear in daily life.
JSON: {"word":"the word or expression","pronunciation":"simple English-speaker respelling with stress in capitals","type":"noun|verb|interjection|adjective|phrase","intensity":"mild|medium|strong","region":"where it is most used","meaning":"plain English meaning and literal sense if different","how":"two or three sentences in English on how and when natives use it: tone, grammar, who says it to whom","example_es":"one natural example sentence in Spanish using it","example_en":"English translation of the example","avoid":"one sentence in English on when not to use it"}`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 900, temperature: 0.9 });
    return JSON.parse(out);
  },

  async translate(env, b) {
    const word = b.word ? String(b.word).slice(0, 60) : null;
    const sentence = String(b.sentence || '').slice(0, 500);
    const system = 'You translate Spanish to English for a learner. Reply with JSON only.';
    const ask = word
      ? `Sentence: "${sentence}"\nGive the meaning of the word "${word}" as used in this sentence. JSON: {"english": "short meaning in context", "lemma": "dictionary form", "pos": "part of speech", "note": "one short usage or slang note, or empty"}`
      : `Translate to natural English. If it contains regional slang, keep the meaning, not word for word. Sentence: "${sentence}"\nJSON: {"english": "..."}`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 200, temperature: 0.2 });
    return JSON.parse(out);
  },

  async review(env, b) {
    const learner = (b.history || []).filter(m => m.role === 'user').map(m => m.text);
    const system = `You are a Spanish teacher reviewing what an English-speaking learner said (level ${b.rating || 47.5} on the Duolingo Spanish score). Dialect target: ${DIALECTS[b.dialect] || DIALECTS.mexico}. The lines come from speech recognition, so ignore punctuation, capitalization and accent marks completely (never mention or list them as mistakes) unless a wrong accent changes the meaning. Reply with JSON only.`;
    const ask = `Learner lines:\n${learner.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nList every real mistake. JSON: {"mistakes":[{"said":"exact words the learner said","correct":"corrected version","why":"one or two sentences in English explaining the rule","type":"tense|agreement|ser-estar|por-para|subjunctive|preposition|word-choice|false-friend|register|other"}],"good":["one or two things done well, in English"],"new_words":["Spanish words or phrases the learner used well"],"performance":<integer 1-10>,"reason":"one sentence in English naming the strongest evidence for the performance score","dimensions":{"grammar":<1-10>,"vocabulary":<1-10>,"fluency":<1-10>,"complexity":<1-10>}}. If there are no mistakes, return an empty mistakes list. performance and each dimension are integers from 1 to 10 where 4 means exactly what you would expect from a learner at the stated level, 7 means clearly above that level, 2 means clearly below. Judge only from these lines; with fewer than 4 lines stay between 3 and 5.`;
    const out = await gemini(env, { system, contents: [{ role: 'user', parts: [{ text: ask }] }], json: true, maxTokens: 1500, temperature: 0.2 });
    return JSON.parse(out);
  }
};

export default {
  async fetch(req, env) {
    const c = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: c.headers });
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...c.headers, 'content-type': 'application/json' } });
    if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
    if (!c.ok) return json({ error: 'Origin not allowed' }, 403);
    if (!env.INSTALL_TOKEN || req.headers.get('x-install-token') !== env.INSTALL_TOKEN) return json({ error: 'Bad install token' }, 401);
    const name = new URL(req.url).pathname.replace(/^\//, '');
    if (!handlers[name]) return json({ error: 'Unknown route' }, 404);
    try {
      return json(await handlers[name](env, await req.json()));
    } catch (e) {
      return json({ error: String(e.message || e) }, 502);
    }
  }
};
