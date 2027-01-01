'use strict';
/* Party Rescue browser runtime (MVP Profile 0.2 shape).
   Deterministic local logic is the main path: no key, no server.
   Two peer networks are declared (MeetupWeave, Lingo Bridge) and are
   contacted only after explicit visitor consent naming the origin;
   peer failure never breaks the local plan. Optional BYOK LLM only
   polishes wording; its failure never breaks the plan either. */

const GAMES = [
  { name: 'Two Truths & a Bluff', players: [3, 12], vibes: ['icebreaker', 'chill'], minutes: 15, energy: 'low',
    drinking: false, performance: 'medium',
    fit: 'everyone talks in the first two minutes, nobody performs', misfit: 'weak if the group already knows each other well',
    how: 'Each player states two true facts and one bluff; the table votes on the bluff, then the teller reveals it.' },
  { name: 'Fog Harbor Night Market', players: [4, 10], vibes: ['deductive', 'strategy'], minutes: 45, energy: 'medium',
    drinking: false, performance: 'medium',
    fit: 'a 3-minute mystery per stall, clues force real discussion', misfit: 'needs one confident host to read the case aloud',
    how: 'Search four stalls for clues, then accuse one suspect with exactly two pieces of evidence before the fog clock ends.' },
  { name: 'Hextech Table Monopoly', players: [4, 8], vibes: ['chaos'], minutes: 90, energy: 'high',
    drinking: true, performance: 'high',
    fit: 'trading, alliances and betrayals keep a loud table loud', misfit: 'too long and too loud for a quiet dinner',
    how: 'Roll around the board buying tiles, trading and forming alliances; drink penalties are capped with a soft-drink downgrade.' },
  { name: 'Silent Sketch Relay', players: [4, 16], vibes: ['icebreaker', 'chaos'], minutes: 20, energy: 'medium',
    drinking: false, performance: 'low',
    fit: 'drawing badly is the point; shy players shine', misfit: 'needs paper or a shared screen',
    how: 'Draw a prompt in silence, pass it on, and guess what the previous drawing meant; the chain is revealed at the end.' },
  { name: 'Stag Hunt: Split or Share', players: [2, 6], vibes: ['strategy', 'deductive'], minutes: 25, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'one trust decision per round, instant game-theory drama', misfit: 'thin with more than six players',
    how: 'Each round secretly choose Split or Share; mutual Share pays best, a lone Split steals, mutual Split pays least.' },
  { name: 'Cozy Story Chain', players: [2, 8], vibes: ['chill'], minutes: 30, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'zero competition, works after dinner with tea', misfit: 'high-energy groups will drift to their phones',
    how: 'Take turns adding one sentence to a shared story; anyone may pass, and the host lands the ending together.' },
  { name: 'Name Tag Auction', players: [5, 20], vibes: ['icebreaker'], minutes: 15, energy: 'medium',
    drinking: false, performance: 'medium',
    fit: 'bidding on mystery name tags turns introductions into a market', misfit: 'needs printed tags or sticky notes',
    how: 'Everyone writes one true fact on a tag; tags are auctioned with play coins and owners are guessed after each sale.' },
  { name: 'Common Ground Bingo', players: [4, 24], vibes: ['icebreaker', 'chill'], minutes: 15, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'pairs hunt shared facts instead of performing for the room', misfit: 'flat if everyone already knows each other',
    how: 'In rotating pairs, find one thing you genuinely share per square; first row of five shared facts wins.' },
  { name: 'One-Word Weather', players: [2, 10], vibes: ['chill'], minutes: 10, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'a ten-minute landing strip for tired groups', misfit: 'too slight as the main event',
    how: 'Each player describes their week as weather in one word, then the table guesses the story behind one forecast.' },
  { name: 'Slow Postcards', players: [3, 12], vibes: ['chill'], minutes: 25, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'writing beats talking for reflective groups', misfit: 'needs cards and pens',
    how: 'Write a postcard to the group six months from now, shuffle, read aloud, and guess each author.' },
  { name: 'Alibi Swap', players: [5, 12], vibes: ['deductive'], minutes: 50, energy: 'medium',
    drinking: false, performance: 'medium',
    fit: 'paired alibis crack under cross-questioning', misfit: 'needs a full 50 minutes and a firm host',
    how: 'Pairs invent a shared alibi for a fictional hour; interrogators split pairs and compare details to find the lying pair.' },
  { name: 'Locked Room in 12 Clues', players: [3, 8], vibes: ['deductive', 'strategy'], minutes: 40, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'quiet deduction with no acting required', misfit: 'one dominant solver can hog the clues',
    how: 'Twelve clue cards are dealt face down; players may reveal or trade clues, then vote on how the locked room was entered.' },
  { name: 'Auction of Favors', players: [4, 10], vibes: ['strategy', 'chaos'], minutes: 35, energy: 'medium',
    drinking: false, performance: 'medium',
    fit: 'bidding with promises creates instant alliances', misfit: 'favors must stay small and kind',
    how: 'Bid play coins on favor cards like choosing the music; debts are settled in favors, never cash or drinks.' },
  { name: "Prisoner's Picnic", players: [4, 12], vibes: ['strategy'], minutes: 20, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'cooperation dilemmas with picnic stakes', misfit: 'abstract for groups wanting pure silliness',
    how: 'Each round secretly pack Share or Hoard; shared baskets feed everyone, hoarding wins only if few others hoard.' },
  { name: 'Balloon Keep-Up Relay', players: [6, 20], vibes: ['chaos', 'icebreaker'], minutes: 15, energy: 'high',
    drinking: false, performance: 'medium',
    fit: 'whole-room movement resets a dead table', misfit: 'needs floor space and a balloon',
    how: 'Keep one balloon airborne as a team; every tenth touch, the toucher answers a quick either-or question.' },
  { name: 'Wrong Answers Only', players: [4, 14], vibes: ['chaos', 'icebreaker'], minutes: 20, energy: 'high',
    drinking: false, performance: 'high',
    fit: 'fast wrong answers reward the loudest table', misfit: 'spotlight-heavy, wrong for shy groups',
    how: 'The host asks obvious questions; players must answer instantly and wrongly, hesitation or truth eliminates you.' },
  { name: 'Midnight Market Draft', players: [2, 5], vibes: ['strategy', 'chill'], minutes: 30, energy: 'low',
    drinking: false, performance: 'low',
    fit: 'a calm drafting duel for small groups', misfit: 'too quiet for a big party',
    how: 'Draft ingredient cards in turns to complete a midnight menu; sets score, duplicates spoil.' },
  { name: 'Echo Chamber Choir', players: [5, 16], vibes: ['chaos', 'chill'], minutes: 15, energy: 'medium',
    drinking: false, performance: 'low',
    fit: 'humming together, nobody sings solo', misfit: 'thin walls or late nights kill it',
    how: 'One player hums a short loop, neighbors layer echoes one by one until the whole table is the instrument.' },
];

function validateNetwork(network, manifest) {
  const errors = [];
  if (!network || !Array.isArray(network.tools) || !network.tools.length) errors.push('network.tools missing');
  const names = new Set((network.tools || []).map(t => t.name));
  if (names.size !== (network.tools || []).length) errors.push('duplicate agent names');
  for (const t of network.tools || []) {
    if (t.toolbox) continue; // website_* toolbox entry, not an agent
    if (!t.function || !t.function.description) errors.push(t.name + ': missing function.description');
    if (!t.instructions) errors.push(t.name + ': missing instructions');
    const declaredActions = new Set((((manifest || {}).actions || {}).agentTools || [])
      .map(a => 'website_' + a));
    for (const ref of t.tools || []) {
      if (typeof ref === 'string' && !names.has(ref) && !declaredActions.has(ref)
          && !/^https:\/\//.test(ref)) {
        errors.push(t.name + ': unknown tool ref ' + ref);
      }
    }
  }
  const entry = (manifest.networks || [])[0];
  if (!entry) errors.push('manifest has no networks');
  else {
    if (!names.has(entry.front_man)) errors.push('front_man not in network: ' + entry.front_man);
    if (!entry.hocon) errors.push('manifest network missing hocon');
  }
  if (!manifest.peer_policy) errors.push('manifest missing peer_policy');
  const blob = JSON.stringify([network, manifest]);
  if (/sk-[A-Za-z0-9]{16,}|api[_-]?key\s*[:=]\s*["'][^"']{8,}/i.test(blob)) errors.push('possible secret in published files');
  if (/\$\{[^}]+\}|(^|["\s])\/(home|Users|etc)\//.test(blob)) errors.push('unresolved substitution or local path in published files');
  return errors;
}

const VIBES = ['icebreaker', 'chill', 'deductive', 'strategy', 'chaos'];
const ENERGIES = ['low', 'medium', 'high'];
const CONSTRAINTS = ['no-drinking', 'shy-friendly'];
const TEXT_MAX = 500;

/* A keyword counts only when it is not negated just before it in the same
   clause: "no mystery please, chill" is chill, and "not chill, want chaos"
   is chaos — negation scopes to the keyword it precedes, not the whole
   sentence, so a later positive keyword still counts. */
function positiveHit(t, pattern) {
  const re = new RegExp(pattern, 'g');
  let m;
  while ((m = re.exec(t)) !== null) {
    // Contrast conjunctions also bound negation scope, comma or not:
    // "not shy but two introverts" / "不社恐但有两个人害羞" — the denied
    // mention must not veto the positive one after the turn (bug 2026-12-30).
    const clauseStart = Math.max(t.lastIndexOf(',', m.index), t.lastIndexOf('，', m.index),
      t.lastIndexOf(';', m.index), t.lastIndexOf('。', m.index), t.lastIndexOf('.', m.index),
      t.lastIndexOf(' but ', m.index), t.lastIndexOf(' however ', m.index),
      t.lastIndexOf('但', m.index), t.lastIndexOf('不过', m.index)) + 1;
    const before = t.slice(clauseStart, m.index);
    // The negation must actually govern this keyword (close before it), so
    // "no-drinking chaos night" still counts as chaos. Bare 不/没有 count:
    // "不社恐" / "没有一个是内向的" deny the keyword they precede.
    const neg = [...before.matchAll(/\b(no|not|never|without)\b|n't|不要|别|不想|不想要|不玩|不来|没有|不(?![得过只])/g)].pop();
    if (!neg) return true;
    const gap = before.slice(neg.index + neg[0].length);
    // "no-drinking chaos": the negation is consumed by the drinking noun.
    if (/^\s*-?\s*(drinking|alcohol)\b/.test(gap)) return true;
    const gapWords = gap.trim() ? gap.trim().split(/\s+/).length : 0;
    if (gapWords > 3 && gap.length > 6) return true;
  }
  return false;
}

/* Word numerals (bug 2026-12-29): "eight people, thirty minutes" parsed as
   nothing and silently fell back to form defaults, while "100 people"
   captured only its last two digits (players=0, clamped to 2) and
   "1000 minutes" likewise became 5. Numbers are now captured whole —
   digits with commas, English words incl. compounds/hundreds/dozen, and
   Chinese numerals — but ONLY anchored to a people/time noun, so
   "a dozen reasons", "one more game" and "a couple of drinks" never
   become counts (GPT + Gemini critique). Oversized values flow to the
   clamp in runNetwork, whose warning shows the true original. */
const WORD_ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14,
  fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const WORD_TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90 };
const ONES_RE = Object.keys(WORD_ONES).join('|');
const TENS_RE = Object.keys(WORD_TENS).join('|');
/* Counted dozens multiply (bug 2026-12-30): "two dozen people" and
   "a couple dozen friends" parsed as 12 — only the bare dozen matched.
   Still anchored to a people/time noun by every caller, so "two dozen
   wings" never becomes a headcount (Gemini + Doubao critique). */
const NUMWORD_RE = '(?:half a dozen|a half[- ]dozen|half[- ]dozen|a couple dozen|couple dozen'
  + '|(?:' + ONES_RE + ') dozen|a dozen|dozen|a hundred'
  + '|(?:' + ONES_RE + ') hundred(?: and)?(?: (?:' + TENS_RE + ')(?:[- ](?:' + ONES_RE + '))?| (?:' + ONES_RE + '))?'
  + '|(?:' + TENS_RE + ')(?:[- ](?:' + ONES_RE + '))?'
  + '|' + ONES_RE + ')';
function wordNumberValue(phrase) {
  const p = String(phrase).trim().replace(/-/g, ' ');
  // "half dozen" / "a half dozen" without the inner "a" used to match the
  // bare "dozen" alternative and parse as 12 (bug 2026-12-30).
  if (p === 'half a dozen' || p === 'a half dozen' || p === 'half dozen') return 6;
  if (p === 'a dozen' || p === 'dozen') return 12;
  if (p === 'a couple dozen' || p === 'couple dozen') return 24;
  const dozenM = p.match(/^(\w+) dozen$/);
  if (dozenM && WORD_ONES[dozenM[1]] != null) return WORD_ONES[dozenM[1]] * 12;
  if (p === 'a hundred') return 100;
  const parts = p.replace(/-/g, ' ').split(/\s+/).filter(w => w !== 'and');
  let total = 0, current = 0;
  for (const w of parts) {
    if (WORD_ONES[w] != null) current += WORD_ONES[w];
    else if (WORD_TENS[w] != null) current += WORD_TENS[w];
    else if (w === 'hundred') current = (current || 1) * 100;
    else return null;
  }
  total += current;
  return total || null;
}
function cnNumberValue(s) {
  const digit = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  let total = 0, current = 0, seen = false;
  for (const ch of String(s)) {
    if (digit[ch] != null) { current = digit[ch]; seen = true; }
    else if (ch === '十') { total += (current || 1) * 10; current = 0; seen = true; }
    else if (ch === '百') { total += (current || 1) * 100; current = 0; seen = true; }
    else return null;
  }
  return seen ? total + current : null;
}
/* First anchored match whose number is not directly negated
   ("not a dozen people" is fewer than 12, not 12 — Gemini critique). */
function anchoredNumber(t, pattern, convert) {
  const re = new RegExp(pattern, 'g');
  let m;
  while ((m = re.exec(t)) !== null) {
    const before = t.slice(Math.max(0, m.index - 16), m.index);
    if (/\b(not|no|never)\s+(a\s+)?$|n't\s+(a\s+)?$/.test(before)) continue;
    const v = convert(m[1]);
    if (v != null) return v;
  }
  return null;
}

function parseNeed(text) {
  // Curly apostrophes ("don’t drink") must parse like straight ones.
  const t = String(text || '').slice(0, TEXT_MAX).toLowerCase().replace(/[’‘]/g, "'");
  const digits = s => parseInt(String(s).replace(/,/g, ''), 10);
  // Players must be anchored to a people noun (or a range of them). A bare
  // leading number counts only when no time unit follows it — otherwise
  // "30 minutes with friends" was read as 30 players and overrode the form.
  /* Decimals (bug 2026-12-30): "90.5 minutes" captured only the tail and
     became 5 minutes; "12.5 people" became 5 players, overriding the form.
     Minutes are continuous, so a fractional duration rounds whole; people
     are discrete, so a fractional headcount is rejected outright (falls
     back to the form) rather than silently rounded or tail-captured
     (GPT + Doubao critique). The lookbehind stops any pattern from
     starting mid-number after a decimal point. */
  /* Range phrasings beyond the hyphen (bug 2026-12-30): "6 to 8 people",
     "between 6 and 8 people", "8 or 9 people" and 六到八个人 all parsed
     as the upper bound only, while "6-8 people" averaged — the same
     intent gave different headcounts by separator. Traps stay out by
     anchoring to a people noun: "6 to 8pm", "8 or 9 drinks", scores
     and ages never become headcounts (Gemini + Doubao critique). */
  /* "of us" ranges average like people ranges (bug 2026-12-30):
     "6-8 of us" / "between 6 and 8 of us" took the upper bound only,
     while "6-8 people" averaged — same intent, different headcount. */
  const range = t.match(/(?<![\d.])(\d[\d,]*)\s*(?:[-–~到]|\bto\b|\bor\b)\s*(\d[\d,]*)\s*(people|players|friends|coworkers|colleagues|guests|strangers|of us|人|个(?!小时|钟))/)
    || t.match(/\bbetween\s+(\d[\d,]*)\s+and\s+(\d[\d,]*)\s*(people|players|friends|coworkers|colleagues|guests|strangers|of us)\b/);
  const cnRangeM = t.match(/([一二两三四五六七八九十]+)\s*(?:个)?(?:人)?\s*(?:到|至)\s*([一二两三四五六七八九十]+)\s*(?:个)?(?:人|朋友|同事)/);
  const cnRange = cnRangeM
    ? Math.round((cnNumberValue(cnRangeM[1]) + cnNumberValue(cnRangeM[2])) / 2) : null;
  const explicitNumM = t.match(/(?<![\d.])(\d[\d,]*(?:\.\d+)?)\s*(people|players|friends|coworkers|colleagues|guests|strangers|人|个(?!小时|钟))/)
    || t.match(/(?<![\d.])(\d[\d,]*(?:\.\d+)?)\s+of us\b/);
  /* Bare leading number must not be the head of a range: "60-90
     minutes" parsed as 60 players, "1-2 hours" as 1, overriding the
     form. Only a range tail with a unit/clock/age noun blocks it, so
     "8 - icebreaker night" still counts 8. Seconds and hyphenated
     durations are durations too ("90 seconds" was 90 players,
     "2-hour game" 2), and the match must not backtrack out of a
     decimal ("1.5 hours" was 1 player: the full decimal failed the
     unit lookahead, so the regex retried with just "1"). */
  const bareNumM = explicitNumM ? null
    : t.match(/^\s*(\d[\d,]*(?:\.\d+)?)(?!\.\d)(?!\s*(?:min|minutes|mins|hours?|hrs?|seconds?|secs?|分钟|小时|半小时|秒))(?!\s*-\s*(?:hour|min|second))(?!\s*(?:[-–~]|\bto\b|\bor\b)\s*\d+\s*(?:min|minutes|mins|hours?|hrs?|seconds?|secs?|分钟|小时|秒|people|players|friends|pm|am|o'clock|%|percent|years?\b))\b/);
  const num = explicitNumM || bareNumM;
  const numValue = m => (/\.\d*[1-9]/.test(m[1]) ? null : digits(m[1].split('.')[0]));
  const explicitPlayers = explicitNumM ? numValue(explicitNumM) : undefined;
  const barePlayers = bareNumM ? numValue(bareNumM) : undefined;
  const numPlayers = num ? numValue(num) : undefined;
  /* Headcount idioms (bug 2026-12-30): "party of 8", "group of eight",
     "we are 8" / "we're eight", "a table of 8", "team of 8", "table for 8",
     "headcount is 8", "8ish people" all parsed as null and silently fell
     back to the form default. Word ranges average like digit ranges
     ("six to eight people" was 8, "6-8 people" was 7). Traps that must
     not become headcounts (Gemini + Doubao critique): "table for 8pm",
     "we are 8 minutes late", "party of 8-year-olds", "headcount is 80%",
     "8ish minutes", "table of contents" — guarded by what follows. */
  const wordRangeM = t.match(new RegExp('\\b(' + NUMWORD_RE + ')(?:\\s+(?:to|or)\\s+|\\s*-\\s*)(' + NUMWORD_RE + ')\\s+(?:people|players|friends|coworkers|colleagues|guests|strangers|of us)\\b'))
    || t.match(new RegExp('\\bbetween\\s+(' + NUMWORD_RE + ')\\s+and\\s+(' + NUMWORD_RE + ')\\s+(?:people|players|friends|coworkers|colleagues|guests|strangers|of us)\\b'));
  /* "six-eight people" averages, but "twenty-one people" must not split
     into a 20-to-1 range: a real range ascends (Gemini critique). */
  const wordRange = wordRangeM
    && wordNumberValue(wordRangeM[1]) < wordNumberValue(wordRangeM[2]) ? wordRangeM : null;
  const notHeadcountTail = '(?!\\s*(?:pm|am|o\'clock|minutes?|mins?|hours?|hrs?|%|percent|years?\\b|-year|-bit|balloons?|planets?|contents?|beers?|drinks?|games?))';
  const idiom = t.match(new RegExp('\\b(?:party|group|team|table|crew)\\s+of\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\b' + notHeadcountTail))
    || t.match(new RegExp('\\btable\\s+for\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\b' + notHeadcountTail))
    || t.match(new RegExp('\\bheadcount\\s*(?:is|=|:)?\\s*(\\d[\\d,]*|' + NUMWORD_RE + ')\\b' + notHeadcountTail))
    || t.match(new RegExp('\\bwe(?:\\s+are|\'re)\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\b' + notHeadcountTail))
    || t.match(/(?<![\d.])(\d[\d,]*)\s*-?\s*ish\s+(?:people|players|friends|coworkers|colleagues|guests)\b/);
  const idiomPlayers = idiom
    ? (/^\d/.test(idiom[1]) ? digits(idiom[1]) : wordNumberValue(idiom[1]))
    : null;
  /* Inclusive headcount (bug 2026-12-30): the speaker counts too —
     "me and 5 friends" parsed as 5, "2 couples" as 2 (bare leading digit),
     "three couples" / "just me and my partner" as null. Couples double;
     a fifth wheel / trailing "and me" adds one back (Gemini critique);
     "me plus 5 friends" and Chinese 我和5个朋友/我带了五个朋友 add the
     speaker. Vague quantifiers ("me and a few friends") stay null. */
  const couplesM = t.match(new RegExp('(?<![\\d.])(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+couples\\b'))
    || t.match(/([一二两三四五六七八九十]+)\s*对\s*(?:情侣|夫妻)/);
  const couplesBase = couplesM
    ? (/^\d/.test(couplesM[1]) ? digits(couplesM[1])
      : /[一二两三四五六七八九十]/.test(couplesM[1]) ? cnNumberValue(couplesM[1])
      : wordNumberValue(couplesM[1])) : null;
  const inclM = t.match(new RegExp('\\b(?:me|i)\\s*(?:and|plus|\\+|with)\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(?:friends|coworkers|colleagues|guests|people|players)\\b'))
    || t.match(new RegExp('\\b(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(?:friends|coworkers|colleagues|guests)\\b[^,.]{0,24}?\\b(?:and|plus)\\s+me\\b'))
    || t.match(/(?:我和|我带了|我带上|我带)\s*(\d[\d,]*)\s*(?:个朋友|个同事|位朋友)/)
    || t.match(/(\d[\d,]*)\s*(?:个朋友|个同事)\s*(?:和我|加上我|加我)/);
  const inclCnM = !inclM && (t.match(/(?:我和|我带了|我带上|我带)\s*([一二两三四五六七八九十]+)\s*(?:个朋友|个同事|位朋友)/)
    || t.match(/([一二两三四五六七八九十]+)\s*(?:个朋友|个同事)\s*(?:和我|加上我|加我)/));
  const inclBase = inclM
    ? (/^\d/.test(inclM[1]) ? digits(inclM[1]) : wordNumberValue(inclM[1]))
    : inclCnM ? cnNumberValue(inclCnM[1]) : null;
  /* Inclusive "others" (bug 2026-12-30): "me and 7 others" / "me plus
     seven" parsed as null, "7 others and me" and 我和另外7个人 as 7 —
     the speaker was dropped. "N others" only adds the speaker when the
     speaker is named with it; explicit exclusion ("excluding me",
     不包括我) never adds (GPT + Doubao critique). "a couple of people/us"
     is 2, anchored so "a couple of drinks/games" never counts; a
     trailing "plus me" after a couple makes 3. */
  const othersM = t.match(new RegExp('\\b(?:me|i)\\s*(?:and|plus|\\+|with)\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(?:others|other\\s+(?:people|players|friends|guests)|more\\s+(?:people|players|friends|guests))\\b'))
    || t.match(new RegExp('\\b(?:me|i)\\s*(?:plus|\\+)\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\b(?!\\s*(?:games?|drinks?|beers?|minutes?|hours?|options?|rounds?))'))
    || t.match(new RegExp('\\b(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(?:others|other\\s+(?:people|players|friends|guests))\\b[^,.]{0,24}?\\b(?:and|plus)\\s+me\\b'))
    || t.match(/(?:我和|我加|我带了?|加上我和?)\s*(?:另外|其他|还有)\s*(\d[\d,]*)\s*(?:个人|位|个朋友|人)/)
    || t.match(/(?:另外|其他)\s*(\d[\d,]*)\s*(?:个人|位|人)\s*(?:和我|加上我|加我)/);
  const othersCnM = !othersM && (t.match(/(?:我和|我加|我带了?|加上我和?)\s*(?:另外|其他|还有)\s*([一二两三四五六七八九十]+)\s*(?:个人|位|个朋友|人)/)
    || t.match(/(?:另外|其他)\s*([一二两三四五六七八九十]+)\s*(?:个人|位|人)\s*(?:和我|加上我|加我)/));
  const othersBase = othersM
    ? (/^\d/.test(othersM[1]) ? digits(othersM[1]) : wordNumberValue(othersM[1]))
    : othersCnM ? cnNumberValue(othersCnM[1]) : null;
  const speakerExcluded = /\b(?:excluding|not counting|without) me\b|不包括我|不算我|除我之外/.test(t);
  const coupleM = /\ba couple of (?:people|players|friends|guests|us)\b/.test(t);
  /* Chinese speaker-add after couples (bug 2026-12-30): 三对情侣和我 was
     6 and 两对夫妻加上我 was 4 — the speaker vanished, while English
     "3 couples and me" added them. Exclusion forms （不算我/除了我） never
     add (Gemini + Doubao critique). */
  const couplesSpeaker = !/不算我|除了我|不包括我|除我之外/.test(t)
    && (/\bfifth wheel\b|\band me\b|\bplus me\b/.test(t)
      || /加上我|连带我|带上我|加我|和我(?:一起|来|参加|玩|，|。|,|\.|$)/.test(t));
  const specialPlayers = couplesBase != null
    ? couplesBase * 2 + (couplesSpeaker ? 1 : 0)
    : inclBase != null ? inclBase + 1
    : othersBase != null && !speakerExcluded ? othersBase + 1
    : coupleM ? 2 + (/\ba couple of (?:people|players|friends|guests)\b[^,.]{0,24}?\b(?:and|plus) me\b/.test(t) ? 1 : 0)
    : /\b(?:just|only)\s+(?:me and my|my \w+ and (?:me|i))\b/.test(t) ? 2
    : /就我和我(?:对象|女朋友|男朋友|老婆|老公|妻子|丈夫|朋友)/.test(t) ? 2
    : null;
  /* Composite headcounts (bug 2026-12-30): subgroup breakdowns were
     read as their first subgroup only — "4 adults and 2 kids" was 4,
     "four adults and two kids" null, "4 men and 4 women" 4, 4个大人
     2个小孩 4, 4大2小 4 — and group structures never multiplied:
     "3 tables of 6" was 3, "two teams of four" null, "3 groups of 4
     people" 4, 两组每组5人 5, 每队4人共两队 4. Sums need two distinct
     subgroup nouns (a lone "2 kids under 4" is an age trap, "4 adults
     and 2 tables" sums nothing); multiplication needs the explicit
     structure (teams/groups/tables of M, CN 每组/每队/每桌 — 订三桌,
     两组三人, 每组最多五人 and "3 tables of 6 chairs" never fire).
     Ranking (GPT + Kimi critique): an explicit digit total outranks
     the breakdown ("8 players, 4 adults and 2 kids" stays 8, no
     double-count), the breakdown outranks a bare leading number and
     the group-of idiom ("group of 4 adults and 2 kids" is 6). */
  const subgroupCat = noun => /adult|grown|men|women|guys|girls|boys|teens|senior|大人|成人|男生|女生|男人|女人|男孩|女孩/.test(noun)
    ? (/adult|grown|大人|成人/.test(noun) ? 'adult' : noun) : 'kid';
  const subgroupHits = [];
  for (const m of t.matchAll(new RegExp('(?<![\\d.])(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(adults?|grown[- ]?ups?|kids?|children|men|women|guys|girls|boys|teens?|teenagers|seniors)\\b', 'g'))) {
    subgroupHits.push({ cat: subgroupCat(m[2]), n: /^\d/.test(m[1]) ? digits(m[1]) : wordNumberValue(m[1]) });
  }
  for (const m of t.matchAll(/(?<![\d.])(\d[\d,]*|[一二两三四五六七八九十]+)\s*(?:个|名|位)?\s*(大人|成年人|成人|小孩|孩子|儿童|小朋友|男生|女生|男人|女人|男孩|女孩)/g)) {
    subgroupHits.push({ cat: subgroupCat(m[2]), n: /^\d/.test(m[1]) ? digits(m[1]) : cnNumberValue(m[1]) });
  }
  const shorthandM = subgroupHits.length ? null
    : t.match(/(?<![\d.])(\d[\d,]*|[一二两三四五六七八九十]+)\s*大\s*(\d[\d,]*|[一二两三四五六七八九十]+)\s*小(?![时心])/);
  const eachM = t.match(/(?:大人|成人)(?:和|与)?(?:小孩|孩子|儿童)各\s*(\d[\d,]*|[一二两三四五六七八九十]+)\s*(?:人|个)/);
  const subgroupSum = eachM
    ? (/^\d/.test(eachM[1]) ? digits(eachM[1]) : cnNumberValue(eachM[1])) * 2
    : shorthandM
      ? (/^\d/.test(shorthandM[1]) ? digits(shorthandM[1]) : cnNumberValue(shorthandM[1]))
        + (/^\d/.test(shorthandM[2]) ? digits(shorthandM[2]) : cnNumberValue(shorthandM[2]))
      : new Set(subgroupHits.map(h => h.cat)).size >= 2
        ? subgroupHits.reduce((sum, h) => sum + h.n, 0) : null;
  const groupMulM = t.match(new RegExp('(?<![\\d.])(\\d[\\d,]*|' + NUMWORD_RE + ')\\s+(?:teams|groups|tables)\\s+of\\s+(\\d[\\d,]*|' + NUMWORD_RE + ')\\b(?!\\s*-\\s*\\d)(?!\\s+(?:chairs?|seats?|games?|drinks?|beers?|minutes?|hours?|rounds?|points?))'))
    || t.match(/(?<![\d.])(\d[\d,]*|[一二两三四五六七八九十]+)\s*(组|队|桌)\s*[，,]?\s*每\2\s*(\d[\d,]*|[一二两三四五六七八九十]+)\s*(?:人|个)/)
    || (() => { const m = t.match(/每(组|队|桌)\s*(\d[\d,]*|[一二两三四五六七八九十]+)\s*(?:人|个)[^。,.]{0,8}?共\s*(?:有)?\s*(\d[\d,]*|[一二两三四五六七八九十]+)\s*\1/);
        return m ? [m[0], m[3], m[1], m[2]] : null; })();
  const groupMul = groupMulM
    ? (() => { const conv = s => /^\d/.test(s) ? digits(s)
          : /[一二两三四五六七八九十]/.test(s) ? cnNumberValue(s) : wordNumberValue(s);
        const groups = conv(groupMulM[1]);
        const per = conv(groupMulM[groupMulM.length - 1]);
        return groups > 0 && per > 0 ? groups * per : null; })()
    : null;
  const compositePlayers = subgroupSum != null ? subgroupSum : groupMul;
  /* An explicit-looking digit count that is really a component of the
     composite ("4个大人" matched as 4个， "每组5人" as 5人， "groups of
     4 people" as 4 people, "各4人" as 4人） must not outrank the
     composite it belongs to; a standalone total ("8 players, ...")
     still does. */
  const explicitIsComponent = explicitNumM != null && compositePlayers != null && (() => {
    const before = t.slice(Math.max(0, explicitNumM.index - 14), explicitNumM.index);
    const after = t.slice(explicitNumM.index + explicitNumM[0].length,
      explicitNumM.index + explicitNumM[0].length + 6);
    return /每[组队桌]\s*$|各\s*$|(?:teams|groups|tables)\s+of\s*$/.test(before)
      || /^\s*(?:大人|成年人|成人|小孩|孩子|儿童|小朋友|男生|女生)/.test(after);
  })();
  /* Approximate counts (bug 2026-12-30): Chinese 十几个人/二十几个人/
     三十多个人/十来个人/十多人/一百多个人 and digit 20多个人 all parsed
     as null or the bare tens, while 几十个人/几百人 invented 10/100 from
     the 十/百 inside. X十几 estimates the decade midpoint (十几≈15,
     二十几≈25); 多/来/余 sit just past the round number (十多≈12,
     二十来≈22, 三十多≈35). Anchored to a people noun so 十几分钟 is a
     duration and 十几岁 an age, never a headcount; vague 几十/几百 stay
     null like "a few people" (Gemini + Doubao critique). */
  const cnApproxM = t.match(/(?<![几\d.])([一二两三四五六七八九]?十|[一二两三四五六七八九]百|\d+0)\s*(几|多|来|余)\s*(?:个|名|位)?\s*(?:人|朋友|同事)/);
  const cnApproxPlayers = cnApproxM
    ? (() => { const base = /^\d/.test(cnApproxM[1]) ? digits(cnApproxM[1]) : cnNumberValue(cnApproxM[1]);
        return base + (cnApproxM[2] === '几' ? 5
          : cnApproxM[2] === '多' ? (base <= 10 ? 2 : 5) : 2); })()
    : null;
  const players = range ? Math.round((digits(range[1]) + digits(range[2])) / 2)
    : cnRange != null ? cnRange
    : specialPlayers != null ? specialPlayers
    : wordRange ? Math.round((wordNumberValue(wordRange[1]) + wordNumberValue(wordRange[2])) / 2)
    : cnApproxPlayers != null ? cnApproxPlayers
    : explicitPlayers !== undefined && !explicitIsComponent ? explicitPlayers
    : compositePlayers != null ? compositePlayers
    : barePlayers !== undefined ? barePlayers
    /* Word-number "or so" (bug 2026-12-30): "eight or so people" was
       null while digit "8 or so people" counted; anchored to a people
       noun so "eight or so rounds" never counts. */
    : anchoredNumber(t, '\\b(' + NUMWORD_RE + ')\\s+or so\\s+(?:people|players|friends|coworkers|colleagues|guests|strangers|of us)\\b', wordNumberValue)
      ?? anchoredNumber(t, '\\b(' + NUMWORD_RE + ')\\s+(?:people|players|friends|coworkers|colleagues|guests|strangers)\\b', wordNumberValue)
      ?? anchoredNumber(t, '\\b(' + NUMWORD_RE + ')\\s+of us\\b', wordNumberValue)
      ?? idiomPlayers
      /* "date night for two" / "game for two" / 双人游戏 (bug 2026-12-30)
         parsed as null. Ranked below every explicit count so
         "8 people, two-player game" stays 8, and the hours tail keeps
         "party for two hours" a duration (Gemini + Doubao critique). */
      ?? (/\b(?:game|party|night|date)\s+for\s+(?:two|2)\b(?!\s*(?:hours?|hrs?|minutes?|mins?))|\bfor\s+(?:two|2)\s+only\b|\btwo[- ]player\b|双人(?:游戏|对战|局)/.test(t) ? 2 : null)
      /* (?<!几): 几十个人/几百人 are vague and stay null — the 十/百
         inside must not be extracted as an exact 10/100. */
      ?? anchoredNumber(t, '(?<!几)([一二两三四五六七八九十百]+)\\s*(?:人|个朋友|个人|位)', cnNumberValue);
  // Duration: minutes, numeric hours (incl. decimals), and the word forms
  // judges actually type — "an hour and a half", "half an hour", 半小时,
  // 一个半小时. Hours used to parse as null and silently fall back to 45.
  /* Hyphenated duration adjectives (bug 2026-12-31): "90-minute game",
     "2-hour game", "two-hour game" and "ninety-minute game" were null —
     every unit pattern demanded whitespace before the unit, and the word
     forms demanded the plural. The hyphen is allowed and the singular
     unit counts, but "-old" ages ("2-hour-old cake") stay out, and the
     unit must not run into another word ("45 minimum" was 45 minutes).
     "last-minute" carries no number and never matches (Doubao + Qwen). */
  const minsMatch = t.match(/(?<![\d.])(\d[\d,]*(?:\.\d+)?)[-\s]*(minutes?|mins?|分钟)(?![a-z])(?![-\s]old\b)/);
  const hoursMatch = t.match(/(?<![\d.])(\d+(?:\.\d+)?|\.\d+)[-\s]*(hours?|hrs?|小时)(?![a-z])(?![-\s]old\b)/);
  const wordMins = minsMatch ? null
    : anchoredNumber(t, '\\b(' + NUMWORD_RE + ')[-\\s]+(?:minutes?|mins?)\\b(?![-\\s]old\\b)', wordNumberValue)
      ?? anchoredNumber(t, '([一二两三四五六七八九十百]+)\\s*分钟', cnNumberValue);
  const wordHours = hoursMatch ? null
    : anchoredNumber(t, '\\b(' + NUMWORD_RE + ')[-\\s]+(?:hours?|hrs?)\\b(?![-\\s]old\\b)', wordNumberValue)
      ?? anchoredNumber(t, '([一二两三四五六七八九十百]+)\\s*小时', cnNumberValue);
  /* Chinese hour forms (bug 2026-12-30): the most natural phrasing
     X个小时 parsed as null (两个小时), 1个小时 was even grabbed as
     1 player, and 三个半小时 fell through to bare 半小时 = 30.
     X个半小时 / X小时半 are X.5 hours (GPT + Doubao critique). */
  const cnHoursM = t.match(/(?:(\d+(?:\.\d+)?)|([一二两三四五六七八九十]+))\s*个?\s*(半)?\s*小时(半)?/);
  /* X个钟/钟头 is X hours (bug 2026-12-30): 一个钟/两个钟/一个钟头 were
     null and 三个半钟头 fell through to 半钟 = 30, while 半个钟头 and
     一个半钟头 worked. 个 is required so 八点钟 (8 o'clock) never
     becomes 8 hours; 两个钟头半 is 2.5h like 两个半小时. 一刻钟 is
     15 minutes, 三刻钟 45 (Gemini + Doubao critique). */
  const zhongM = t.match(/(?:(\d+(?:\.\d+)?)|([一二两三四五六七八九十]+))\s*个\s*(半)?\s*钟(?!表)头?(半)?/);
  const cnHours = cnHoursM
    ? ((cnHoursM[1] ? parseFloat(cnHoursM[1]) : cnNumberValue(cnHoursM[2]))
       + ((cnHoursM[3] || cnHoursM[4]) ? 0.5 : 0)) * 60
    : zhongM
      ? ((zhongM[1] ? parseFloat(zhongM[1]) : cnNumberValue(zhongM[2]))
         + ((zhongM[3] || zhongM[4]) ? 0.5 : 0)) * 60
      : null;
  const kezM = t.match(/(?:(\d)|([一二两三四]))\s*刻钟/);
  const kezMinutes = kezM
    ? (kezM[1] ? parseInt(kezM[1], 10) : cnNumberValue(kezM[2])) * 15 : null;
  /* h/m shorthand (bug 2026-12-30): 1h30 / 1h30m / 2h / 45m were null.
     Guards (GPT + Doubao): h must not start a word (2 hours is the long
     form), 45m must not be meters (45m meters / 45米), zero shorthand is
     not a duration. */
  const shortHM = t.match(/(?<![\d.])(\d+(?:\.\d+)?)\s*h(?![a-z])(?:\s*(\d{1,2})\s*m?(?![a-z0-9]))?/);
  const shortH = shortHM && parseFloat(shortHM[1]) > 0
    ? Math.round(parseFloat(shortHM[1]) * 60) + (shortHM[2] ? parseInt(shortHM[2], 10) : 0)
    : null;
  const shortMM = shortH == null
    ? t.match(/(?<![\d.])(\d+)\s*m(?![a-z0-9])(?!\s*(?:meters?|metres?|米))/) : null;
  const shortM = shortMM && parseInt(shortMM[1], 10) > 0 ? parseInt(shortMM[1], 10) : null;
  /* Duration ranges average like headcount ranges (bug 2026-12-30):
     "60-90 minutes" was 90 (and 60 players), "1-2 hours" 120,
     "one to two hours" 120, 一到两个小时 120, "45 minutes to an hour"
     summed to 105 as a compound, "an hour or two" was 60. Open bounds
     ("up to 2 hours", "at least an hour") are not ranges and keep
     their single value; clock/score ranges carry no duration unit and
     never match (Gemini + Doubao critique). */
  const durRangeM = t.match(/(?<![\d.])(\d[\d,]*)\s*(?:[-–~]|\bto\b|\bor\b)\s*(\d[\d,]*)\s*(minutes?|mins?|分钟|hours?|hrs?|小时)/)
    || t.match(/(?<![\d.])(\d[\d,]*)\s*(minutes?|mins?|分钟)\s+(?:to|or)\s+an?\s+hour\b/)
    || t.match(/\ban hour or two\b/)
    || t.match(/半小时\s*(?:到|至)\s*(?:一|1)\s*个?\s*小时/);
  const wordDurM = !durRangeM && (t.match(new RegExp('\\b(' + NUMWORD_RE + ')(?:\\s+(?:to|or)\\s+|\\s*-\\s*)(' + NUMWORD_RE + ')\\s+(minutes|mins|hours|hrs)\\b'))
    || t.match(/([一二两三四五六七八九十]+)\s*(?:到|至)\s*([一二两三四五六七八九十]+)\s*个?\s*(小时|分钟)/));
  const durRange = durRangeM
    ? (durRangeM[3] ? Math.round((digits(durRangeM[1]) + digits(durRangeM[2])) / 2
        * (/hour|hr|小时/.test(durRangeM[3]) ? 60 : 1))
      : durRangeM[2] ? Math.round((digits(durRangeM[1]) + 60) / 2)
      : /半小时/.test(durRangeM[0]) ? 45 : 90)
    : wordDurM
      ? (() => { const cn = /[一二两三四五六七八九十]/.test(wordDurM[1]);
          const lo = cn ? cnNumberValue(wordDurM[1]) : wordNumberValue(wordDurM[1]);
          const hi = cn ? cnNumberValue(wordDurM[2]) : wordNumberValue(wordDurM[2]);
          return lo < hi ? Math.round((lo + hi) / 2 * (/hour|hr|小时/.test(wordDurM[3]) ? 60 : 1)) : null; })()
      : null;
  /* Approximate durations (bug 2026-12-30): 十几分钟/三十多分钟/十来分钟
     were null (same estimator as headcounts), 一个多小时/两个多小时/
     半个多小时 were null （多 broke every hour pattern), and adjacent-
     numeral ranges 两三个小时/三四个小时 took the upper bound (180/240)
     while "2-3 hours" averaged to 150. X个多小时 is X hours and a bit
     (+15); 半个多小时 is just past half (+5, Doubao critique). */
  const cnApproxMinM = t.match(/(?<![几\d.])([一二两三四五六七八九]?十|\d+0)\s*(几|多|来|余)\s*分钟/);
  const cnApproxMinutes = cnApproxMinM
    ? (() => { const base = /^\d/.test(cnApproxMinM[1]) ? digits(cnApproxMinM[1]) : cnNumberValue(cnApproxMinM[1]);
        return base + (cnApproxMinM[2] === '几' ? 5
          : cnApproxMinM[2] === '多' ? (base <= 10 ? 2 : 5) : 2); })()
    : null;
  const cnDuoM = t.match(/(?:(\d+(?:\.\d+)?)|([一二两三四五六七八九十]+))\s*个多\s*(?:小时|钟头)/);
  const cnDuoMinutes = /半个多\s*(?:小时|钟头)/.test(t) ? 35
    : cnDuoM ? Math.round((cnDuoM[1] ? parseFloat(cnDuoM[1]) : cnNumberValue(cnDuoM[2])) * 60) + 15
    : null;
  const cnAdjM = t.match(/([一二两三四五六七八九])([一二两三四五六七八九])\s*个?\s*(小时|分钟)/);
  const cnAdjMinutes = cnAdjM
    && cnNumberValue(cnAdjM[2]) === cnNumberValue(cnAdjM[1]) + 1
    ? Math.round((cnNumberValue(cnAdjM[1]) + cnNumberValue(cnAdjM[2])) / 2
        * (cnAdjM[3] === '小时' ? 60 : 1))
    : null;
  /* Fraction-word hours (bug 2026-12-31): "two and a half hours" was
     null, "two and a half hour" fell through to bare "half hour" = 30,
     and "two point five hours" grabbed "five hours" = 300. The hours
     unit is required, so "two and a half players" never becomes a
     duration and clock phrases ("half past three") stay out; a half
     dozen before the unit ("two and a half dozen hours") does not
     match either (Gemini + GPT critique). */
  const fracHoursM = t.match(new RegExp(
    '\\b(\\d+|' + ONES_RE + ')[-\\s]+and[-\\s]+(?:a[-\\s]+)?(half|quarter|three[-\\s]quarters?)[-\\s]+hours?\\b'))
    || t.match(new RegExp('\\b(\\d+|' + ONES_RE + ')\\s+point\\s+(\\d|' + ONES_RE + ')\\s+hours?\\b'));
  const fracHours = fracHoursM
    ? (() => { const whole = /^\d+$/.test(fracHoursM[1]) ? parseInt(fracHoursM[1], 10)
          : WORD_ONES[fracHoursM[1]];
        if (whole == null) return null;
        if (/half|quarter/.test(fracHoursM[2]))
          return whole * 60 + (/half/.test(fracHoursM[2]) ? 30
            : /three/.test(fracHoursM[2]) ? 45 : 15);
        const tenth = /^\d$/.test(fracHoursM[2]) ? parseInt(fracHoursM[2], 10)
          : WORD_ONES[fracHoursM[2]];
        return tenth != null && tenth <= 9
          ? Math.round((whole + tenth / 10) * 60) : null; })()
    : null;
  let minutes = durRange != null ? durRange
    : cnAdjMinutes != null ? cnAdjMinutes
    : cnDuoMinutes != null ? cnDuoMinutes
    : cnApproxMinutes != null ? cnApproxMinutes
    : fracHours != null ? fracHours
    : minsMatch ? Math.round(parseFloat(minsMatch[1].replace(/,/g, '')))
    : wordMins != null ? wordMins
    : hoursMatch ? Math.round(parseFloat(hoursMatch[1]) * 60)
    : cnHours != null ? Math.round(cnHours)
    : wordHours != null ? wordHours * 60
    : shortH != null ? shortH
    : shortM != null ? shortM
    : kezMinutes != null ? kezMinutes
    : /hour and a half|一个半钟/.test(t) ? 90
    // Fractional hours (bug 2026-12-30): bare "half hour" / "a half hour"
    // parsed as null, "quarter of an hour" fell through to "an hour" = 60
    // (4x), and "half an hourglass" matched "half an hour". \b after hour
    // and the -long guard keep clock/object phrases out (Gemini + Doubao).
    // Fraction-of-an-hour forms (bug 2026-12-31): "three quarters of an
    // hour" / "half of an hour" / "a third of an hour" all fell through
    // to "an hour" = 60, and "three-quarter hour" matched the bare
    // quarter-hour rule = 15. The hour unit must sit right after the
    // fraction, so "three quarters of us, one hour" stays 60 and clock
    // phrases ("half past three", "quarter to four") stay out
    // (Doubao + Qwen critique).
    : /\bthree[-\s]quarters?[-\s]+(?:of\s+an?\s+)?hour\b/.test(t) ? 45
    : /\btwo[-\s]thirds[-\s]+(?:of\s+an?\s+)?hour\b/.test(t) ? 40
    : /\b(?:a|one)[-\s]third[-\s]+(?:of\s+an?\s+)?hour\b|\bthird\s+of\s+an?\s+hour\b/.test(t) ? 20
    : /\bquarter\s+(?:of\s+)?an?\s+hour\b(?![-\s]long)|\bquarter[- ]hour\b/.test(t) ? 15
    : /\bhalf\s+of\s+an?\s+hour\b|\bhalf[-\s]+(?:an?\s+)?hour\b(?!\s*glass)(?![-\s]setup)|半小时|半个小时|半个钟头?|半钟/.test(t) ? 30
    : /\b(?:an|one) hour\b|一小时|一个小时/.test(t) ? 60
    : null;
  /* Hour+minute compounds sum in every form (bug 2026-12-30): only the
     digit+digit pair summed before, so "an hour and fifteen minutes"
     was 15 and 一小时十五分钟 was 15. Bare 分 counts only right after
     an hour phrase (1小时30分) — alone it is a score (Doubao critique). */
  const hourPart = fracHours != null ? fracHours
    : hoursMatch ? Math.round(parseFloat(hoursMatch[1]) * 60)
    : cnHours != null ? Math.round(cnHours)
    : wordHours != null ? wordHours * 60
    : /\b(?:an|one) hour\b/.test(t) ? 60 : null;
  const fenM = hourPart != null
    ? t.match(/小时\s*(?:(\d+)|([一二两三四五六七八九十]+))\s*分(?!钟)/) : null;
  const minutePart = minsMatch ? Math.round(parseFloat(minsMatch[1].replace(/,/g, '')))
    : wordMins != null ? wordMins
    : fenM ? (fenM[1] ? parseInt(fenM[1], 10) : cnNumberValue(fenM[2])) : null;
  if (durRange == null && cnAdjMinutes == null && cnDuoMinutes == null
    && hourPart != null && minutePart != null) minutes = hourPart + minutePart;
  /* Bare minute tail (bug 2026-12-30): "an hour fifteen", "1 hour 30"
     and "2 hours 15" dropped the tail (60/60/120), while the same
     compound with "minutes" summed. The tail must sit directly after
     the hour phrase (a comma starts a new clause: "an hour, fifteen
     people" stays 15 players/60), be 1-59, and not be followed by a
     noun it could count ("1 hour 3 clues", "2 hours 15 players" —
     Gemini + Doubao critique). Only when no explicit minute part was
     already summed, so "2 hours and 15 minutes" never double-counts. */
  if (durRange == null && hourPart != null && minutePart == null) {
    const digitTail = t.match(/\bhours?\s+(?:and\s+)?(\d{1,2})\b(?=\s*(?:,|;|\.|$|\band\b|\bbut\b))/);
    /* Word-minute tail after any hour phrase (bug 2026-12-31): only
       "an/one hour fifteen" summed before; "two hours fifteen",
       "two hours and thirty" and "2 hours fifteen" dropped the tail.
       Countable nouns still block it ("two hours fifteen people"),
       and "two hours and a half" adds its half hour unless a dozen
       follows (Gemini + GPT critique). */
    /* Fraction tail (bug 2026-12-31): only "and a half" summed, so
       "an hour and a quarter" stayed 60 and "an hour and three
       quarters" read the bare word tail "three" as 3 minutes = 63.
       The fraction must carry its quarter(s) and outranks the bare
       tail; "an hour and three" alone is still a 3-minute tail
       (Doubao + Qwen critique). */
    const fracTailM = t.match(/\bhours?\s+and\s+(a\s+half|a\s+quarter|three\s+quarters?)\b(?!\s+dozen\b)/);
    const halfTail = fracTailM
      ? (/half/.test(fracTailM[1]) ? 30 : /three/.test(fracTailM[1]) ? 45 : 15) : null;
    const wordTail = !digitTail && halfTail == null && t.match(new RegExp(
      '\\b(?:(?:an|one) hour|(?:\\d+|' + NUMWORD_RE + ') hours?)\\s+(?:and\\s+)?(' + NUMWORD_RE + ')\\b'
      + '(?!\\s+(?:people|players|friends|guests|coworkers|colleagues|strangers|clues|games|drinks|rounds|points)\\b)'));
    const tail = halfTail != null ? halfTail
      : digitTail ? parseInt(digitTail[1], 10)
      : wordTail ? wordNumberValue(wordTail[1]) : null;
    if (tail != null && tail >= 1 && tail <= 59) minutes = hourPart + tail;
  }
  /* Quiet / interaction style (bug 2026-12-30): "quiet please", "not too
     loud", "no shouting", "thin walls", "baby sleeping next door", 别太吵
     and 不要吵到邻居 all parsed as icebreaker/medium, so loud games stayed
     eligible; cooperative/co-op/no-competition and competitive/head-to-head
     likewise fell through to icebreaker. Quiet is a noise ceiling, not a
     genre: it lowers energy and only suggests chill as a vibe fallback, so
     deductive/chaos/strategy keywords still win the vibe ("quiet mystery"
     stays deductive, "chaotic but no shouting" stays chaos), and an
     explicit high-energy ask beats the quiet inference ("not too loud,
     but high-energy"). Traps (GPT + Doubao critique): "quietly confident"
     (\bquiet\b only), "too quiet, want loud", 别太安静, "thin walls don't
     matter", 邻居不在家可以吵, "not cooperative", "don't want a
     non-competitive game", "competitive salary" (anchored by requiring a
     game/group context or sentence-final position is too fragile — instead
     salary/price nouns right after competitive block it). */
  const qt = t
    .replace(/\btoo quiet\b/g, ' ')
    .replace(/\bthin walls?\s+(?:don't|do not|doesn't|does not)\s+matter\b/g, ' ')
    .replace(/\bnot\s+(?:a\s+)?no[- ]shouting\b/g, ' ')
    .replace(/邻居不在家|邻居不在/g, ' ');
  const quietAsk = positiveHit(qt, '\\bquiet\\b|安静')
    || /\b(?:not too loud|no shouting|no screaming|keep (?:it|the noise) down|thin walls?|baby (?:is )?sleeping|sleeping baby|don'?t wake the baby|neighbors? (?:will|would|might) complain|don'?t disturb (?:the )?neighbors?)\b/.test(qt)
    || /别太吵|不要太吵|不能太吵|别吵到|不要吵到|怕吵到|吵到邻居|邻居投诉|宝宝睡了|孩子睡了|别吵醒|不要吵醒/.test(qt);
  const coopAsk = positiveHit(t, 'cooperative|co-op|合作')
    || (/\b(?:no|not|non[- ]?|without)\s*(?:competition|competitive)\b|不要对抗|不对抗|无对抗|没有对抗/.test(t)
      && !/\b(?:don't|do not|doesn't|does not)\s+want\s+(?:a\s+)?(?:no|non[- ]?)\s*(?:competition|competitive)\b/.test(t));
  const versusAsk = positiveHit(t, 'competitive(?!\\s+(?:salary|price|pricing|market|rates?))|head[- ]to[- ]head|对抗')
    && !/\b(?:no|not|non[- ]?|without)\s*(?:competition|competitive)\b|不要对抗|不对抗|无对抗|没有对抗/.test(t);
  const vibe = positiveHit(t, 'deduct|mystery|推理|狼人') ? 'deductive'
    : positiveHit(t, 'chaos|chaotic|wild|crazy|疯|闹') ? 'chaos'
    : positiveHit(t, 'strategy|策略|博弈') || versusAsk ? 'strategy'
    : positiveHit(t, 'chill|cozy|relax|安静|放松') || quietAsk || coopAsk ? 'chill'
    : positiveHit(t, 'icebreaker|strangers|破冰|陌生人') ? 'icebreaker'
    : null;
  // Explicit "low/high energy" used to parse as nothing and silently fall
  // back to the form's medium (bug 2026-12-29). positiveHit keeps negated
  // forms ("not low energy, we are pumped") from winning. An explicit
  // high-energy ask outranks the quiet inference; quiet outranks medium.
  const energy = positiveHit(t, 'tired|sleepy|exhausted|low[- ]energy|low[- ]key|累|困') ? 'low'
    : positiveHit(t, 'hype|loud|pumped|rowdy|high[- ]energy|lots of energy|嗨|兴奋') ? 'high'
    : quietAsk ? 'low'
    : positiveHit(t, 'medium energy|中等') ? 'medium' : null;
  const constraints = [];
  /* Hard-constraint phrasing (bug 2026-12-29: "I don't drink alcohol" missed
     the no-drinking wall and a drinking game was recommended). Judges write
     sober / alcohol-free / non-drinker / social anxiety, not just the exact
     label. Denied forms are stripped first so "not sober", "alcohol-free
     isn't required", "shy-friendly not needed", 不戒酒 never trigger; a
     near-miss preference ("don't drink much") is not a hard wall either.
     Gemini + DeepSeek critique: lock both apostrophe forms and ZH pairs. */
  const ct = t
    .replace(/\b(not|never|isn't|is not|aren't|are not|ain't)\s+(a\s+)?(sober|alcohol[- ]free|teetotal\w*|non[- ]?drinkers?|abstinent|socially anxious)\b/g, ' ')
    .replace(/\b(alcohol[- ]free|sober|no[- ]drinking|shy[- ]friendly|social anxiety)\s+(is\s+)?(not|isn't|isnt)\s+(required|needed|necessary|an issue|a problem)\b/g, ' ')
    .replace(/\bno\s+(social anxiety|need to be sober)\b/g, ' ')
    .replace(/\b(don't|do not|doesn't|does not)\s+drink\s+(much|a lot|heavily)\b/g, ' ')
    // Permission / no-restriction statements are not bans (Doubao + Qwen
    // critique 2026-12-29): "no alcohol restrictions", "drinking is fine",
    // "not a dry event" must never arm the wall they deny.
    .replace(/\bno\s+(alcohol|drinking|booze)\s+(restrictions?|bans?|limits?|rules?)\b/g, ' ')
    .replace(/\b(alcohol|drinking|booze|drinks)\s+(is|are)\s+(fine|allowed|welcome|ok|okay|permitted)\b/g, ' ')
    .replace(/\b(not|isn't|is not|never)\s+(a\s+)?dry\b/g, ' ')
    // Third phrasing batch guards (GPT critique 2026-12-29): wanting no ban,
    // alcohol being not-unwelcome, and "not required / don't need" state a
    // lack of requirement, not a prohibition — none may arm the wall.
    // ("no-drinking required", hyphenated, still means the wall is required.)
    .replace(/\b(don't|do not|doesn't|does not)\s+want\s+(to\s+)?(ban|restrict|limit)\s+(alcohol|booze|drinking)\b/g, ' ')
    .replace(/\b(don't|do not|doesn't|does not)\s+want\s+(any\s+)?(alcohol|booze|drinking)\s+(restrictions?|bans?|limits?|rules?)\b/g, ' ')
    .replace(/\b(alcohol|booze|drinks?)\s+(is\s+)?not\s+unwelcome\b/g, ' ')
    .replace(/\bno drinking required\b|\b(alcohol|drinking|booze)\s+(is\s+)?(not|isn't|isnt)\s+required\b/g, ' ')
    .replace(/\b(don't|do not|doesn't|does not)\s+need\s+(any\s+)?(alcohol|booze)\b/g, ' ')
    .replace(/\b(nobody|no one|none of us)\s+drinks?\s+(much|a lot|heavily|often)\b/g, ' ')
    .replace(/\b(nobody|no one|none of us)\s+drinks?\s+except\b[^,.]*/g, ' ')
    .replace(/不戒酒|不是不能喝酒|不用戒酒|没社恐|没有社交焦虑/g, ' ')
    // Moderation / double negatives are not abstinence (GPT + Doubao
    // critique 2026-12-30): 不想喝太多 / 不能喝太多 / 不是不能喝 must not
    // arm the wall the new 不想喝酒 / 不能喝 triggers below would catch.
    .replace(/不想喝太多|不想多喝|不能喝太多|不能多喝|不是不能喝|没有酒精过敏|不对酒精过敏/g, ' ')
    .replace(/\b(not|no|isn't|is not)\s+(an?\s+)?(alcohol allergy|allergic to alcohol)\b/g, ' ');
  /* Second phrasing gap (bug 2026-12-29): "we are not drinking tonight",
     "won't be drinking", "can't drink", "no booze", "dry event", "without
     alcohol", "alcohol is not allowed" all missed the wall and a drinking
     game was recommended with a "drinks are optional" script. "dry" only
     counts with an event noun (dry run / dry humor / dry martini are not
     bans); identity alone (pregnant, designated driver, kids present) is
     never inferred into a constraint. */
  if (/no.?drink|don't drink|do not drink|doesn't drink|does not drink|no alcohol|alcohol[- ]free|\bsober\b|non[- ]?drinkers?|abstain|teetotal|zero[- ]proof|mocktails? only|不喝酒|无酒精|戒酒|不能喝酒|不饮酒|滴酒不沾|不沾酒|忌酒|禁酒|禁止饮酒|别喝酒|不许喝酒/.test(ct)
    || /(?:\bnot\b|n't|\bnever\b|\bno longer\b)\s+(be\s+)?drinking\b/.test(ct)
    || /\b(won't|will not|can't|cannot|can not|couldn't|never)\s+(be\s+)?drink\b/.test(ct)
    || /\bno booze\b|\bwithout (alcohol|booze)\b|\bavoid(ing)? alcohol\b/.test(ct)
    || /\b(alcohol|booze|drinking)\s+(is\s+)?(not allowed|banned|prohibited|forbidden)\b/.test(ct)
    || /\bdry\s+(event|party|night|table|venue|january)\b|\bkeep it dry\b/.test(ct)
    /* Third batch (bug 2026-12-29): "nobody drinks", "no one drinks alcohol
       here", "we don't want alcohol", "alcohol not welcome" all missed the
       wall. Near-misses above ("nobody drinks much", "except Alex",
       "don't need alcohol") are stripped first and never trigger. */
    || /\b(nobody|no one|none of us)\s+(drinks|is drinking|are drinking)\b/.test(ct)
    || /\b(don't|do not|doesn't|does not)\s+want\s+(any\s+)?(alcohol|booze|drinking)\b/.test(ct)
    || /\b(alcohol|booze|drinks?)\s+(is\s+)?(not welcome|unwelcome)\b/.test(ct)
    || /没人喝酒|无人饮酒|不要酒精|不要喝酒/.test(ct)
    /* Fourth batch (bug 2026-12-30): the most natural Chinese phrasings —
       不想喝酒 / 不打算喝酒 / 谢绝饮酒 / 酒精过敏 / 不能喝 / 今晚不喝 —
       all missed the wall, as did English alcohol allergy. Moderation
       near-misses (不想喝太多, 不能喝太多, 不是不能喝) are stripped above;
       想喝酒 (wanting a drink) never triggers. */
    || /不想喝酒|不想饮酒|不打算喝酒|不准备喝酒|谢绝饮酒|酒精过敏|酒精不耐受|不能饮酒|不会喝酒|不碰酒|一滴酒都不喝|不沾酒|今晚不喝|今天不喝|不喝了/.test(ct)
    || /不能喝(?![太多少])|不想喝(?=[，。,.!！\s]|$)/.test(ct)
    || /\b(alcohol allergy|allergic to alcohol|no alcohol for me)\b/.test(ct)
    || /\b(can't|cannot|can not)\s+have\s+(any\s+)?alcohol\b/.test(ct)
    || /\b(don't|do not)\s+consume\s+alcohol\b/.test(ct)) {
    constraints.push('no-drinking');
  }
  // Negation is clause-scoped, not a whole-text veto (bug 2026-12-30):
  // "not shy, but two introverts" and "two shy, rest not shy" dropped the
  // constraint entirely, while "not shy at all" / "no introverts" /
  // "没有一个是内向的" must still add nothing. \bshy\b keeps "unshy" and
  // "shyness isn't an issue" from triggering (Gemini + Doubao critique).
  /* Spotlight aversion is the same hard wall stated as a preference
     (bug 2026-12-30): "I hate performing, no spotlight", "stage fright",
     "don't want to be center of attention", 不想表演/怕尴尬 all missed it
     and spotlight games stayed eligible. Polarity matters (Doubao +
     Gemini critique): "love performing, spotlight please", "don't hate
     performing" and a reversed past ("used to hate performing, but now
     love the spotlight") must not trigger; one member's aversion still
     arms the group wall, since the wall protects that member. */
  const st = ct
    .replace(/\bused to\s+(?:hate|dislike|dread)\b[^,.]*(?:,|\bbut\b)/g, ' ')
    .replace(/\b(?:don't|do not|doesn't|does not)\s+(?:hate|mind)\s+performing\b/g, ' ');
  const spotlightAverse = /\bstage fright\b|\bperformance anxiety\b/.test(st)
      || /\b(?:hate|hates|dislike|dislikes|dread|dreads|afraid of|scared of|terrified of)\s+(?:performing|being watched|being (?:the )?(?:center|centre) of attention|the spotlight)\b/.test(st)
      || /\b(?:don't|do not|doesn't|does not|never)\s+(?:want to|wanna)\s+(?:perform|be (?:the )?(?:center|centre) of attention|be in the spotlight)\b/.test(st)
      || /\bno\s+(?:spotlight|performing|solo (?:singing|acting|performing|performance))\b/.test(st)
      || /\b(?:avoid|keep (?:me|us|them|him|her) out of)\s+(?:the\s+)?spotlight\b/.test(st)
      || /\bdon't make (?:me|us|them|him|her) perform\b/.test(st)
      || /不想表演|不要表演|不想出风头|怕尴尬|不想成为焦点|怕被围观|不想被围观|表演焦虑/.test(st);
  if (spotlightAverse
    || positiveHit(ct, '\\bshy\\b|\\bintrovert|social anxiety|socially anxious|社恐|害羞|内向|社交焦虑|怕生')) {
    constraints.push('shy-friendly');
  }
  return { players, minutes,
    vibe: vibe || 'icebreaker', energy: energy || 'medium', constraints,
    explicit: { players: players != null, minutes: minutes != null, vibe: !!vibe, energy: !!energy } };
}

/* A verdict belongs to a context, not just a game: "loved it with 4 chill
   friends" must not erase "meh with 10 loud coworkers". Latest verdict wins
   only within the same game+context; other contexts keep a weaker vote. */
function contextKey(need) {
  const n = need || {};
  const bucket = !n.players ? 'any' : n.players <= 4 ? 'small' : n.players <= 8 ? 'mid' : 'large';
  return [n.vibe || 'any', bucket, [...(n.constraints || [])].sort().join('+') || 'none'].join('|');
}
function upsertVerdict(memory, entry) {
  const list = Array.isArray(memory) ? memory.slice() : [];
  const i = list.findIndex(m => m.game === entry.game && (m.context || null) === (entry.context || null));
  if (i >= 0) list[i] = entry; else list.push(entry);
  return list.slice(-50); // bounded memory: oldest verdicts fall off
}

/* Big-group table split (Doubao + Qwen critique 2026-12-29): groups run to
   30 but no game seats more than 24, so 25-30 used to be penalized against
   every game. Split into the fewest balanced tables that each stay inside
   the game's [min,max] — never force a split that breaks the range. When no
   split seats everyone, say so and give the closest honest option: the most
   people seatable (max tables x max seats, each table >= min) plus the
   leftover count, instead of silently pretending it fits. */
function splitTables(players, game) {
  const p = Math.round(Number(players) || 0);
  const [min, max] = game.players;
  const balanced = (total, k) => {
    const base = Math.floor(total / k), rem = total % k;
    return Array.from({ length: k }, (_, i) => base + (i < rem ? 1 : 0));
  };
  if (p >= min && p <= max) {
    return { needed: false, feasible: true, tables: [p], leftover: 0,
      note: 'One table of ' + p + ' — inside the ' + min + '–' + max + ' range.' };
  }
  if (p < min) {
    return { needed: false, feasible: false, tables: [], leftover: p,
      note: 'Needs at least ' + min + ' players — you are ' + (min - p) + ' short; no split fixes that.' };
  }
  for (let k = Math.ceil(p / max); k <= Math.floor(p / min); k++) {
    const tables = balanced(p, k);
    if (tables.every(t => t >= min && t <= max)) {
      return { needed: true, feasible: true, tables, leftover: 0,
        note: 'Split into ' + k + ' tables (' + tables.join(' + ') + ') — every table inside the ' + min + '–' + max + ' range, nobody left out.' };
    }
  }
  const k = Math.max(1, Math.floor(p / min));
  const seated = Math.min(p, k * max);
  const tables = balanced(seated, k).filter(t => t >= min && t <= max);
  const seatedOk = tables.reduce((a, t) => a + t, 0);
  return { needed: true, feasible: false, tables, leftover: p - seatedOk,
    note: 'Cannot seat all ' + p + ' at ' + min + '–' + max + ' per table. Closest honest option: '
      + tables.length + ' table(s) (' + tables.join(' + ') + ') seating ' + seatedOk
      + ', with ' + (p - seatedOk) + ' person(s) rotating in or hosting — pick a wider-range game to seat everyone.' };
}

function recommend(need, memory, exclude) {
  const ctx = contextKey(need);
  const verdictOf = (game, verdict, sameCtx) => (memory || []).some(m =>
    m.game === game && m.verdict === verdict &&
    (sameCtx ? m.context === ctx : m.context !== ctx));
  const excludedNames = new Set(exclude || []);
  const constraints = need.constraints || [];
  const scored = GAMES.map(g => {
    let score = 0; const why = []; const whyNot = []; let excluded = false;
    // Hard constraints first: a stated constraint must never be violated by the pick.
    if (constraints.includes('no-drinking') && g.drinking) {
      excluded = true; whyNot.push('excluded by your no-drinking constraint');
    }
    if (constraints.includes('shy-friendly')) {
      if (g.performance === 'high') { excluded = true; whyNot.push('excluded by your shy-friendly constraint: too much spotlight'); }
      else if (g.performance === 'low') { score += 14; why.push('shy-friendly: no solo spotlight'); }
    }
    const split = splitTables(need.players, g);
    if (need.players >= g.players[0] && need.players <= g.players[1]) { score += 40; why.push('fits ' + need.players + ' players'); }
    else if (split.feasible) { score += 40; why.push('fits ' + need.players + ' players split as ' + split.tables.join(' + ')); }
    else { score -= 25; whyNot.push('built for ' + g.players[0] + '–' + g.players[1] + ' players'); }
    if (g.vibes.includes(need.vibe)) { score += 30; why.push('matches the ' + need.vibe + ' vibe'); }
    else whyNot.push('not a ' + need.vibe + ' game');
    if (need.minutes && g.minutes <= need.minutes) { score += 15; why.push('done in ~' + g.minutes + ' min'); }
    else if (need.minutes) { score -= 10; whyNot.push('needs ~' + g.minutes + ' min, over your ' + need.minutes); }
    if (g.energy === need.energy) score += 10;
    // Tie-break: closer duration fit wins, so an 18-game catalogue does not
    // collapse into alphabetical-order 95-point ties.
    if (need.minutes) score += Math.max(0, 6 - Math.abs(need.minutes - g.minutes) / 10);
    if (verdictOf(g.name, 'loved', true)) { score += 8; why.push('your crew loved it in a group like this'); }
    else if (verdictOf(g.name, 'loved', false)) { score += 3; why.push('loved in a different group, weaker signal'); }
    if (verdictOf(g.name, 'meh', true)) { score -= 12; whyNot.push('rated meh in a group like this'); }
    else if (verdictOf(g.name, 'meh', false)) { score -= 4; whyNot.push('rated meh in a different group'); }
    return { game: g, score: excluded ? -999 : score, why, whyNot, excluded };
  }).sort((a, b) => b.score - a.score);
  // Hard constraints are a wall, not a score penalty: a constraint-excluded
  // game must never become the pick, even after every compliant game has
  // been rerolled away (bug found 2026-12-29: the -999 score still won
  // once the compliant pool was exhausted, offering a drinking game to a
  // no-drinking group). Excluded games may only appear in alternatives,
  // flagged excluded with their reason — visible, never selectable.
  const candidates = scored.filter(a => !excludedNames.has(a.game.name) && !a.excluded);
  const altOf = a => ({
    name: a.game.name, score: a.score, excluded: a.excluded,
    reason: a.whyNot[0] || a.why[0] || 'close second',
  });
  if (!candidates.length) {
    return { game: null, score: null, why: [], whyNot: [], excluded: false,
      alternatives: scored.filter(a => !excludedNames.has(a.game.name)).slice(0, 3).map(altOf),
      exhausted: true,
      rerolled: [...excludedNames] };
  }
  const best = candidates[0];
  best.tables = splitTables(need.players, best.game);
  best.exhausted = false;
  best.rerolled = [...excludedNames];
  best.alternatives = scored
    .filter(a => a !== best && !excludedNames.has(a.game.name))
    .slice(0, 3).map(altOf);
  return best;
}

/* Whole-evening orchestration: warm-up -> main -> closer inside the time
   budget, hard constraints re-checked on EVERY segment (not just the main
   pick), rerolled games excluded everywhere. Segment minutes are each
   game's REAL catalogue minutes — never budget fractions (bug 2026-12-29:
   a 50-min main game was shown as 36 min, a 10-min warm-up as 12 or 6, so
   the cue sheet promised unplayable lengths). Warm-up/closer must fit the
   remaining budget AND the player count (table-split feasible for 25-30,
   GPT + Kimi critique); catalogue minutes exclude setup/transitions, which
   the note charges to the spare. If only the main game honestly fits, the
   plan degrades to one act; a main game over budget says so exactly. */
function planEvening(rec, need, exclude) {
  const budget = need.minutes || 45;
  const constraints = need.constraints || [];
  const main = rec.game;
  if (!main) return { segments: [], total: 0, budget, degraded: true,
    note: 'No game left to orchestrate — reset the rerolls.' };
  const seg = (role, g, why, transition) => {
    const tables = splitTables(need.players, g);
    return { role, name: g.name, minutes: g.minutes, why, transition,
      tables: tables.needed || !tables.feasible ? tables.note : null };
  };
  const single = note => ({ segments: [seg('main', main, 'the one game, done properly',
      'Opening: "Tonight we play ' + main.name + ' — ' + main.fit + '."')],
    total: main.minutes, budget, degraded: true, note });
  if (main.minutes > budget) {
    return single('Heads up: ' + main.name + ' alone needs ~' + main.minutes
      + ' min — ' + (main.minutes - budget) + ' min over your ' + budget
      + ' min budget. It is not shrunk to fake a fit; extend the budget or reroll.');
  }
  if (budget < 30) {
    return single('Budget too tight for three acts — one game, done well, beats three rushed ones.');
  }
  const banned = new Set([...(exclude || []), main.name]);
  const pool = GAMES.filter(g => !banned.has(g.name)
    && !(constraints.includes('no-drinking') && g.drinking)
    && !(constraints.includes('shy-friendly') && g.performance === 'high')
    && splitTables(need.players, g).feasible);
  const remaining = budget - main.minutes;
  const warmCands = pool.slice().sort((a, b) =>
    (a.performance === 'low' ? 0 : 1) - (b.performance === 'low' ? 0 : 1)
    || a.minutes - b.minutes);
  const closerCands = pool.slice().sort((a, b) =>
    (a.energy === 'low' ? 0 : 1) - (b.energy === 'low' ? 0 : 1)
    || (a.performance === 'low' ? 0 : 1) - (b.performance === 'low' ? 0 : 1)
    || a.minutes - b.minutes);
  // Pick the fullest honest pair: warm-up stays light (<=20 min), closer
  // lands soft (<=30), low-spotlight/low-energy preferred via penalties —
  // but never at the cost of rescaling a game to fill the budget.
  let warmup = null, closer = null, bestScore = -Infinity;
  for (const w of warmCands) {
    if (w.minutes > 20) continue;
    for (const c of closerCands) {
      if (c.name === w.name || c.minutes > 30) continue;
      if (w.minutes + c.minutes > remaining) continue;
      const score = w.minutes + c.minutes
        - (w.performance === 'low' ? 0 : 10)
        - (c.energy === 'low' ? 0 : 10)
        - (c.performance === 'low' ? 0 : 5)
        + (w.vibes.includes(need.vibe) ? 5 : 0);
      if (score > bestScore) { bestScore = score; warmup = w; closer = c; }
    }
  }
  if (!warmup || !closer) {
    return single('Only the main game fits honestly in ' + budget + ' min at its real ~'
      + main.minutes + ' min — no warm-up + closer pair fits the remaining '
      + remaining + ' min for ' + need.players + ' players, so no acts were squeezed in.');
  }
  const total = warmup.minutes + main.minutes + closer.minutes;
  const badge = constraints.length ? ' (' + constraints.join(' + ') + ' still honored)' : '';
  const spare = budget - total;
  return { segments: [
    seg('warm-up', warmup, warmup.fit,
      'Opening: "We start light with ' + warmup.name + ' — ' + warmup.fit + '."'),
    seg('main', main, rec.why[0] || main.fit,
      'After ' + warmup.name + ' loosens the table: "Now the main event — '
        + main.name + '."' + badge),
    seg('closer', closer, closer.fit,
      'Winding down from ' + main.name + ': "Last one, easy landing — '
        + closer.name + '."' + badge),
  ], total, budget, degraded: false,
    note: 'Segment minutes are each game\'s real catalogue length (setup and transitions '
      + 'come out of the ' + spare + ' spare min).'
      + (spare < 5 ? ' Spare is thin — start on time.' : '') };
}

/* Host cue sheet + honest overrun trim (GPT + Kimi critique 2026-12-29):
   offsets are recomputed from the actual segment minutes every time — never
   stored — so a reroll can never leave stale cues. Trimming DROPS whole acts
   (closer first, then warm-up); it never rescales a game below its catalogue
   minutes and never swaps games, so hard constraints that held for the plan
   still hold — verified against the catalogue below, not asserted. If even
   the main game alone cannot absorb the lateness, say so. */
function cueSheet(plan) {
  let at = 0;
  const rows = (plan.segments || []).map(s => {
    const row = { role: s.role, name: s.name, minutes: s.minutes,
      start: at, end: at + s.minutes, cue: s.transition };
    at = row.end;
    return row;
  });
  return { rows, total: at, budget: plan.budget,
    spare: Math.max(0, (plan.budget || 0) - at) };
}
function trimPlan(plan, lateMinutes, constraints) {
  const late = Math.max(0, Math.round(Number(lateMinutes) || 0));
  let kept = (plan.segments || []).map(s => ({ ...s }));
  let toCut = Math.max(0, (plan.total || 0) + late - (plan.budget || 0));
  const cuts = [];
  for (const role of ['closer', 'warm-up']) {
    if (toCut <= 0) break;
    const s = kept.find(x => x.role === role);
    if (!s) continue;
    kept = kept.filter(x => x !== s);
    toCut -= s.minutes;
    cuts.push({ role, name: s.name, cutMinutes: s.minutes, leftMinutes: 0, dropped: true });
  }
  const total = kept.reduce((a, s) => a + s.minutes, 0);
  const cons = constraints || [];
  const constraintsHonored = kept.every(s => {
    const g = GAMES.find(x => x.name === s.name);
    if (!g) return false;
    if (cons.includes('no-drinking') && g.drinking) return false;
    if (cons.includes('shy-friendly') && g.performance === 'high') return false;
    return true;
  });
  const overBy = Math.max(0, toCut);
  return { segments: kept, total, budget: plan.budget, lateMinutes: late,
    cuts, feasible: overBy === 0, overBy, constraintsHonored,
    note: overBy === 0
      ? (cuts.length ? 'Running late: drop ' + cuts.map(c => 'the ' + c.role + ' (' + c.name + ')').join(' and ')
          + ' — the main game keeps its full catalogue length, hard constraints unchanged.'
        : 'No trim needed — the spare minutes absorb it.')
      : 'Even dropping every side act, this runs ' + overBy + ' min over — extend the budget or reroll a shorter main game; no game was shrunk and no constraint was bent to fake a fit.' };
}

function hostScript(rec, need) {
  const g = rec.game;
  return [
    'Opening (read aloud): "Tonight we play ' + g.name + ' — ' + g.fit + '."',
    'Turn order: youngest first, then clockwise; host keeps time (' + g.minutes + ' min total).',
    'Twist: halfway through, everyone may swap one rule by majority vote.',
    (need.constraints || []).includes('no-drinking')
      ? 'Care rule: alcohol-free table — soft drinks and snacks only, no exceptions.'
      : 'Care rule: drinks are optional and capped; soft-drink downgrade any time, no questions.',
    'Exit ramp: anyone can call "last round" once — the game ends gracefully after it.',
  ];
}

/* Runs the agent network locally, emitting one JSON message per hop so the
   interface can visualize agent-to-agent delegation. */
function runNetwork(need, memory, exclude) {
  const messages = [];
  const say = (from, to, payload) => messages.push({ from, to, payload });
  say('visitor', 'party_host', need);
  say('party_host', 'need_parser', { text: need.text || '' });
  // Explicit facts in the free text win over form defaults: a judge who only
  // types "8 coworkers, mystery, 30 minutes" must not be silently overridden.
  // Validation never silently rewrites: every clamp/fallback/drop is recorded
  // in warnings as original -> final, and text-vs-form conflicts are listed.
  const warnings = [];
  const conflicts = [];
  if (String(need.text || '').length > TEXT_MAX) {
    warnings.push({ field: 'text', original: String(need.text).length + ' chars',
      final: TEXT_MAX + ' chars', reason: 'truncated to length limit' });
  }
  const fromText = parseNeed(need.text);
  const raw = {
    players: fromText.explicit.players ? fromText.players : (need.players || 6),
    minutes: fromText.explicit.minutes ? fromText.minutes : (need.minutes || 45),
    vibe: fromText.explicit.vibe ? fromText.vibe : (need.vibe || fromText.vibe),
    energy: fromText.explicit.energy ? fromText.energy : (need.energy || fromText.energy),
  };
  for (const f of ['players', 'minutes', 'vibe', 'energy']) {
    if (fromText.explicit[f] && need[f] != null && String(need[f]) !== String(fromText[f])) {
      conflicts.push({ field: f, form: need[f], text: fromText[f], winner: 'text' });
    }
  }
  const clampInt = (field, value, lo, hi, fallback) => {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) {
      warnings.push({ field, original: value, final: fallback, reason: 'not a number, fell back' });
      return fallback;
    }
    const c = Math.min(hi, Math.max(lo, n));
    if (c !== n) warnings.push({ field, original: n, final: c, reason: 'clamped to ' + lo + '–' + hi });
    return c;
  };
  const pick = (field, value, allowed, fallback) => {
    if (allowed.includes(value)) return value;
    warnings.push({ field, original: value, final: fallback, reason: 'not in allowed values' });
    return fallback;
  };
  // Hard constraints from text/form survive validation; only unknown labels drop.
  const keptConstraints = [];
  for (const c of [...new Set([...(need.constraints || []), ...fromText.constraints])]) {
    if (CONSTRAINTS.includes(c)) keptConstraints.push(c);
    else warnings.push({ field: 'constraints', original: c, final: null, reason: 'unknown constraint dropped' });
  }
  const parsed = {
    players: clampInt('players', raw.players, 2, 30, 6),
    minutes: clampInt('minutes', raw.minutes, 5, 240, 45),
    vibe: pick('vibe', raw.vibe, VIBES, 'icebreaker'),
    energy: pick('energy', raw.energy, ENERGIES, 'medium'),
    constraints: keptConstraints,
    sources: {
      players: fromText.explicit.players ? 'text' : 'form',
      minutes: fromText.explicit.minutes ? 'text' : 'form',
      vibe: fromText.explicit.vibe ? 'text' : 'form',
      energy: fromText.explicit.energy ? 'text' : 'form',
    },
    warnings,
    conflicts,
  };
  say('need_parser', 'party_host', parsed);
  say('party_host', 'memory_keeper', { action: 'recall' });
  say('memory_keeper', 'party_host', { remembered: (memory || []).length + ' past verdict(s), stored only in this browser' });
  say('party_host', 'game_recommender', parsed);
  const rec = recommend(parsed, memory, exclude || need.exclude || []);
  say('game_recommender', 'party_host', { game: rec.game ? rec.game.name : null, score: rec.score,
    why: rec.why, misfit: rec.game ? rec.game.misfit : null, exhausted: !!rec.exhausted,
    rerolled: rec.rerolled || [], constraints: parsed.constraints, alternatives: rec.alternatives });
  say('party_host', 'round_host', { game: rec.game ? rec.game.name : null, players: parsed.players });
  const plan = planEvening(rec, parsed, exclude || need.exclude || []);
  const script = rec.game ? hostScript(rec, parsed)
    : [parsed.constraints.length
        ? 'No constraint-safe game is left: every compliant game was rerolled away, and your '
          + parsed.constraints.join(' + ') + ' constraint was not bent to fill the gap. '
          + 'Reset the rerolls, or untick a hard constraint yourself, and Barry will deal a fresh hand.'
        : 'Every game was rerolled away. Reset the rerolls and Barry will deal a fresh hand.'];
  const cues = cueSheet(plan);
  const lateTrim = trimPlan(plan, 10, parsed.constraints);
  say('round_host', 'party_host', { script,
    plan: plan.segments.map(s => s.role + ': ' + s.name + ' (' + s.minutes + ' min)'),
    tables: rec.tables ? rec.tables.note : null,
    cueSheet: cues.rows.map(r => '+' + r.start + '–' + r.end + ' min ' + r.role + ': ' + r.name),
    lateTrim10: lateTrim.note,
    total: plan.total, budget: plan.budget, degraded: plan.degraded });
  return { need: parsed, recommendation: rec, script, plan, cueSheet: cues, lateTrim, tables: rec.tables || null, messages };
}

/* Shareable plan link: versioned, allowlist-only payload in the URL hash.
   Only the parsed need + rerolled game names travel — never the free text,
   never memory verdicts, never any BYOK key (GPT + DeepSeek critique
   2026-12-29). Decoding is strict: unknown fields/games drop with warnings,
   malformed payloads return null instead of crashing or silently guessing. */
function encodeShareState(need, rerolled) {
  const names = new Set(GAMES.map(g => g.name));
  const payload = { v: 1,
    p: need.players, m: need.minutes, vibe: need.vibe, e: need.energy,
    c: (need.constraints || []).filter(c => CONSTRAINTS.includes(c)),
    x: [...new Set(rerolled || [])].filter(n => names.has(n)) };
  const json = JSON.stringify(payload);
  const b64 = typeof Buffer !== 'undefined'
    ? Buffer.from(json, 'utf8').toString('base64')
    : btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeShareState(encoded) {
  try {
    const s = String(encoded || '');
    if (!s || s.length > 2000 || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
    const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    const json = typeof Buffer !== 'undefined'
      ? Buffer.from(b64, 'base64').toString('utf8')
      : decodeURIComponent(escape(atob(b64)));
    const d = JSON.parse(json);
    if (!d || d.v !== 1) return null;
    const warnings = [];
    const names = new Set(GAMES.map(g => g.name));
    const rerolled = [];
    for (const n of Array.isArray(d.x) ? d.x : []) {
      if (names.has(n)) { if (!rerolled.includes(n)) rerolled.push(n); }
      else warnings.push('unknown game dropped from shared link: ' + String(n).slice(0, 60));
    }
    const constraints = (Array.isArray(d.c) ? d.c : []).filter(c => CONSTRAINTS.includes(c));
    return { need: { players: d.p, minutes: d.m, vibe: d.vibe, energy: d.e,
        constraints, text: '' },
      rerolled, warnings };
  } catch { return null; }
}
/* Copyable plan text that stands on its own in a group chat. */
function planText(r) {
  const g = r.recommendation.game;
  if (!g) return 'Party Rescue: every game was rerolled away — reset and deal again.';
  const lines = ['🛟 Party Rescue — tonight: ' + g.name,
    'Why: ' + r.recommendation.why.join(' · '),
    'Honest misfit: ' + g.misfit,
    'How to play: ' + g.how,
    'Evening (' + r.plan.total + ' of ' + r.plan.budget + ' min): ' +
      r.plan.segments.map(s => s.role + ' ' + s.name + ' (' + s.minutes + ' min)').join(' → '),
    'Cue sheet: ' + cueSheet(r.plan).rows.map(c =>
      '+' + c.start + '–' + c.end + ' ' + c.role + ' ' + c.name).join(' · '),
    'Running 10 min late? ' + trimPlan(r.plan, 10, r.need.constraints).note];
  if (r.tables && (r.tables.needed || !r.tables.feasible)) lines.splice(4, 0, 'Tables: ' + r.tables.note);
  if (r.need.constraints && r.need.constraints.length) {
    lines.push('Hard constraints honored: ' + r.need.constraints.join(', '));
  }
  lines.push('Opening: ' + r.script[0].replace(/^Opening \(read aloud\): /, ''));
  return lines.join('\n');
}

/* Shared secret shapes for trace redaction AND the conformance no-secrets
   scan — one list, so the two can never drift apart (bug 2026-12-29: both
   only knew bare sk-<alnum>, so modern prefixed keys like sk-proj-… and
   sk-ant-api03-… leaked into exported traces while the self-check still
   reported pass). Shapes are anchored/length-gated to spare normal prose. */
const SECRET_SHAPES = [
  [/\bsk-[A-Za-z0-9][A-Za-z0-9_-]{7,}/g, '[redacted-key]'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/g, '[redacted-key]'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/g, '[redacted-key]'],
  [/\bglpat-[A-Za-z0-9_-]{15,}/g, '[redacted-key]'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}/g, '[redacted-key]'],
  [/\bAIza[0-9A-Za-z_-]{20,}/g, '[redacted-key]'],
  [/\bxai-[A-Za-z0-9]{20,}/g, '[redacted-key]'],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g, '[redacted-key]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, '[redacted-key]'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, '[redacted-key]'],
  [/\bBearer\s+\S+/gi, 'Bearer [redacted]'],
  [/\bBasic\s+[A-Za-z0-9+/=]{8,}/g, 'Basic [redacted]'],
  [/([?&](?:api[_-]?key|access[_-]?token|auth[_-]?token|token|secret|password)=)[^&\s"']+/gi, '$1[redacted]'],
];
function redactSecrets(s) {
  let out = String(s);
  for (const [re, rep] of SECRET_SHAPES) { re.lastIndex = 0; out = out.replace(re, rep); }
  return out;
}
function containsSecret(s) {
  const str = String(s);
  if (/api[_-]?key\s*[:=]\s*["'][^"']{8,}["']/i.test(str)) return true;
  return SECRET_SHAPES.some(([re]) => { re.lastIndex = 0; return re.test(str); });
}

/* In-page conformance self-check: every check is computed live from the
   published manifest/network — never hardcoded pass. This is a transparency
   aid for visitors and judges; the official Stage 1 checker remains the
   authority and this panel says so (Doubao critique 2026-12-29). */
/* Peer declarations must agree across all four places they can appear:
   https tool refs in the network, manifest allowed_peers, metadata
   link_labels, and links.json bindings (Doubao critique 2027-01-01:
   checking only tool refs lets the other three drift). Returns the list
   of inconsistencies; empty means consistent. */
function peerRefs(network, manifest, links) {
  const problems = [];
  const toolUrls = [];
  for (const t of (network && network.tools) || []) for (const ref of t.tools || []) {
    if (typeof ref === 'string' && /^https:\/\//.test(ref)) toolUrls.push(ref);
  }
  const allowed = (manifest && manifest.allowed_peers) || [];
  if (!Array.isArray(allowed)) problems.push('allowed_peers is not an array');
  const allowedSet = new Set(Array.isArray(allowed) ? allowed : []);
  for (const origin of allowedSet) {
    if (!/^https:\/\/[^/]+$/.test(origin)) problems.push('allowed_peer not a bare https origin: ' + origin);
    if (!toolUrls.some(u => { try { return new URL(u).origin === origin; } catch { return false; } }))
      problems.push('allowed_peer unused by any tool ref: ' + origin);
  }
  for (const u of toolUrls) {
    let origin = null;
    try { origin = new URL(u).origin; } catch { problems.push('tool ref not a valid URL: ' + u); }
    if (origin && !allowedSet.has(origin)) problems.push('tool ref origin not in allowed_peers: ' + u);
  }
  const labels = (network && network.metadata && network.metadata.link_labels) || {};
  for (const u of Object.keys(labels)) {
    if (!toolUrls.includes(u)) problems.push('link_label without matching tool ref: ' + u);
  }
  for (const u of toolUrls) {
    if (!(u in labels)) problems.push('tool ref without link_label: ' + u);
  }
  if (links !== undefined && links !== null) {
    const bindings = (links.networks && links.networks.party_rescue) || {};
    for (const [name, u] of Object.entries(bindings)) {
      if (!toolUrls.includes(u)) problems.push('links binding ' + name + ' without matching tool ref: ' + u);
      const seg = String(u).replace(/\/$/, '').split('/').pop();
      if (seg !== name) problems.push('links binding ' + name + ' points at network ' + seg);
    }
    for (const u of toolUrls) {
      if (!Object.values(bindings).includes(u)) problems.push('tool ref without links binding: ' + u);
    }
  }
  return { toolUrls, allowed: [...allowedSet], problems };
}

function conformanceReport(network, manifest, links) {
  const tools = (network && network.tools) || [];
  const names = new Set(tools.map(t => t.name));
  const entry = ((manifest && manifest.networks) || [])[0] || {};
  const blob = JSON.stringify([network, manifest]);
  const declaredActions = new Set((((manifest || {}).actions || {}).agentTools || [])
    .map(a => 'website_' + a));
  const badRefs = [];
  for (const t of tools) for (const ref of t.tools || []) {
    if (typeof ref === 'string' && !names.has(ref) && !declaredActions.has(ref)
        && !/^https:\/\//.test(ref)) badRefs.push(t.name + '→' + ref);
  }
  const peers = peerRefs(network, manifest, links);
  const router = (manifest && manifest.llm_router) || {};
  const checks = [
    { id: 'network-tools', label: 'Agent network published with unique agent names',
      pass: tools.length > 0 && names.size === tools.length,
      detail: tools.length + ' agent(s): ' + [...names].join(', ') },
    { id: 'agent-descriptions', label: 'Every agent has a description and instructions',
      pass: tools.length > 0 && tools.filter(t => !t.toolbox).every(t => t.function && t.function.description && t.instructions),
      detail: tools.filter(t => !t.toolbox && !(t.function && t.function.description && t.instructions)).map(t => t.name).join(', ') || 'all present' },
    { id: 'tool-refs', label: 'Every tool reference resolves inside the network (or is https)',
      pass: badRefs.length === 0, detail: badRefs.join(', ') || 'no dangling references' },
    { id: 'front-man', label: 'Manifest front_man exists in the network and names its graph file',
      pass: names.has(entry.front_man) && !!entry.hocon,
      detail: 'front_man=' + (entry.front_man || 'missing') + ', hocon=' + (entry.hocon || 'missing') },
    { id: 'peer-policy', label: 'Peer policy deny-by-default; declared peers consistent (tools/allowed/labels/links)',
      pass: !!(manifest && manifest.peer_policy && manifest.peer_policy.mode === 'deny-by-default')
        && peers.problems.length === 0,
      detail: peers.problems.join('; ') || ('mode=deny-by-default, peers=' + peers.toolUrls.join(', ')) },
    { id: 'sly-data', label: 'Private context (sly_data) passes nothing across boundaries',
      pass: !!(network && network.metadata && network.metadata.sly_data
        && Array.isArray(network.metadata.sly_data.allow) && network.metadata.sly_data.allow.length === 0),
      detail: 'sly_data.allow=' + JSON.stringify((network && network.metadata && network.metadata.sly_data
        && network.metadata.sly_data.allow) || null) },
    { id: 'no-secrets', label: 'No API keys or secrets in the published files',
      pass: !containsSecret(blob),
      detail: 'scanned manifest + network JSON' },
    { id: 'grounded-actions', label: 'Agents can call grounded site actions (website_*)',
      pass: declaredActions.size > 0 && tools.some(t => (t.tools || []).some(r => declaredActions.has(r))),
      detail: 'actions.agentTools=' + JSON.stringify([...declaredActions]) },
    { id: 'byok-router', label: 'Manifest names a BYOK LLM router (https)',
      pass: typeof router.byok_router === 'string' && /^https:\/\//.test(router.byok_router),
      detail: 'byok_router=' + (router.byok_router || 'missing') },
    { id: 'no-local-paths', label: 'No unresolved substitutions or local filesystem paths',
      pass: !/\$\{[^}]+\}|(^|["\s])\/(home|Users|etc)\//.test(blob),
      detail: 'scanned manifest + network JSON' },
  ];
  return { checks, passed: checks.filter(c => c.pass).length, total: checks.length,
    note: 'Local self-check computed live from the published files. The official Stage 1 checker is the authority — this panel does not replace it.' };
}

/* Trace export with recursive redaction (Doubao + Gemini critique
   2026-12-29): sensitive keys, free-text descriptions, key-shaped strings,
   bearer tokens and local paths never leave in an exported trace. */
function sanitizeTrace(value) {
  if (Array.isArray(value)) return value.map(sanitizeTrace);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      // Key names are redacted too: a secret used as an object key must not
      // survive just because its value was clean.
      const safeKey = redactSecrets(k);
      if (/(key|token|secret|password|authorization|cookie)/i.test(k)) out[safeKey] = '[redacted]';
      else if (k === 'text' && typeof v === 'string') out[safeKey] = '[redacted: ' + v.length + ' chars]';
      else out[safeKey] = sanitizeTrace(v);
    }
    return out;
  }
  if (typeof value === 'string') {
    return redactSecrets(value)
      .replace(/\/(home|Users|etc)\/[^\s"']*/g, '[redacted-path]');
  }
  return value;
}
function traceExport(r) {
  return { format: 'party-rescue-trace', version: 1,
    note: 'Agent-to-agent message trace, redacted: no description text, no keys, no local paths.',
    need: { players: r.need.players, minutes: r.need.minutes, vibe: r.need.vibe,
      energy: r.need.energy, constraints: r.need.constraints || [] },
    recommendation: { game: r.recommendation.game ? r.recommendation.game.name : null,
      score: r.recommendation.score, why: r.recommendation.why },
    messages: sanitizeTrace(r.messages) };
}

/* Browser-storage hardening (Gemini + Qwen critique 2026-12-29): stored
   memory is untrusted input — a hand-edited or corrupted value must degrade
   to "no memory", never crash the page. Only well-formed verdicts survive. */
function parseMemory(raw) {
  let data;
  try { data = JSON.parse(raw || '[]'); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return data.filter(m => m && typeof m === 'object'
      && typeof m.game === 'string' && m.game.length > 0 && m.game.length <= 120
      && (m.verdict === 'loved' || m.verdict === 'meh')
      && (m.context === undefined || m.context === null
          || (typeof m.context === 'string' && m.context.length <= 120)))
    .map(m => ({ game: m.game, verdict: m.verdict,
      context: m.context || null, at: Number.isFinite(m.at) ? m.at : null }))
    .slice(-50);
}

/* BYOK router guard: the visitor's key must never travel over plaintext
   http, and never inside a URL (credentials/query get logged). https only. */
function validateRouterBase(raw) {
  const s = String(raw || '').trim();
  if (!s) return { ok: false, reason: 'router base URL is empty' };
  let u;
  try { u = new URL(s); } catch { return { ok: false, reason: 'router base URL is not a valid URL' }; }
  if (u.username || u.password) return { ok: false, reason: 'router URL must not embed credentials' };
  if (u.search || u.hash) return { ok: false, reason: 'router URL must not carry a query string or fragment' };
  if (u.protocol === 'http:') {
    return { ok: false, reason: 'refusing to send your key over plaintext http — use an https router URL' };
  }
  if (u.protocol !== 'https:') {
    return { ok: false, reason: 'router URL must start with https://' };
  }
  return { ok: true, url: (u.origin + u.pathname).replace(/\/+$/, '') };
}

/* Grounded site actions (spec §6): the agents' website_* tools. Read-only,
   deterministic, run in the visitor's browser over the local catalogue.
   Arguments are untrusted (a model fills them): coerce, clamp, never throw. */
const SITE_ACTION_DEFS = [
  { name: 'recommend_game', effect: 'read',
    description: 'Recommend one party game that fits this exact group, with why it fits and an honest misfit. Call it before naming any game.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      description: { type: 'string', description: 'The group in one sentence, e.g. "8 coworkers, two shy, no drinking, 30 minutes".' },
      players: { type: 'integer', minimum: 2, maximum: 30, description: 'Number of players.' },
      minutes: { type: 'integer', minimum: 5, maximum: 240, description: 'Time budget in minutes.' },
      vibe: { type: 'string', enum: VIBES, description: 'Group vibe.' },
      energy: { type: 'string', enum: ENERGIES, description: 'Energy level.' },
      constraints: { type: 'array', items: { type: 'string', enum: CONSTRAINTS }, description: 'Hard constraints.' } } } },
  { name: 'plan_evening', effect: 'read',
    description: 'Plan a whole evening in three acts (warm-up, main game, wind-down) inside the time budget, hard constraints re-checked in every act.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {
      description: { type: 'string', description: 'The group in one sentence.' },
      players: { type: 'integer', minimum: 2, maximum: 30, description: 'Number of players.' },
      minutes: { type: 'integer', minimum: 5, maximum: 240, description: 'Total evening budget in minutes.' },
      vibe: { type: 'string', enum: VIBES, description: 'Group vibe.' },
      energy: { type: 'string', enum: ENERGIES, description: 'Energy level.' },
      constraints: { type: 'array', items: { type: 'string', enum: CONSTRAINTS }, description: 'Hard constraints.' } } } },
];
function actionNeed(args) {
  const a = (args && typeof args === 'object' && !Array.isArray(args)) ? args : {};
  const int = (v, lo, hi, fb) => { const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb; };
  return { text: typeof a.description === 'string' ? a.description.slice(0, TEXT_MAX) : '',
    players: int(a.players, 2, 30, 6), minutes: int(a.minutes, 5, 240, 45),
    vibe: VIBES.includes(a.vibe) ? a.vibe : 'icebreaker',
    energy: ENERGIES.includes(a.energy) ? a.energy : 'medium',
    constraints: Array.isArray(a.constraints) ? a.constraints.filter(c => CONSTRAINTS.includes(c)) : [] };
}
function executeSiteAction(name, args, memory) {
  const need = actionNeed(args);
  const r = runNetwork(need, Array.isArray(memory) ? memory : [], []);
  const g = r.recommendation.game;
  if (name === 'plan_evening') {
    return { ok: !!g, need: { players: r.need.players, minutes: r.need.minutes,
        vibe: r.need.vibe, energy: r.need.energy, constraints: r.need.constraints },
      plan: { total: r.plan.total, budget: r.plan.budget, note: r.plan.note || null,
        segments: r.plan.segments.map(s => ({ role: s.role, name: s.name, minutes: s.minutes, why: s.why })) },
      cueSheet: r.cueSheet.rows.map(c => ({ start: c.start, end: c.end, role: c.role, name: c.name })) };
  }
  if (name === 'recommend_game') {
    if (!g) return { ok: false, reason: 'no catalogue game fits these hard constraints',
      alternatives: r.recommendation.alternatives };
    return { ok: true, game: g.name, score: r.recommendation.score,
      why: r.recommendation.why, honestMisfit: g.misfit, howToPlay: g.how,
      need: { players: r.need.players, minutes: r.need.minutes, vibe: r.need.vibe,
        energy: r.need.energy, constraints: r.need.constraints },
      alternatives: r.recommendation.alternatives };
  }
  return { ok: false, reason: 'unknown site action: ' + String(name).slice(0, 60) };
}
function agentToolDefinitions() {
  return SITE_ACTION_DEFS.map(d => ({ type: 'function', function: {
    name: 'website_' + d.name, description: d.description, parameters: d.inputSchema } }));
}
/* Run the published front agent on the visitor's own model (BYOK): system
   prompt is party_host's published instructions, tools are the website_*
   site actions, tool calls execute locally and results go back as tool
   messages. Bounded loop; the deterministic local plan stands on failure. */
async function runAgentOnModel(opts) {
  const { fetchImpl, base, key, model, instructions, userText, memory, signal } = opts;
  const messages = [ { role: 'system', content: instructions },
                     { role: 'user', content: String(userText || '').slice(0, 2000) } ];
  const toolCalls = [];
  for (let step = 0; step < 4; step++) {
    const res = await fetchImpl(base + '/chat/completions', { method: 'POST', signal,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
      body: JSON.stringify({ model, messages, tools: agentToolDefinitions(), tool_choice: 'auto' }) });
    if (!res.ok) throw new Error('router HTTP ' + res.status);
    const data = await res.json();
    const msg = data.choices && data.choices[0] && data.choices[0].message;
    if (!msg) throw new Error('router returned no message');
    const calls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    if (!calls.length) return { text: typeof msg.content === 'string' ? msg.content : '', toolCalls };
    messages.push({ role: 'assistant', content: msg.content || null, tool_calls: calls });
    for (const call of calls) {
      const fn = (call && call.function) || {};
      const toolName = String(fn.name || '');
      let args = {};
      try { args = JSON.parse(fn.arguments || '{}'); } catch { args = {}; }
      const action = toolName.startsWith('website_') ? toolName.slice(8) : toolName;
      const result = executeSiteAction(action, args, memory);
      toolCalls.push(toolName);
      messages.push({ role: 'tool', tool_call_id: call.id || toolName,
        content: JSON.stringify(result) });
    }
  }
  throw new Error('agent did not finish within 4 model steps');
}

/* Load a declared peer network (MVP Profile 0.2 §3.2): the peer URL's
   final path segment is the network name, the preceding path is the site
   base. Fetch that base's agent-manifest.json, require an exact name
   match (never substitute another network), then fetch the declared
   network definition and check its front agent exists. Caller must have
   obtained explicit visitor consent naming the origin BEFORE calling.
   Credential-free GETs only, no visitor data, no referrer; a redirect
   to a different origin fails closed. Throws with a plain reason on any
   failure so the page can degrade to the local plan. */
async function loadPeerNetwork(fetchImpl, peerUrl) {
  const u = new URL(peerUrl);
  if (u.protocol !== 'https:') throw new Error('peer URL must be https');
  const segments = u.pathname.replace(/\/$/, '').split('/');
  const networkName = segments.pop();
  if (!networkName) throw new Error('peer URL has no network name');
  const base = u.origin + segments.join('/') + '/';
  const getJson = async (url, what) => {
    const res = await fetchImpl(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res || res.status !== 200) throw new Error(what + ' HTTP ' + (res && res.status));
    if (res.url) {
      let finalOrigin = null;
      try { finalOrigin = new URL(res.url).origin; } catch { /* keep null */ }
      if (finalOrigin !== u.origin) throw new Error(what + ' redirected to another origin');
    }
    return res.json();
  };
  const manifest = await getJson(base + 'agent-manifest.json', 'peer manifest');
  const entry = ((manifest && manifest.networks) || []).find(n => n && n.name === networkName);
  if (!entry) throw new Error('peer manifest has no network named ' + networkName);
  if (!entry.hocon) throw new Error('peer network ' + networkName + ' declares no definition file');
  const defUrl = new URL(entry.hocon, base).toString();
  const network = await getJson(defUrl, 'peer network definition');
  const agents = ((network && network.tools) || []).map(t => t && t.name).filter(Boolean);
  if (!entry.front_man || !agents.includes(entry.front_man))
    throw new Error('peer front agent ' + (entry.front_man || 'missing') + ' not in its network');
  return { name: networkName, frontMan: entry.front_man,
    description: entry.description || (network.metadata && network.metadata.description) || '',
    agents, sampleQueries: Array.isArray(entry.sample_queries) ? entry.sample_queries : [],
    siteBase: base };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GAMES, VIBES, ENERGIES, CONSTRAINTS, TEXT_MAX,
    validateNetwork, parseNeed, splitTables, recommend, hostScript, planEvening, cueSheet, trimPlan, runNetwork, contextKey, upsertVerdict,
    encodeShareState, decodeShareState, planText, conformanceReport, sanitizeTrace, traceExport,
    parseMemory, validateRouterBase, redactSecrets, containsSecret,
    peerRefs, loadPeerNetwork,
    SITE_ACTION_DEFS, executeSiteAction, agentToolDefinitions, runAgentOnModel };
}
