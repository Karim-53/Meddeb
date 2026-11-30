/* Pure rules of the Meddeb page that are worth unit tests (tests/test_ui_logic.py runs them with Node): what the word
   popover's Remove button does (X2.12), how a swipe turns the mushaf page (U1.1c), the Progress sorting (U1.11), the
   manual mistake label (X2.12a), when the page follows the cursor (X2.12b), the popover's outside tap (U1.4), the next
   surah's index map (X2.1d), the Listen form (U1.13), the text-mode reset (X2.2), the shared bottom bar and the
   follow-along while listening (U1.13), the About versions (U1.12), the display modes and the pinch (U1.1b), what a
   voice command does on the page (X2.15), how a revealed word is brought on screen (X2.4b), and the rules of the round
   of 2026-10-10: the bars of unsaid mistakes and the taupe "being confirmed" (X2.4c, U1.2), ◂ on the page's bar first,
   the paused bar, the click's loudness (X2.18), the text size steps (U1.1b), the long press on ✗ n and the session
   browser (U1.5), the bug report (U1.16); and of 2026-10-11 (v0.9): the model download on a fresh phone with its small
   progress bar (D2, B3.13), the toasts that hide by themselves, the bug report's toast (D3); and of 2026-10-17 (v0.12):
   the mark drawn before the engine answers (historyAfterMark, issue #23), the double tap and its undo (wordTapStep,
   doubleTapPlan, issue #24; since v0.18 doubleTapStep, the graph of #67); and of 2026-10-25 (v0.16): the cue of the first voice «next» with its starter hint
   (cueStarterHint, #36), the Review page (reviewCounters ... reviewResultView, #39). No DOM here. */
(function (root) {
  'use strict';
  const MISTAKE = new Set(['wrong', 'missing', 'hinted']);

  /** Does this verdict show (and count) as a mistake at this threshold? */
  function isMistake(st, threshold) {
    return MISTAKE.has(st.status) && (st.score >= threshold || !!st.user);
  }

  /** Remove on a word of the RUNNING session: a mistake becomes correct (the word was read, and read correctly); a
   *  correction the user made is undone (back to the automatic verdict); nothing else can be removed. */
  function sessionRemoveAction(st, threshold) {
    if (isMistake(st, threshold)) return 'mark_ok';
    if (st.user) return 'unmark';
    return null;
  }

  /** The newest reading of a word outside a running session (the finished session's verdict is in it once saved). */
  function lastOutcome(history) {
    const r = history && history.readings;
    return r && r.length ? r[r.length - 1].outcome : null;
  }

  /** Label of the Remove button: says what will go. */
  function removeLabel(outcome) {
    return outcome === 'mistake' ? 'Remove mistake' : outcome === 'ok' ? 'Remove correct' : 'Remove last';
  }

  // #67: what a label of the user's adds to a word's state, the page's own (never sent): auto (the session's own state
  // under his first label, the tracker's `auto`), via ('mark': the label is a double tap's own event after ■, undone by
  // `undo`), unshow (a word not on screen before the label: hidden again once undone to "not recited yet"; #119, v0.23:
  // a red bar's word stays on screen, red), prev / prevH (the state and the
  // history before a double tap's own event, drawn back by its undo), viaGap (#72: that own event was a double tap in
  // the gap before the word: only another one there undoes it). = recite/app.py _LABEL_KEYS
  const LABEL_KEYS = ['auto', 'via', 'unshow', 'prev', 'prevH', 'viaGap'];
  function plainState(st) { const o = Object.assign({}, st); for (const k of LABEL_KEYS) delete o[k]; return o; }

  /** After Stop, a mark on a word of the finished session also changes how that word is drawn: + Mistake makes it a
   *  mistake, + Correct and Remove make it correct (Remove on a mistake = read correctly; on a correct reading = no
   *  mistake either). Before 2026-09-28 the page kept the session's red after "Remove" (bug 5). #67 (v0.18): the
   *  verdict under the user's first label stays with the word (auto: the session's own state; none under a pending
   *  word), a label over a label keeps it; 'unmark' gives it back (no auto: his own reading stays as it is). #72
   *  (v0.19, X2.12b): o.ins with 'mistake' = an insertion before the word (ins); any other mark clears it (a plain +
   *  Mistake is a mistake of the word itself); 'unmark' gives Meddeb's nature back with its verdict. */
  function stateAfterMark(st, event, o) {
    const base = st || {status: 'pending', score: 0, hyp: null};
    if (event === 'unmark') {
      if (!base.auto) return plainState(base);
      const back = plainState(base); delete back.ins;
      return Object.assign(back, {user: false, concealed: false}, base.auto);
    }
    const auto = base.user ? base.auto : (base.status && base.status !== 'pending' ? plainState(base) : null);
    const out = plainState(base);
    delete out.ins;
    if (event === 'mistake') { out.status = 'wrong'; out.score = 1; if (o && o.ins) out.ins = true; }
    else { out.status = 'ok'; out.score = 0; out.lost = false; }
    out.user = true; out.concealed = false;
    if (auto) out.auto = auto;
    return out;
  }

  const HISTORY_DEPTH = 10;   // = recite/profile.py HISTORY_DEPTH (the colour rule's last 5, the popover's last 10)

  /** Issue #23 (user, 2026-10-17): the word's history summary the engine will send after this mark, drawn at once
   *  outside a session (the answer replaces it when it differs). The rules of profile.build_history + summarize:
   *  + Mistake / + Correct append the user's reading; Remove turns a last mistake into the user's correct reading
   *  (read, and read correctly) and drops a last correct one. A new object: h is left as it was (put back on a failed
   *  save). Exact but for what the page cannot know: a relabelled reading (issue #5) and a reading older than the 10 it
   *  has coming back after a Remove. when = 'yyyy-mm-dd hh:mm' (markWhen). #67 (v0.18): a reading keeps `last` (the
   *  newest saved session's, summarize's newest; a mark then amends that session, issue #17), the user's correct
   *  reading made by a Remove says the tracker's verdict under it (`ai`); 'unmark' gives the session its own readings
   *  back (those of the newest session; without `last`, the newest reading): the user's label is the tracker's verdict
   *  again, a mark amending it goes; 'undo' (with no state kept: the newest mark of his goes, a Remove's reading is the
   *  tracker's again). Unmark and undo cannot know what was heard: the engine's answer says it. #67 review: a mark
   *  amending the newest session's reading (a popover button or a double tap's own mark after ■: `last`) says so,
   *  `amends`, with that session's own verdict as `ai` (summarize): an unmark drops it, an undo pops it. #72 (v0.19,
   *  X2.12b): o.ins with 'mistake' = an insertion (`ins`); a Remove of Meddeb's insertion keeps its nature (`ai_ins`),
   *  which an unmark or an undo gives back. */
  function historyAfterMark(h, event, when, o) {
    let rs = h && h.readings ? h.readings.slice() : [];
    const last = rs[rs.length - 1], ofLast = rs.some(r => r.last);
    const tag = (r, src) => (src && src.last ? Object.assign(r, {last: true}) : r);
    const meddebs = (r) => tag(Object.assign({when: r.when, outcome: r.ai, heard: null, source: 'session'},
      r.ai === 'mistake' && r.ai_ins ? {ins: true} : {}), r);
    // the newest session's own verdict on the word: its reading (Meddeb's, or a label of the user's over it)
    const own = rs.filter(r => r.last && !r.amends).pop();
    const ownAi = !own ? null : own.source === 'session' ? own.outcome : own.ai || null;
    if (event === 'remove') {
      if (last && last.outcome === 'mistake') {
        const ai = last.source === 'session' ? 'mistake' : last.ai;   // #69 / #67: the tracker's verdict under it
        const aiIns = ai === 'mistake' && (last.source === 'session' ? !!last.ins : !!last.ai_ins);   // #72
        rs[rs.length - 1] = tag(Object.assign({when: last.when, outcome: 'ok', heard: null, source: 'mark'}, ai ? {ai} : {},
          aiIns ? {ai_ins: true} : {}, last.amends ? {amends: true} : {}), last);
      } else if (last) rs.pop();
    } else if (event === 'mistake' || event === 'correct') {
      rs.push(tag(Object.assign({when, outcome: event === 'mistake' ? 'mistake' : 'ok', heard: null, source: 'mark'},
        event === 'mistake' && o && o.ins ? {ins: true} : {},
        ofLast && ownAi ? {ai: ownAi} : {}, ofLast ? {amends: true} : {}), {last: ofLast}));
    } else if (event === 'unmark') {
      // the newest session's readings (without `last`: the newest reading): its own verdict back, the marks amending
      // it gone, a reading of the user's with no verdict of Meddeb's under it (#49) kept
      rs = rs.flatMap((r, k) => (!(ofLast ? r.last : k === rs.length - 1) || r.source !== 'mark' ? [r]
        : r.amends ? [] : r.ai ? [meddebs(r)] : ofLast ? [r] : []));
    } else if (event === 'undo') {
      if (last && last.source === 'mark') { if (last.ai && !last.amends) rs[rs.length - 1] = meddebs(last); else rs.pop(); }
    } else return h;
    rs = rs.slice(-HISTORY_DEPTH);
    if (!rs.length) return null;
    const bad = (a) => a.filter(r => r.outcome === 'mistake').length;
    return {n: rs.length, bad5: bad(rs.slice(-5)), bad10: bad(rs), last: rs[rs.length - 1].when.slice(0, 10), readings: rs};
  }

  // ---------------------------------------------------------------- U1.4 / X2.12 the double tap (issue #24, D3)
  const DOUBLE_TAP_MS = 350;
  // v0.13, #24 (user, 2026-10-20: "make the window appearing after a few Ms to let the potential double clic go well";
  // D2): a single tap's popover waits out the double-tap window. Equal to it: shorter, the second tap could land on the
  // popover again; longer, a single tap would wait for nothing (a later tap is a new first tap anyway)
  const POP_DELAY_MS = DOUBLE_TAP_MS;

  /** Issue #24 (user, 2026-10-17): the taps on the words, one after the other. state = the last single tap {key, t,
   *  open, pending} (null: none); ev = {key (the written word's first part, its data-key), t (ms), open (the popover
   *  was open on that written word before this tap)}. A second tap on the same word within DOUBLE_TAP_MS is a double
   *  tap: action 'double', keepPop = the popover was already open on that word at its first tap (else the double tap
   *  closes it); a third quick tap starts again ('single'). v0.13 (#24): a single tap opens the popover POP_DELAY_MS
   *  later, unless a second tap on the same word comes first: action 'single' with `delay`, its state `pending`; the
   *  page then sends ev = {type: 'timer'}: action 'open' (key = the word to open) while that tap is still pending, else
   *  'none' (a stale timer: a double tap came, or the popover already opened). Each tap re-arms the page's timer, so a
   *  tap on another word moves the popover there. The opened popover counts as open for a second tap that comes just
   *  then (keepPop). #72 (v0.19, X2.12b): a tap in the gap before a word has the key 'gap:s:a:idx': two in the same gap
   *  are a double tap (gap: true); a single one opens nothing (its timer says 'none'). */
  function wordTapStep(state, ev) {
    const s = state || {};
    const gap = (k) => String(k).startsWith('gap:');
    if (ev.type === 'timer')
      return s.pending && !gap(s.key)
        ? {state: Object.assign({}, s, {open: true, pending: false}), action: 'open', key: s.key, keepPop: false}
        : {state: s, action: 'none', keepPop: false};
    const dt = ev.t - s.t;
    if (s.key != null && ev.key === s.key && dt >= 0 && dt <= DOUBLE_TAP_MS)
      return Object.assign({state: {key: null, t: 0, open: false, pending: false}, action: 'double', keepPop: !!s.open},
        gap(ev.key) ? {gap: true} : {});
    return {state: {key: ev.key, t: ev.t, open: !!ev.open, pending: true}, action: 'single', delay: POP_DELAY_MS,
      keepPop: false};
  }

  /** #34 (user, 2026-10-23: "the last record was a mistake BUT not a mistake during the terminated session nor a
   *  mistake I just added, it is there since yesterday … When I click on it I expect a new mistake to be added"): is the
   *  newest reading of a word with no verdict on screen a mistake of the context on screen, i.e. one the user added (+
   *  Mistake or a double tap, source 'mark') since the context began? since = 'yyyy-mm-dd hh:mm' (markWhen, the
   *  history's format: compared to the minute); none known: false. */
  function contextMistake(history, since) {
    const r = history && history.readings;
    const last = r && r.length ? r[r.length - 1] : null;
    return !!last && !!since && last.outcome === 'mistake' && last.source === 'mark' && String(last.when || '') >= String(since);
  }

  // #67 (user, 2026-10-29, Meddeb 0.17: "this was detected as mistake. I did double clic on it (so it should be marked
  // as this was not a mistake all good). but I did double clic again so it should be back to the previous state of AI
  // detected mistake not manually labeled mistake"; the graph of the issue's comment, 02_requirements X2.12). The
  // double tap moves a word along the user's graph, from the word's own state: S00 Meddeb's correct word ⇄ S01 "AI said
  // ok but manually labeled mistake"; S11 Meddeb's mistake ⇄ S10 "AI detected mistake and you keep the nature of it
  // (skip or ...), but manually labeled ok"; S11* a hint of the running session ⇄ S10* "undo the hint labeling"; S00*
  // a word Meddeb has no verdict on now (none, correct ones, an older mistake) ⇄ S01* "manually labeled mistake". v0.12-
  // 0.17 toggled "a mistake on screen or not" and kept one undo record (dblRec) that ■, a popover button, Start or a
  // loaded session ended: past it, Meddeb's mistake marked correct was a correct word like any other, and the double
  // tap again made it a manual mistake (the issue)
  const bad = (st, thr) => isMistake(st, thr) || confirming(st, thr);

  /** #67: what Meddeb's verdict was, in the popover's words: lost / wrong / skipped / a hint / being confirmed. */
  function aiNature(st) {
    const s = String(st && st.status || '');
    if (s.startsWith('provisional')) return 'being confirmed';
    if (st.ins && s === 'wrong') return 'insertion';   // #72 (v0.19, X2.12b)
    if (st.lost) return 'lost';
    return {wrong: 'wrong', missing: 'skipped', hinted: 'hint'}[s] || s;
  }

  /** #67: the graph's state of a word with a verdict in the session on screen (live: the running one, paused too; else
   *  finished or loaded). Not the user's: S11* (a hint, live only: after ■ a hint is the last session's mistake like
   *  any other, S11), S11 (a mistake at the threshold, or being confirmed) or S00. The user's label: over Meddeb's
   *  verdict (auto) S10* (the hint removed), S10 (Meddeb's mistake, his correct), S01 (Meddeb's correct, his mistake),
   *  or Meddeb's own state when he agrees with it (S11* while a hint is still counted); with no verdict of Meddeb's
   *  under it (#49: read in the mind; a session saved before v0.18) S01* / S00*. */
  function labelState(st, thr, live) {
    if (!st.user) return st.hinted && live ? 'S11*' : bad(st, thr) ? 'S11' : 'S00';
    // page review 2026-10-29 (F4): a label on a word the tracker had not reached (auto pending, markSelected) is over
    // Meddeb's "not recited yet" while the session runs (S01 / S00: its unmark gives pending back, as Tracker.unmark);
    // once ■ is pressed it is no verdict of Meddeb's (the history keeps the label, session_load gives no auto)
    const a = st.auto && (live || String(st.auto.status || 'pending') !== 'pending') ? st.auto : null;
    if (!a) return MISTAKE.has(st.status) ? 'S01*' : 'S00*';
    if (a.hinted && st.hinted) { if (live) return 'S11*'; }
    else if (a.hinted) return 'S10*';
    const aiBad = bad(a, thr), userBad = MISTAKE.has(st.status);
    // #72 (v0.19, X2.12b): both a mistake, the nature not Meddeb's (an insertion relabelled a mistake of the word, or
    // the other way): S1i, whose double tap gives Meddeb's verdict back
    if (aiBad && userBad && !!a.ins !== !!st.ins) return 'S1i';
    if (aiBad === userBad) return aiBad ? 'S11' : 'S00';
    return aiBad ? 'S10' : 'S01';
  }

  /** #67: the graph's state of a word with no verdict on screen, from its history (h: the summary; since: #34, when
   *  the context on screen began): S11 its newest reading is Meddeb's mistake of the newest saved session (`last`: the
   *  user's S11 with the microphone off, "still written in red"), S10 / S01 the user's label there over Meddeb's verdict
   *  (`ai`), S01* a mistake he added in this context (#34, contextMistake), else S00* (no reading, correct ones, a
   *  mistake of an older session, #34's «انزل», or an older one of his). */
  function historyState(h, since) {
    const r = h && h.readings, last = r && r.length ? r[r.length - 1] : null;
    if (!last) return 'S00*';
    if (last.source === 'session') return last.outcome === 'mistake' && last.last ? 'S11' : 'S00*';
    if (last.ai && last.last) {
      const aiBad = last.ai === 'mistake', userBad = last.outcome === 'mistake';
      if (aiBad !== userBad) return aiBad ? 'S10' : 'S01';
      if (aiBad) return 'S11';
    }
    return contextMistake(h, since) ? 'S01*' : 'S00*';
  }

  const DT_FORWARD = {S00: 'S01', 'S00*': 'S01*', S11: 'S10', 'S11*': 'S10*'};
  const DT_TOAST = {S00: 'Marked as a mistake', 'S00*': 'Marked as a mistake', S11: 'Mistake removed',
    'S11*': 'Hint removed'};

  /** #67: what a double tap does. o = {where: 'live' (a word of the running session, paused too: the tracker's mark /
   *  unmark), 'after' (a verdict of a finished or loaded session on screen: marks.jsonl), 'none' (no verdict on screen:
   *  no session, a word outside it or not recited in it; marks.jsonl), st (its state in the session on screen), threshold,
   *  history (its summary), when (markWhen(now)), since (#34: ctxSince), settled (after: the page's history is final
   *  for the session on screen), saving (after: ■ pressed, the session not saved yet), unsaved (after: too short to be
   *  saved)}. Returns {from, to (the graph's states), act, st (the session state to draw; live / after), history (the
   *  summary to draw; after / none), toast}. act:
   *  - live: {kind: 'mark', status: 'wrong' | 'ok', unhint?: true} (S00 / S00* -> S01 / S01*, S11 -> S10, S11* -> S10*;
   *    S01* -> S00*: mark ok, his own reading again) or {kind: 'unmark'} (S01 / S10 / S10* back: Meddeb's verdict,
   *    the hint too, the engine's tracker restores them; the page draws `auto` at once); a word not recited yet:
   *    `mark wrong` (v0.22, #101 D2; in its gap, since 0.21, #72 D7: an insertion, `mark wrong ins`);
   *  - after / none: {kind: 'event', event}: 'mistake' (-> S01 / S01*), 'remove' (S11 -> S10; and S01* of a session
   *    saved before v0.18), 'undo' (a double tap's own mark undone, S01* of #34), 'unmark' (a label of the user's on
   *    that session: its own verdict back, Profile.add_mark);
   *  - {kind: 'draw'}: a session too short to be saved: nothing saved, the page draws Meddeb's verdict (S10 / S01 /
   *    S10* back), S11 -> S10 and S01* -> S00* (page review 2026-10-29, F5: never `remove`, which acted on an older
   *    session's reading);
   *  - null: the session still being saved, or (v0.12 review) a red
   *    word of a session on screen whose newest reading is correct (Remove would act on that newer reading).
   *  #72 (v0.19, X2.12b; user, 2026-10-29: "if I double clic manually between words i do that"): o.ins = a double tap
   *  in the gap before the word. There a word that is no mistake becomes an insertion (`mark wrong ins` / `mistake
   *  ins`), an insertion goes along #67's edge (Meddeb's removed, the user's back), a plain mistake is relabelled an
   *  insertion (S1i over Meddeb's); on the word itself an insertion is relabelled a plain mistake of the word (S1i).
   *  S1i's double tap gives Meddeb's verdict back. With no verdict on screen: the gap adds `mistake ins` unless the
   *  newest reading is an insertion (#67's edge; one the user added in this context: `undo`); the word's is #67's. */
  function doubleTapStep(o) {
    o = o || {};
    const thr = o.threshold, st = o.st || {status: 'pending', score: 0}, h = o.history == null ? null : o.history;
    const pending = !st.status || st.status === 'pending';
    const live = o.where === 'live', gap = !!o.ins;
    const again = ': double tap again to undo';
    if (live && pending) {
      // v0.22 (#101 D2; user, 2026-11-02: "I am ok with the proposal do them all", P2: one meaning per gesture): the
      // word's own double tap toggles a mistake there too (it opened the popover): `mark wrong` over Meddeb's "not
      // recited yet" (auto), whose next double tap is labelState's S01 -> unmark, "not recited" back
      if (!gap) {
        const next = Object.assign(plainState(st), {status: 'wrong', score: 1, user: true,
          auto: {status: 'pending', score: 0, hyp: null}});
        return {from: 'pending', to: labelState(next, thr, true), act: {kind: 'mark', status: 'wrong'}, st: next,
          toast: DT_TOAST.S00 + again};
      }
      // #72 (v0.21, D7; user, 2026-11-01: "in silent blind i don't think i can insert a new one"): the gap (its double
      // tap, the drag, the ⚡'s double tap) before a word not recited yet, e.g. a word kept on screen at a silent
      // start: an insertion (`mark wrong ins`, as the popover's + Inserted before: Meddeb's "not recited yet" under
      // it, auto), the gap's own mark, so that the next one there gives "not recited" back (unmark)
      const next = Object.assign(plainState(st), {status: 'wrong', score: 1, user: true, ins: true,
        auto: {status: 'pending', score: 0, hyp: null}, prev: plainState(st), viaGap: true});
      return {from: 'pending', to: labelState(next, thr, true), act: {kind: 'mark', status: 'wrong', ins: true}, st: next,
        toast: 'Marked as an insertion' + again};
    }
    const toast = (from, back) => (back ? 'Undone' : (gap ? 'Insertion removed' : DT_TOAST[from]) + again);
    if (o.where !== 'after' && !live || pending) {
      let from = historyState(h, o.since), back = !DT_FORWARD[from];
      let event = {'S00*': 'mistake', S11: 'remove', S10: 'unmark', S01: 'unmark', 'S01*': 'undo'}[from];
      let ins = false;
      if (gap) {   // #72: the gap's own rule
        const r = h && h.readings, lastR = r && r.length ? r[r.length - 1] : null;
        const lastIns = !!(lastR && lastR.ins && lastR.outcome === 'mistake');
        if (lastIns && lastR.source === 'mark' && contextMistake(h, o.since)) { event = 'undo'; back = true; }
        else if (!lastIns || event === 'mistake') { event = 'mistake'; ins = true; back = false; }
      }
      const history = historyAfterMark(h, event, o.when, {ins});
      // a word not recited in a finished or loaded session on screen: drawn as the double tap's own mark there (#34),
      // which the next one undoes exactly; a word of no session on screen: st is not drawn (the page has none)
      const next = event === 'mistake' || event === 'remove'
        ? Object.assign(stateAfterMark(st, event, {ins}), {via: 'mark', prev: plainState(st), prevH: h}, gap ? {viaGap: true} : {})
        : plainState(st);
      return {from, to: historyState(history, o.since), act: Object.assign({kind: 'event', event}, ins ? {ins: true} : {}),
        st: next, history, toast: ins ? 'Marked as an insertion' + again : toast(from, back)};
    }
    const from = labelState(st, thr, live), back = !DT_FORWARD[from];
    const out = (act, next, history, text) => Object.assign({from, act, st: next, toast: text || toast(from, back),
      // a word drawn back to not recited (#34's mark undone): its history says where it is
      to: !next.status || next.status === 'pending' ? historyState(history === undefined ? h : history, o.since)
        : labelState(next, thr, live)}, history !== undefined ? {history} : {});
    const auto = st.user ? st.auto : plainState(st);
    // #72: the ins dimension. 'ins': the gap marks an insertion (a word that is no mistake; a plain mistake relabelled);
    // 'plain': the word's own double tap on an insertion relabels it a plain mistake of the word; null: #67's graph
    // (S1i and S10 over Meddeb's insertion go back; an insertion in the gap goes along its edge)
    const stIns = !!st.ins && MISTAKE.has(st.status);
    const insAct = from === 'S1i' || (gap && from === 'S10' && st.auto && st.auto.ins) ? null
      : gap && !stIns ? 'ins' : !gap && stIns ? 'plain' : null;
    const insText = insAct === 'ins' ? 'Marked as an insertion' + again : 'Marked as a mistake of the word' + again;
    // review of #72: live, the gap's own mark (viaGap, prev: the state before it) is undone by the next double tap in
    // that gap, to that state: Meddeb's verdict (unmark: a hint too) or the user's own label again (mark), never
    // Meddeb's verdict under his label (S10 / S01 / S01* / S10*), nor a hint taken away (S11* -> S10*)
    const bare = (s) => { const c = Object.assign({}, s); delete c.via; delete c.prev; delete c.prevH; delete c.viaGap; return c; };
    if (live && gap && st.viaGap && st.prev) {
      const prev = bare(st.prev);
      if (!prev.user) return out({kind: 'unmark'}, Object.assign({}, st.auto || prev), undefined, 'Undone');
      const wrong = MISTAKE.has(prev.status);
      return out(Object.assign({kind: 'mark', status: wrong ? 'wrong' : 'ok'}, wrong && prev.ins ? {ins: true} : {}), prev,
        undefined, 'Undone');
    }
    if (live && insAct) {
      const next = Object.assign(plainState(st), {status: 'wrong', score: 1, user: true}, auto ? {auto} : {},
        gap ? {prev: bare(st), viaGap: true} : {});
      delete next.ins;
      if (insAct === 'ins') next.ins = true;
      return out(Object.assign({kind: 'mark', status: 'wrong'}, insAct === 'ins' ? {ins: true} : {}), next, undefined, insText);
    }
    if (live) {
      if (from === 'S01*') return out({kind: 'mark', status: 'ok'}, Object.assign(plainState(st), {status: 'ok', score: 0}));
      if (back) return out({kind: 'unmark'}, Object.assign({}, st.auto));
      const next = Object.assign(plainState(st), from === 'S00' || from === 'S00*' ? {status: 'wrong', score: 1}
        : {status: 'ok', score: 0, concealed: false}, {user: true}, auto ? {auto} : {});
      if (from === 'S11*') { next.hinted = false; return out({kind: 'mark', status: 'ok', unhint: true}, next); }
      return out({kind: 'mark', status: next.status}, next);
    }
    // after ■ (or a loaded session): a double tap's own mark is undone exactly, with the state and history it changed
    // page review 2026-10-29 (F2): a 'via' state that lost what it changed (prev / prevH) draws not recited and the
    // history's own undo, never an empty state (a TypeError in the popover) and an empty history. #72: by a double tap
    // of the same kind (in the gap, or on the word): the other kind acts on the state the own mark drew
    if (st.via === 'mark' && !!st.viaGap === gap)
      return out({kind: 'event', event: 'undo'}, Object.assign({}, st.prev || {status: 'pending', score: 0, hyp: null}),
        st.prevH === undefined ? historyAfterMark(h, 'undo', o.when) : st.prevH, 'Undone');
    const own = (event, ins, text) => {
      const prev = Object.assign({}, st); delete prev.via; delete prev.prev; delete prev.prevH; delete prev.viaGap;
      return out(Object.assign({kind: 'event', event}, ins ? {ins: true} : {}),
        Object.assign(stateAfterMark(st, event, {ins}), {via: 'mark', prev, prevH: h}, gap ? {viaGap: true} : {}),
        historyAfterMark(h, event, o.when, {ins}), text);
    };
    if (insAct) return own('mistake', insAct === 'ins', insText);   // #72
    if (from === 'S00' || from === 'S00*') return own('mistake');
    if (from === 'S11') {
      // page review 2026-10-29 (F5): a session too short to be saved has no reading in the history: `remove` acted on
      // an older session's; the page alone draws S10 (Meddeb's verdict kept as auto: the next double tap draws it back)
      if (o.unsaved) return out({kind: 'draw'}, stateAfterMark(st, 'remove'));
      // v0.12 review (#24): `remove` acts on the word's newest reading: a correct one of a newer session stays
      if (o.settled && lastOutcome(h) === 'ok')
        return {from, to: from, act: null, toast: 'Its latest reading is correct: no mistake to remove'};
      return own('remove');
    }
    if (from === 'S01*') {
      // #67 review: a mistake the user added in this context (+ Mistake in the popover after ■, e.g. on a word the
      // session never recited: #34's S01*) is undone, the state drawn back as it was before it (the popover's mark
      // keeps it, prev; else not recited): `remove` made it "ok (you)", a reading Progress counted. A label of the
      // session itself with no verdict of Meddeb's under it (a session saved before v0.18: its own reading, `last`
      // without `amends`, or older than the context) is made correct (`remove`)
      const r = h && h.readings, lastR = r && r.length ? r[r.length - 1] : null;
      if (contextMistake(h, o.since) && !(lastR.last && !lastR.amends))
        return out({kind: 'event', event: 'undo'}, Object.assign({}, st.prev || {status: 'pending', score: 0, hyp: null}),
          historyAfterMark(h, 'undo', o.when));
      // page review (F5): a session too short to be saved: the page alone, as the live S01* edge (his correct reading)
      if (o.unsaved)
        return out({kind: 'draw'}, st.prev ? Object.assign({}, st.prev) : Object.assign(plainState(st), {status: 'ok', score: 0}));
      return own('remove');
    }
    // S01 / S10 / S10*: a label of the user's on that session (during it, a popover button, a loaded one): unmark.
    // #67 review: Meddeb's verdict as the stopped session settled it (never "being confirmed" on a finished session)
    if (o.saving) return {from, to: from, act: null, toast: 'Saving the session: double tap again in a moment'};
    if (o.unsaved) return out({kind: 'draw'}, settledState(st.auto, thr));
    return out({kind: 'event', event: 'unmark'}, settledState(st.auto, thr), historyAfterMark(h, 'unmark', o.when));
  }

  /** #67 review: a word state as ■ settles it (Tracker._freeze, recite/app.py _settled): being confirmed (taupe,
   *  provisional) wrong / skipped at or above the threshold is that mistake, any other provisional verdict correct
   *  (score 0), as the history stores it; any other state as it is. A new object. */
  function settledState(st, thr) {
    const o = Object.assign({}, st), s = String(o.status || '');
    if (!s.startsWith('provisional')) return o;
    if ((s === 'provisional_wrong' || s === 'provisional_missing') && +o.score >= thr) o.status = s.slice('provisional_'.length);
    else { o.status = 'ok'; o.score = 0; }
    return o;
  }

  /** A history line's time, as the engine writes it ('yyyy-mm-dd hh:mm', local time). */
  function markWhen(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // ---------------------------------------------------------------- X2.1c the session's start ayah (v0.15, #33)
  /** #33 (user, 2026-10-22: "let the user start from where it wants on that page if it clicks the mic button"): the
   *  ayah a press of the microphone starts the session at (start{ayah_from}; the tracker follows a start anywhere
   *  further on that page, X2.1c). o = {surah (the surah chosen in the top bar), page (shown), ayahs (the page's
   *  [{surah, ayah}]), startAt (the place Find where I am found: {surah, ayah, page, search: true}), url ({surah, ayah}
   *  of ?surah=&ayah=), hasSession}. The page's first ayah of the chosen surah (else the page's first ayah); the URL's
   *  ayah before any session (never before the page); the found place when it is on the page shown and of the chosen
   *  surah. A Progress ayah link is no start any more (v0.11-0.14: the window began at it, and the link kept that
   *  start after the page was turned), nor anything without `search`. #39 (v0.16): a review card's start ({surah,
   *  ayah: the run-up's first ayah, page, review}) is kept the same way. */
  function startAyah(o) {
    o = o || {};
    const ayahs = o.ayahs || [];
    const first = ayahs.find(a => +a.surah === +o.surah) || ayahs[0] || {ayah: 1};
    let from = +first.ayah;
    const u = o.url;
    if (u && +u.ayah > 0 && +u.surah === +o.surah && !o.hasSession) from = Math.max(+u.ayah, from);
    const s = o.startAt;
    // #73 (v0.19, D3): also the silent session ◂ / ⏮ start in Blind (s.silent), at the ayah of the word they reveal
    if (s && (s.search || s.review || s.silent) && +s.surah === +o.surah && +s.page === +o.page) from = +s.ayah;
    return from;
  }

  /** #94 (Meddeb 0.19, 2026-10-31, D1): where the session that goes on from Find where I am starts, {surah, ayah, page}:
   *  the found place's first heard word (found.start, on its own page), no longer found.next (the word after the >= 4
   *  words the search needed: a short ayah was used up); the engine hands that session the audio from that word on
   *  (#20). An engine before 0.21 (no start): found.next on found.page. */
  function searchStart(f) {
    const s = f.start || {surah: f.next.surah, ayah: f.next.ayah, page: f.page};
    return {surah: +s.surah, ayah: +s.ayah, page: +s.page};
  }

  /** v0.21 review 2 (#94): the Found toast names the place the session starts at and the page it loads (searchStart):
   *  found's own ayah and found.page (found.next's page) said "page 77" over page 76 after a find that crossed a page. */
  function foundText(f) {
    const at = searchStart(f);
    return `Found: ${at.surah}:${at.ayah}, page ${at.page}. Go on reciting…`;
  }

  /** v0.22 (#101 P1/P3, #102, plan D1/D3; user, 2026-11-01: "button mic will be kept. button mic search will be deleted.
   *  but the button mic kept will behave like the button mic search"): what a press of the one microphone does.
   *  o = {starting, searching, running, paused, onGroupPage (the shown page holds the open group's next words), card (a
   *  review card's live session: a specific recite, D4), car (the car's session followed here)} -> 'none' (a start is
   *  under way), 'stop_search' (the microphone off: the search ends, nothing found), 'pause' (listening: the microphone
   *  off, the group stays open), 'resume' (paused on the group's own page, a card, the car: no search), 'search' (idle,
   *  or paused on another page: find the place first, the shown page as the prior; a find in the group's next words
   *  goes on in it, elsewhere it closes the group). */
  function micPressAction(o) {
    o = o || {};
    if (o.searching) return 'stop_search';
    if (o.starting) return 'none';
    if (o.running && !o.paused) return 'pause';
    if (o.running) return o.onGroupPage || o.card || o.car ? 'resume' : 'search';
    return 'search';
  }

  /** v0.22 (#101 P1/P3, #102, plan D1/D3): the one microphone's tooltips (no ■, no search button in Recite). */
  const MIC_TITLE = 'Recite (S): the microphone listens, Meddeb finds where you are (the page shown first) and follows';
  const MIC_OFF_TITLE = 'Microphone off (S / P): your reading stays open; it is saved after 10 minutes without recitation or when you start elsewhere';
  const SEARCH_OFF_TITLE = 'Microphone off (S): stop looking for the place';

  /** #101 (v0.23, D2; user, 2026-11-04: "button symbols are still difficult to understand … the pause mic button is the
   *  same as pause listening button, it is very confusing"): the microphone button's drawing, one glyph = one meaning:
   *  never ▶ / ❚❚ / ■ (they belong beside a speaker: Listen, Review's segment). o = {searching, running, paused,
   *  modelBusy} -> {icon: 'micFind' (it listens to find the place; a press = off) | 'micOn' (on air: it listens; a press
   *  = off) | 'wait' (a press loads the speech model) | 'mic' (off, idle or paused: a press listens), title, on (the
   *  on-air ring, #start.on)}. */
  function micButton(o) {
    o = o || {};
    if (o.searching) return {icon: 'micFind', title: SEARCH_OFF_TITLE, on: true};
    if (o.running && !o.paused) return {icon: 'micOn', title: MIC_OFF_TITLE, on: true};
    if (o.modelBusy && !o.running) return {icon: 'wait', title: 'Loading the speech model…', on: false};
    return {icon: 'mic', title: MIC_TITLE, on: false};
  }

  // ---------------------------------------------------------------- #110 (v0.23, D1) the keyboard's hints
  /** #110 (v0.23, D1; user, 2026-11-04: "no need to show the (P) in the pop up, better show the symbol of the button"):
   *  is a keyboard likely? o = {kind (engine.kind: 'http' the PC app, 'android', 'web'), finePointer ((hover: hover)
   *  and (pointer: fine)), keySeen (a real shortcut key was pressed: a tablet's keyboard)}. The PC app: yes; Android:
   *  only once a key was seen; the web (and anything else): a mouse-like pointer, or a key seen. */
  function keysLikely(o) {
    o = o || {};
    if (o.keySeen) return true;
    if (o.kind === 'http') return true;
    if (o.kind === 'android') return false;
    return !!o.finePointer;
  }

  /** D1: a keydown that proves a keyboard: a shortcut letter (S F P V N A R H) or an arrow, without a modifier. Esc
   *  proves nothing (a phone's Back may send it), nor a soft keyboard's 'Unidentified'. ev = {key, ctrlKey, metaKey,
   *  altKey}. */
  function shortcutKey(ev) {
    if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey) return false;
    return /^(?:[sfpvnarh]|Arrow(?:Left|Right|Up|Down))$/i.test(String(ev.key || ''));
  }

  const KEY_NAME = String.raw`(?:[A-Z]|Esc|[←→↑↓])`;
  const KEY_PARENS = new RegExp(String.raw`\s?\(${KEY_NAME}(?:\s*/\s*${KEY_NAME})*\)`, 'g');
  const KEY_LEAD = new RegExp(String.raw`\(${KEY_NAME}; `, 'g'), KEY_TAIL = new RegExp(String.raw`, ${KEY_NAME}\)`, 'g');
  /** D1: a title or a message without its keyboard hints, where no keyboard is likely: "(P)", "(S / P)", "(V)", "(Esc)",
   *  "(↓)" go with the space before them; "(N; long press: the rest of the ayah, A)" keeps "(long press: the rest of the
   *  ayah)"; "or ← next / → previous" goes. The rest of the text stays as it was. */
  function dropKeyHints(text) {
    return String(text == null ? '' : text).replace(KEY_PARENS, '').replace(KEY_LEAD, '(').replace(KEY_TAIL, ')')
      .replace(/,? or ← next \/ → previous/g, '');
  }

  /** D1: a message may name a bar button by its own symbol: {mic}, {micOn}, {next} … (keys of the page's ICON table,
   *  `icons`) -> the parts to draw in order, [{text} | {icon}]; an unknown token (or a brace that is none) stays text. */
  function iconTokens(text, icons) {
    const s = String(text == null ? '' : text), out = [];
    const known = (k) => !!icons && Object.prototype.hasOwnProperty.call(icons, k) && typeof icons[k] === 'string';
    let last = 0;
    for (const m of s.matchAll(/\{([A-Za-z]\w*)\}/g)) {
      if (!known(m[1])) continue;
      if (m.index > last) out.push({text: s.slice(last, m.index)});
      out.push({icon: m[1]});
      last = m.index + m[0].length;
    }
    if (last < s.length) out.push({text: s.slice(last)});
    return out;
  }

  /** D1: the toast's HTML for a message: its text escaped, each icon token drawn as <span class="ic">SVG</span>. */
  function iconHtml(text, icons) {
    const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return iconTokens(text, icons).map(p => p.icon ? `<span class="ic">${icons[p.icon]}</span>` : esc(p.text)).join('');
  }

  const SEARCH_PLACES_MAX = 6;   // the engine's candidates (search.py); above, 5 chips and "keep reciting"
  /** #100 (user, 2026-11-01: "show what you heard as raw text and a number of mutashabihat you hesitate between them. if
   *  i stop here then i can choose manually where to continue. if i keep reciting until there is only one possibility …
   *  then jump to it like you do right now"): the search message m (B3.8: raw, hyp, found, candidates, n_places) -> the
   *  panel over the bar {heard (the model's raw text, else the normalized hyp; '' once found), title (what to do), places:
   *  [{global (choose{global}), label 'Al-Falaq 113:1 · p. 604' (where the session would start), text (Uthmani), page}]};
   *  no places for fewer than 2, nor once found. names = {surah id: English name}. */
  function searchPlacesView(m, names) {
    m = m || {};
    if (m.found) return {heard: '', title: '', places: []};
    const heard = String(m.raw || m.hyp || '').trim();
    const cands = Array.isArray(m.candidates) ? m.candidates.filter(c => c && c.global != null) : [];
    const n = Math.max(cands.length, Math.round(+m.n_places) || 0);
    if (n < 2 || !cands.length) return {heard, title: '', places: []};
    const many = n > SEARCH_PLACES_MAX;
    const places = (many ? cands.slice(0, SEARCH_PLACES_MAX - 1) : cands).map(c => {
      const s = c.start || c, name = (names && names[+s.surah]) || 'Surah';
      return {global: +c.global, label: `${name} ${+s.surah}:${+s.ayah} · p. ${+(s.page || c.page)}`,
        text: String(c.text || ''), page: +(s.page || c.page)};
    });
    return {heard, title: many ? `${n} places: keep reciting (or tap one)` : `${n} places: tap where you are, or keep reciting`,
      places};
  }

  /** X2.13: the search gives up after 60 s heard without a place, unless places are offered (#100: the reciter may be
   *  reading them; 120 s at most). m = the search message. */
  function searchGivesUp(m) {
    m = m || {};
    if (m.found) return false;
    const n = Array.isArray(m.candidates) ? m.candidates.length : 0;
    return (+m.heard_s || 0) > (n ? 120 : 60);
  }

  /** v0.22 (#101 P1, plan D1, decision 5: "a toast only"): a group the engine closed (done{auto, ended_by, mic_off}, or a
   *  `done` in started.closed) -> "Saved · 3 mistakes" (+ why, when it closed for 10 minutes without recitation; the ✗
   *  long press still opens its summary). */
  function groupDoneText(m) {
    m = m || {};
    if (!m.folder) return 'Too short to be saved';
    const n = Array.isArray(m.mistakes) ? m.mistakes.length : Math.max(0, Math.round(+m.n_mistakes) || 0);
    const idle = m.ended_by === 'idle' ? ` (10 minutes without recitation${m.mic_off ? ': the microphone is off' : ''})` : '';
    return `Saved · ${n ? `${n} mistake${n === 1 ? '' : 's'}` : 'no mistake'}${idle}`;
  }

  /** v0.22 (#101 P5, plan D4): a card whose range was read cleanly in any group (review_result without a folder:
   *  range_result) -> "Card 26:73-76 ✓". */
  function cardPassText(card) {
    const c = card || {}, t = Array.isArray(c.target) ? c.target.map(Number) : [];
    const span = t[1] > t[0] ? `${t[0]}-${t[1]}` : `${t[0]}`;
    return `Card ${+c.surah}:${span} ✓`;
  }

  /** v0.22 review 2 (D1 decision 5, D4): the cards one group passed, one toast: "Card 26:73-76 ✓", "Cards 26:73-76 ✓ ·
   *  26:80 ✓"; '' for none. */
  function cardsPassText(cards) {
    const cs = Array.isArray(cards) ? cards : [];
    if (cs.length < 2) return cs.length ? cardPassText(cs[0]) : '';
    return 'Cards ' + cs.map(c => cardPassText(c).slice('Card '.length)).join(' · ');
  }

  /** #71 (v0.22, plan D9; user, 2026-11-02: "delete old recordings automatically [never, 1day, 3 days, 7 days, 30 days]
   *  default 30 days"): settings.recordings_keep_days -> 0 (never), 1, 3, 7 or 30; missing or unknown: 30. */
  const RECORDINGS_KEEP = [0, 1, 3, 7, 30];
  function recordingsKeepDays(v) {
    const n = v == null || v === '' ? NaN : Number(v);
    return RECORDINGS_KEEP.includes(n) ? n : 30;
  }

  // ---------------------------------------------------------------- U1.1c the mushaf's gestures
  /** A horizontal swipe on the mushaf (right to left book): finger to the right = next page, to the left = previous. */
  /** #124 (v0.28; user, 2026-11-05: "if you are in 1 Quran page view then swiping left right switch to previous next
   *  page as it is now. swiping down up also switch to previous next page. swiping down without releasing shows the
   *  hint"): in Fit page a mostly vertical swipe: up (60 px) = the next page (+1); down, long (160 px) = the page before
   *  (-1); else 0 (#140, v0.30: a shorter pull down no longer shows the hint). */
  function swipeVertical(dx, dy) {
    if (Math.abs(+dy) < 1.5 * Math.abs(+dx)) return 0;
    if (+dy <= -60) return +1;
    return +dy >= 160 ? -1 : 0;
  }

  function swipePage(dx, dy, minPx) {
    const min = minPx || 60;
    if (Math.abs(dx) < min || Math.abs(dx) < 1.5 * Math.abs(dy)) return 0;
    return dx > 0 ? +1 : -1;
  }

  /** #40: the pull up that puts the starter hint away (the same thresholds, upwards, wherever the mushaf is scrolled). */
  function pullUp(dx, dy, minPx) {
    return -dy >= (minPx || 60) && Math.abs(+dy) >= 1.5 * Math.abs(+dx);
  }

  /** #108 (v0.23, D11; user, 2026-11-02: page switching is not intuitive: scroll to the bottom, think of swiping, a swipe
   *  back lands at the top of the page and one must scroll down again): a pull up past the end of the page turns it.
   *  The finger came down with the mushaf at its end (top >= maxTop - 2: its scrollTop and its largest scrollTop when
   *  the finger came down; Fit page: both 0) and went up PULL_NEXT_PX or more, mostly vertically (|dy| >= 1.5 |dx|:
   *  never the page swipe; upwards: never #40's pull down). No largest scroll known (null): no turn. */
  const PULL_NEXT_PX = 80;
  function pullNext(dx, dy, top, maxTop, minPx) {
    if (maxTop == null || !Number.isFinite(+maxTop)) return false;
    if (!(-dy >= (minPx || PULL_NEXT_PX)) || Math.abs(+dy) < 1.5 * Math.abs(+dx)) return false;
    return +top >= Math.max(0, +maxTop) - 2;
  }

  /** v0.23 review (#108 D11, #40): a mouse press on a scrolling box's own scrollbar (outside its client area: right of
   *  clientWidth, under clientHeight, or before it), never on its content: a drag of the thumb scrolls, it is no pull.
   *  p = {x, y (the press: clientX / clientY), left, top (getBoundingClientRect), clientLeft, clientTop, clientWidth,
   *  clientHeight}. */
  function pressOnScrollbar(p) {
    if (!p) return false;
    const x = (+p.x || 0) - (+p.left || 0) - (+p.clientLeft || 0), y = (+p.y || 0) - (+p.top || 0) - (+p.clientTop || 0);
    return x < 0 || y < 0 || x >= +p.clientWidth || y >= +p.clientHeight;
  }

  /** #108 (D11): where a page just turned lands (its scrollTop) in a scrolling display mode (U1.1b): a turn back (dir
   *  -1: the swipe to the left, →) at the end of the page before (maxTop: its largest scrollTop, the strip under its
   *  last line drawn); a turn forward (+1: the swipe, ←, the strip, the pull up), a jump (the page box, the surah
   *  select) or the session's follow (0) at its top; Fit page never scrolls (0). o = {dir, fit, maxTop}. */
  function turnLanding(o) {
    o = o || {};
    if (o.fit === 'page' || +o.dir !== -1) return 0;
    return Math.max(0, +o.maxTop || 0);
  }

  /** #108 (D11): the strip under the page's last line in the scrolling display modes: {page: n + 1, label: "Page n+1 ›"
   *  (a tap opens it), peek: Shown only (the next page's first line greyed under it; in Hidden and Blind it would be a
   *  clue)}; none in Fit page (the page never scrolls: the swipe) nor after page 604. o = {page, fit, mode, ended}
   *  (v0.25: Blind only once the page's last word shows, ended, and then attach: the next page continues below). */
  function nextStrip(o) {
    o = o || {};
    const n = Math.round(+o.page);
    if (!(n >= 1 && n < 604) || (o.fit !== 'width' && o.fit !== 'free')) return null;
    // (user, 2026-11-06, #124: "in page 5 … blind mode, I see a horizontal line saying page 6, no no nooooo. never!! …
    // once I finish reciting the page 5 or reach the end of page 5 you then draw the horizontal line and continue rather
    // than flipping the page"): in Blind no strip before the page's last word shows (o.ended); then the next page's
    // words continue below it (attach), as they are recited
    if (o.mode === 'blind') return o.ended ? {page: n + 1, label: `Page ${n + 1} ›`, peek: false, attach: true} : null;
    // #140 (v0.30; user, 2026-11-07: "there is a preview at page end. I don't want preview at page end anymore in any
    // view mode"): never a peek (0.23-0.29: Shown drew the next page's first line greyed under the label)
    return {page: n + 1, label: `Page ${n + 1} ›`, peek: false};
  }

  /** #140 (v0.30; user, 2026-11-07: "no more swipe to the down to preview last page before recite (replace it by the
   *  first click of the next button: it will show the last page preview with no error recorded and next clics will
   *  show the error hint)"): is this press of ◂ / ⏮ the one that shows the starter hint and reveals nothing? Where
   *  the hint is offered (starterHintAvailable: Blind, no word of the page visible), once per stay on a page
   *  (previewed: the page whose first press already showed it), not while the sheet is shown, during a Review card
   *  (its grey cue is the hint) or when the recitation is already under way (going: a running session with a word
   *  recited, revealed or marked: the reciter comes from the page before), nor when the reading does not begin at
   *  the page's first word (mid: a surah picked further down the page, a session begun mid-page: the end of the
   *  page before is the wrong place, as cueStarterHint). o = {mode, visibleOnPage, page, previewed, shown, review,
   *  going, mid}. */
  function firstPressPreview(o) {
    o = o || {};
    if (o.review || o.shown || o.going || o.mid) return false;
    const page = Math.round(+o.page);
    if (!(page >= 1) || Math.round(+o.previewed) === page) return false;
    return starterHintAvailable({mode: o.mode, visibleOnPage: o.visibleOnPage});
  }

  /** #140 (v0.31; user, 2026-11-07: "I need a smooth scroll like in the Al-quran app … the scrolling should be smooth
   *  through different pages like in the video. variable with the finger scrolling speed"; #124, 2026-11-05: "going at
   *  the end smoothly continue with next page and next surah (continuous scroll)"): the book scroll. Is the page drawn
   *  with the pages around it, one scroll through the mushaf? In the scrolling display modes (Fit width, Own size), in
   *  Shown and Hidden; never in Fit page (one page a screen: its swipes turn it), in Blind (#124: no line under a page
   *  before its end is reached; the next page comes under a finished one, attachTurn) or during a review card (its
   *  cue, its run-up and its rows are one page's). o = {fit, mode, review}. */
  function bookScroll(o) {
    o = o || {};
    return (o.fit === 'width' || o.fit === 'free') && (o.mode === 'show' || o.mode === 'hide') && !o.review;
  }

  const BOOK_AHEAD = 2.5;   // #140: screens of text the book scroll keeps drawn above and under what the screen shows
  const BOOK_AHEAD_MAX = 6; // … and on the side a fast scroll moves to: what it covers in a second, at most this
  const BOOK_STEP = 4;      // … pages added at once on that side (at rest: one a frame)
  const BOOK_KEEP = 3.5;    // … a page wholly further than this many screens from the screen is dropped
  const BOOK_MAX = 16;      // … and never more pages than this at once
  /** #140: the pages the book scroll draws next. o = {from, to: the pages drawn; page: the page shown (never dropped);
   *  tops: the top of each drawn page in the scrolled text (px, from … to), bottom: the end of the last one;
   *  scrollTop, view: the box's scroll position and height; last: the mushaf's last page (604); dir, ahead: where
   *  the scroll moves (+1 on through the mushaf, -1 back, 0 at rest) and the screens of text it covers in a
   *  second} -> {from, to}:
   *  - a page that ends more than BOOK_KEEP screens above the screen, or begins as far under it, goes (on the side
   *    the scroll moves to: only beyond what is kept ahead there);
   *  - with less than BOOK_AHEAD screens of text drawn under the screen, the next page is asked for; above it, the
   *    page before (one page a side and a call: each is read and drawn, then the scroll asks again). On the side a
   *    fast scroll moves to, `ahead` screens instead (at most BOOK_AHEAD_MAX), and as many pages at once as are
   *    lacking (their height taken as the drawn pages' mean), at most BOOK_STEP: a fling on a slow phone reached the
   *    end of the drawn pages before the next one was there, one page a frame, and stopped dead there (the
   *    emulator, v0.31: 3 pages instead of 6);
   *  - at BOOK_MAX pages (very short pages on a tall screen) a side gets its page only by taking the other end's,
   *    when that one is wholly off the screen and its side still keeps more text drawn than this one (so a page is
   *    never given and taken back). */
  function bookWindow(o) {
    o = o || {};
    let from = Math.round(+o.from), to = Math.round(+o.to);
    const tops = (Array.isArray(o.tops) ? o.tops : []).map(Number);
    if (!(from >= 1 && to >= from) || tops.length !== to - from + 1) return {from, to};
    const first = from, page = Math.round(+o.page), last = Math.round(+o.last) || 604;
    const view = Math.max(1, +o.view || 0), top = +o.scrollTop || 0, bottom = +o.bottom || 0;
    const fast = Math.max(BOOK_AHEAD, Math.min(BOOK_AHEAD_MAX, +o.ahead || 0)), dir = Math.sign(+o.dir || 0);
    const aheadDown = dir > 0 ? fast : BOOK_AHEAD, aheadUp = dir < 0 ? fast : BOOK_AHEAD;
    const keepDown = Math.max(BOOK_KEEP, aheadDown + 1), keepUp = Math.max(BOOK_KEEP, aheadUp + 1);
    const topOf = (p) => tops[p - first], endOf = (p) => (p - first + 1 < tops.length ? tops[p - first + 1] : bottom);
    while (from < page && endOf(from) < top - keepUp * view) from++;
    while (to > page && topOf(to) > top + view + keepDown * view) to--;
    const above = top - topOf(from), below = endOf(to) - (top + view);   // the text drawn above / under the screen
    const mean = Math.max(1, (bottom - tops[0]) / tops.length);   // a drawn page's height, about
    const lacking = (px, moving) => (moving ? Math.max(1, Math.min(BOOK_STEP, Math.ceil(px / mean))) : 1);
    let a = from, b = to;
    if (below < aheadDown * view && to < last) {
      if (b - a + 1 < BOOK_MAX) b = Math.min(last, a + BOOK_MAX - 1, b + lacking(aheadDown * view - below, dir > 0));
      else if (a < page && endOf(a) <= top && above - (endOf(a) - topOf(a)) > below) { a++; b++; }
    }
    if (above < aheadUp * view && from > 1) {
      if (b - a + 1 < BOOK_MAX) a = Math.max(1, b - BOOK_MAX + 1, a - lacking(aheadUp * view - above, dir < 0));
      else if (b === to && b > page && topOf(b) >= top + view && below - (endOf(b) - topOf(b)) > above) { b--; a--; }
    }
    return {from: a, to: b};
  }

  /** #140: how fast the book scroll moves, for bookWindow: prev = the look before ({t ms, v px/ms}), travel = the px
   *  the text moved on screen since (+ on through the mushaf), now, view = the box's height -> {t, v: the speed
   *  smoothed over two looks, dir: +1 / -1 beyond 0.2 px/ms else 0, ahead: the screens covered in a second}. */
  function bookSpeed(prev, travel, now, view) {
    const dt = prev && now > prev.t ? now - prev.t : 0;
    const raw = dt > 0 && dt < 1000 ? (+travel || 0) / dt : 0;
    const v = prev && dt > 0 && dt < 1000 ? 0.5 * (+prev.v || 0) + 0.5 * raw : raw;
    return {t: now, v, dir: Math.abs(v) > 0.2 ? Math.sign(v) : 0, ahead: Math.abs(v) * 1000 / Math.max(1, +view || 0)};
  }

  /** #140: the page under the reading line: the last drawn page whose top is at or above y (px in the scrolled text;
   *  the line: a third of the screen under its top). from = the first drawn page, tops as bookWindow's. With cur
   *  (the page shown) and slack (px): the page shown stays while the line is less than slack into the page next to
   *  it, either way (v0.31, the emulator: a recitation that had just gone on to page 604 ended with the line 25 px
   *  above that page's top, and the page shown fell back to 603: the microphone's page was no longer the
   *  reciter's). */
  function bookPageAt(from, tops, y, cur, slack) {
    const first = Math.round(+from), list = (Array.isArray(tops) ? tops : []).map(Number);
    let p = first;
    list.forEach((t, i) => { if (t <= +y) p = first + i; });
    const c = Math.round(+cur), k = c - first, lee = +slack || 0;
    if (!(lee > 0) || !(k >= 0 && k < list.length) || p === c) return p;
    if (p === c - 1 && list[k] - +y < lee) return c;                              // the line just above the page shown
    if (p === c + 1 && +y - list[k + 1] < lee) return c;                          // … just into the page after it
    return p;
  }

  /** #40: the starter hint is offered in Blind while no word of the page is visible yet (said, revealed, final: with or
   *  without a session); Hidden's grey blocks and Shown are hints already. o = {mode, visibleOnPage}. */
  function starterHintAvailable(o) {
    return !!o && o.mode === 'blind' && !(+o.visibleOnPage > 0);
  }

  /** #36 (v0.16): the starter hint shown with a voice cue (the first «next», or a replay, before the first word,
   *  X2.15): where the sheet is offered (starterHintAvailable) and the session starts at the page's first word
   *  (sessionFirst = session.first, pageFirst = the session index of the page's first word, null outside the session):
   *  a session that starts further on the page would get the end of the page before, the wrong place. o = {mode,
   *  visibleOnPage, sessionFirst, pageFirst}. */
  function cueStarterHint(o) {
    return starterHintAvailable(o) && o.sessionFirst != null && o.pageFirst != null && +o.sessionFirst === +o.pageFirst;
  }

  /** #40 (user: "the minimum lines + a random 0 to 2 extra lines"): the previous page's line numbers the sheet shows,
   *  top to bottom, from starter_hint's answer (B3.8: lines = the n_min lines that identify the place last, up to 2
   *  candidate lines above them): the n_min last ones plus floor(rand * 3) more, as many as there are. n_min 0 (a page
   *  that starts a surah with its header on it, page 1): none. rand in [0, 1) (Math.random). */
  function starterHintLines(hint, rand) {
    const all = hint && Array.isArray(hint.lines) ? hint.lines.map(Number) : [];
    const nMin = hint ? Math.max(0, Math.round(+hint.n_min || 0)) : 0;
    if (!nMin || !all.length) return [];
    const r = Number.isFinite(+rand) ? clamp(+rand, 0, 0.999999) : 0;
    return all.slice(-Math.min(all.length, nMin + Math.floor(r * 3)));
  }

  // ---------------------------------------------------------------- U1.11 Progress sorting (user, 2026-10-01)
  const SORT_COLS = ['page', 'err', 'last'];
  const FIRST_DIR = {page: 1, err: -1, last: 1};   // first click: Page increasing, Err decreasing, Last revised oldest first
  const DEFAULT_SORT = [{col: 'page', dir: 1}];

  /** The sort state saved in the settings (`progress_sort`), cleaned: known columns, once each, dir 1 / -1. */
  function normalizeSortState(state) {
    const out = [];
    if (Array.isArray(state)) {
      for (const s of state) {
        if (!s || !SORT_COLS.includes(s.col) || out.some(o => o.col === s.col)) continue;
        out.push({col: s.col, dir: s.dir < 0 ? -1 : 1});
      }
    }
    return out.length ? out : DEFAULT_SORT.map(s => Object.assign({}, s));
  }

  /** A click on a column header: the same column as the active one reverses it; another one comes first with its
   *  first-click direction; the click history (most recent first) breaks the ties. */
  function nextSortState(state, col) {
    const cur = Array.isArray(state) ? state.filter(s => s && SORT_COLS.includes(s.col)) : [];
    if (cur.length && cur[0].col === col) return [{col, dir: -cur[0].dir}].concat(cur.slice(1).map(s => Object.assign({}, s)));
    return [{col, dir: FIRST_DIR[col]}].concat(cur.filter(s => s.col !== col).map(s => Object.assign({}, s)));
  }

  /** Progress rows {page, err, last_revised 'yyyy-mm-dd'} sorted by the click history, then the columns not clicked
   *  yet in their first-click direction (a new array; the input is not changed). */
  function sortProgressRows(rows, state) {
    const keys = normalizeSortState(state);
    for (const c of SORT_COLS) if (!keys.some(k => k.col === c)) keys.push({col: c, dir: FIRST_DIR[c]});
    const val = {page: r => +r.page, err: r => +r.err, last: r => r.last_revised || ''};
    return rows.slice().sort((a, b) => {
      for (const k of keys) {
        const x = val[k.col](a), y = val[k.col](b);
        if (x < y) return -k.dir;
        if (x > y) return k.dir;
      }
      return 0;
    });
  }

  /** #38 (user, 2026-10-23: "the table Progress page needs to be labeled with the sourat name … I don't want to write
   *  bakarah 20 times but also if we change the order … so do it in a good manner not too redundant"), revised by #95
   *  (v0.21, D3; user, 2026-11-01: "if both names are on the same page then put '... • Mariem' … if only one name per
   *  page then put 'Al-Fatiha'"): the Surah cells of the Progress rows in the order shown (rows = [{surahs: [ids,
   *  mushaf order], starts: [the ids whose ayah 1 is on the page]}], names = {id: English name}) -> [{text, title}].
   *  One surah: its name, always. Several: when the page's first surah does not start on it and the row just above
   *  holds it, "… • " + the names starting on the page; otherwise every name joined by " • " ("Surah n" for one the
   *  page does not know). A row without starts (an engine before 0.21): every surah but the first starts there (on a
   *  page of several surahs only the first may not). The title names them all; a row without surahs: both empty. */
  function progressSurahLabels(rows, names) {
    const nm = (id) => (names && names[id]) || `Surah ${id}`;
    return (rows || []).map((r, i) => {
      const ids = r && Array.isArray(r.surahs) ? r.surahs : [];
      const title = ids.map(nm).join(' • ');
      if (ids.length < 2) return {text: title, title};
      const starts = Array.isArray(r.starts) ? r.starts : ids.slice(1);
      const above = i > 0 && rows[i - 1] && Array.isArray(rows[i - 1].surahs) ? rows[i - 1].surahs : [];
      const goesOn = !starts.includes(ids[0]) && above.includes(ids[0]);
      return {text: goesOn ? ['…'].concat(ids.filter(id => starts.includes(id)).map(nm)).join(' • ') : title, title};
    });
  }

  /** #95 (v0.21, D3; user, 2026-11-01: "make the row dense when they are successive. if there is a gap then have a gap
   *  … so that we feel that there is at least a page here missing never recited"): the gap row drawn before each
   *  Progress row (rows in the order shown, state = the sort state) -> ['' | '⋯ N page(s) never recited', ...]: under
   *  the Page sort only (the first sort key, either direction), between two rows whose pages are not adjacent. */
  function progressGaps(rows, state) {
    const byPage = normalizeSortState(state)[0].col === 'page';
    return (rows || []).map((r, i) => {
      const n = byPage && i > 0 ? Math.abs(+r.page - +rows[i - 1].page) - 1 : 0;
      return n > 0 ? `⋯ ${n} page${n === 1 ? '' : 's'} never recited` : '';
    });
  }

  /** #95 (v0.21, D3; user: "add another column with a small pie that show how much of the page is actually still to be
   *  learned, it is just approximate"): a Progress row's pie {fill: the page's share of words in learned ayat, % of
   *  the circle, 1 decimal; label: 'n % learned'} (n rounded, 100 only when full, 0 only when empty); null for a row
   *  without words (an engine before 0.21). */
  function learnedPie(r) {
    const w = r ? +r.words : 0;
    if (!(w > 0)) return null;
    const lw = Math.max(0, Math.min(w, +r.learned_words || 0));
    const pct = lw === w ? 100 : lw === 0 ? 0 : Math.min(99, Math.max(1, Math.round(100 * lw / w)));
    return {fill: Math.round(1000 * lw / w) / 10, label: `${pct} % learned`};
  }

  /** #42 (user, 2026-10-25: "replace the date by the nb of days ago it was recited from: today, 1, 2, ... 99, +99 …
   *  no row is gonna consume two lines for no needed reason"): the Progress table's Days ago cell, from a page's
   *  last_revised 'yyyy-mm-dd' and today's date on the device's clock (same form; a time after it is ignored): 'today',
   *  '1' … '99', '99+' ([v0.20, #91] user: "the pace in the app +30 to 30+"; was +99 before); a date after today (a clock
   *  set back) reads 'today'. words (the Manzil check line): 'today', '1 day ago', '12 days ago', '99+ days ago'.
   *  Calendar days (UTC arithmetic: no DST shift); '' when either date is unreadable. */
  function daysAgoText(iso, today, words) {
    const day = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    const n = Math.round((day(today) - day(iso)) / 86400000);
    if (!Number.isFinite(n)) return '';
    if (n <= 0) return 'today';
    const t = n > 99 ? '99+' : String(n);
    return words ? `${t} day${n === 1 ? '' : 's'} ago` : t;
  }

  // ---------------------------------------------------------------- X2.12 (a) the manual mistake label (user, 2026-10-01)
  function manualMistake(st) { return !!(st && st.user && MISTAKE.has(st.status)); }

  /** The popover's verdict badge: {cls, text, below (under the threshold: treated as correct)}. */
  function statusLabel(st, threshold) {
    const s = st.status || 'pending';
    // #72 (v0.19, X2.12b): an insertion before the word (Meddeb's, or the user's own)
    if (manualMistake(st)) return {cls: 'wrong', text: st.ins ? 'manual labeled insertion' : 'manual labeled mistake', below: false};
    if (st.ins && s === 'wrong') return {cls: 'wrong', text: 'extra word before this word', below: !isMistake(st, threshold)};
    if (!MISTAKE.has(s) && s !== 'ok' && !s.startsWith('provisional')) return {cls: 'pending', text: 'not recited yet', below: false};
    if (s === 'ok' && st.user && st.auto) {
      // #67: "AI detected mistake and you keep the nature of it (skip or ...), but manually labeled ok" (S10, S10*)
      const a = st.auto;
      if (a.hinted && !st.hinted) return {cls: 'ok', text: 'correct (you) · hint removed', below: false};
      if (bad(a, threshold)) return {cls: 'ok', text: 'correct (you) · Meddeb: ' + aiNature(a), below: false};
    }
    if (s === 'ok') return {cls: 'ok', text: 'correct', below: false};
    if (s === 'hinted') return {cls: 'hinted', text: 'revealed by a hint (counted)', below: false};
    if (s.startsWith('provisional')) return {cls: 'prov', text: 'being confirmed', below: false};
    const below = !isMistake(st, threshold);
    if (s === 'wrong') return {cls: 'wrong', text: st.lost ? 'lost here: you jumped ahead' : 'different word heard', below};
    return {cls: 'missing', text: 'skipped', below};
  }

  /** The summary's verdict word (as recite/app.py verdict_label). */
  function summaryVerdict(st) {
    if (!st) return '?';
    if (manualMistake(st)) return st.ins ? 'manual labeled insertion' : 'manual labeled mistake';
    if (st.ins && st.status === 'wrong') return 'extra word before';   // #72 (v0.19, as verdict_label)
    if (st.lost) return 'lost';
    return {wrong: 'wrong', missing: 'skipped', hinted: 'hint'}[st.status] || st.status;
  }

  /** What the popover / summary show as "heard" for a mistake: nothing for a manual one (not the reason). */
  function shownHeard(st) {
    if (!st || !st.hyp || manualMistake(st) || st.status === 'ok' || st.status === 'provisional_ok') return null;
    return st.hyp;
  }

  /** One line of the word's history: a manual mistake reads "manual labeled mistake" without heard; a manual correct
   *  reading is "ok (you)". r = {outcome, source, heard} from the backend, or this session's {now, user, heard}. */
  function readingText(r) {
    const bad = r.outcome === 'mistake';
    const manual = r.source === 'mark' || (!!r.now && !!r.user);
    // #72 (v0.19, X2.12b): an insertion before the word: "extra word before" (what was heard: the extra words)
    if (bad && r.ins) return manual ? {label: 'manual labeled insertion', bad: true, you: false, heard: null, ins: true}
      : {label: 'extra word before', bad: true, you: false, heard: r.heard || null, ins: true};
    if (bad && manual) return {label: 'manual labeled mistake', bad: true, you: false, heard: null};
    return {label: bad ? 'mistake' : 'ok', bad, you: manual, heard: bad && r.heard ? r.heard : null};
  }

  /** #72 (v0.19, U1.4): the ⚡ popover's history: the insertions at this place among the word's readings (h: the
   *  summary), newest first {when, heard (the extra words; null: the user's own), you}, and how many of the readings. */
  function insLines(h) {
    const rs = (h && h.readings) || [];
    const items = rs.filter(r => r.outcome === 'mistake' && r.ins).reverse()
      .map(r => ({when: r.when, heard: r.source === 'mark' ? null : r.heard || null, you: r.source === 'mark'}));
    return {items, text: items.length ? `${items.length} of the last ${rs.length} reading${rs.length === 1 ? '' : 's'}`
      : 'no insertion here in the last readings'};
  }

  /** #72 (v0.19, U1.2, D6): how an insertion is drawn. st = the word's state in the session on screen, h = its history
   *  summary, ctx = {threshold, showHist}. A verdict on screen: an insertion (ins, a mistake at the threshold) = a red
   *  ⚡ in the gap before the word ('red') and the word not red (it was said right); any other mistake = the red word.
   *  No verdict on screen: a newest reading that is an insertion = a faded ⚡ ('hist') with the history layer on. */
  function insView(st, h, ctx) {
    ctx = ctx || {};
    const s = st || {};
    if (s.status && s.status !== 'pending') {
      const red = isMistake(s, ctx.threshold), ins = red && !!s.ins;
      return {bolt: ins ? 'red' : null, wordRed: red && !ins};
    }
    const r = h && h.readings, last = r && r.length ? r[r.length - 1] : null;
    return {bolt: ctx.showHist && last && last.outcome === 'mistake' && last.ins ? 'hist' : null, wordRed: false};
  }

  /** #72: the drawn words of rows (per line, or one list) in one list: an ayah marker ({marker: true}: it lies in the gap
   *  it belongs to) is none; #108 (v0.23, D11): nor the strip under the page (data-strip: {strip: true}) nor any rect
   *  without its page index (k). */
  function drawnWords(rows) {
    return [].concat(...(rows || []).map(r => (Array.isArray(r) ? r : [r]))).filter(w => w && !w.marker && !w.strip && w.k != null);
  }

  /** #72 (v0.19, X2.12b): the gap a tap at (x, y) falls in -> the page index of the word after it, or null. rows = the
   *  drawn words in reading order, per line or all in one list (Own size), each {k, kl (its first and last page index:
   *  a written word of two spoken words, U1.1e), left, right, top, bottom} (ayah markers {marker: true} are skipped:
   *  they lie in the gap they belong to); the rectangles as drawn at the tap. Words are grouped into lines by their
   *  top; the tap's line is the nearest, null when it is more than half a line away. Right to left: word k-1 is right
   *  of word k. Right of a line's first word = the gap before it (its word before is the previous line's last; the
   *  page's first word: no check); left of a line's last word = the gap before the next line's first word (none: null).
   *  Inside a word, or between words that are not consecutive (Blind: an unrevealed word between): null. */
  function gapAt(x, y, rows) {
    const words = drawnWords(rows);
    const lines = [];
    for (const w of words) {
      const cur = lines[lines.length - 1], mid = (w.top + w.bottom) / 2;
      if (cur && mid >= cur.top && mid <= cur.bottom) {
        cur.words.push(w); cur.top = Math.min(cur.top, w.top); cur.bottom = Math.max(cur.bottom, w.bottom);
      } else lines.push({words: [w], top: w.top, bottom: w.bottom});
    }
    let li = -1, best = Infinity;
    lines.forEach((ln, j) => {
      const d = y < ln.top ? ln.top - y : y > ln.bottom ? y - ln.bottom : 0;
      if (d < best) { best = d; li = j; }
    });
    if (li < 0 || best > (lines[li].bottom - lines[li].top) / 2) return null;
    const ws = lines[li].words;
    if (ws.some(w => x >= w.left && x <= w.right)) return null;
    // review of #72: a margin is a gap only next to the word (half a line: a centred line's empty half is none)
    const edge = (lines[li].bottom - lines[li].top) / 2;
    let before, after;
    if (x > ws[0].right) {
      if (x - ws[0].right > edge) return null;
      after = ws[0];
      const prev = lines[li - 1];
      before = prev ? prev.words[prev.words.length - 1] : null;
      if (!before) return after.k === 0 ? 0 : null;
    } else if (x < ws[ws.length - 1].left) {
      if (ws[ws.length - 1].left - x > edge) return null;
      before = ws[ws.length - 1];
      const next = lines[li + 1];
      after = next ? next.words[0] : null;
      // never across a surah's header and basmala into the next surah (rows say their surah: s)
      if (after && before.s != null && after.s != null && before.s !== after.s) return null;
    } else {
      const j = ws.findIndex((w, n) => n + 1 < ws.length && x < w.left && x > ws[n + 1].right);
      if (j < 0) return null;
      before = ws[j]; after = ws[j + 1];
    }
    return after && before.kl + 1 === after.k ? after.k : null;
  }

  /** Review of #72 (U1.2): the drawn word whose own box holds a tap at (x, y) -> its page index (k), or null. rows as
   *  gapAt's. The ⚡'s tap pad lies over the gap and may reach into the words beside it (a justified gap of a few
   *  pixels): a tap there is that word's (its popover, #67's double tap), never the ⚡'s. */
  function wordAt(x, y, rows) {
    const words = drawnWords(rows);
    const w = words.find(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
    return w ? w.k : null;
  }

  // #72 (v0.21, D7): a drag quicker than DRAG_FLICK_MS and long enough for the page swipe (U1.1c) is a flick that turns
  // the page, never an insertion; a click within DRAG_CLICK_MS of an insertion's drag is the drag's own (opens nothing)
  // v0.21 review: DRAG_MIN_PX of travel at least, else a tap that drifted over a word's edge (a justified gap is a few
  // px) or a tap on the ⚡'s pad (B's span, reaching into A's box) toggled an insertion and swallowed the popover
  const DRAG_FLICK_MS = 250, DRAG_CLICK_MS = 400, DRAG_MIN_PX = 12;

  /** #72 (v0.21, D7; user, 2026-11-01: "i put my finger on word A and move it to word B and release then insert
   *  +mistake electrc in between. same gesture also undo it"): a finger (or the mouse) down on word A and up on word B
   *  -> the page index of the later of the two (the ⚡ toggles in the gap before it, as the gap's double tap), or null.
   *  down = {k (A's page index, the span's data-k; null: it came down on no word), x, y, t (ms), top (the mushaf's
   *  scrollTop then)}; up = {x, y, t, top}; rows as gapAt's, read at the release. A and B are consecutive drawn words
   *  (A.kl + 1 = B.k, or the other way: either direction is the same gap), never across a surah (rows say s), never with
   *  an unrevealed word between (Blind). None: B is A (a tap), the release in a gap or off the words, the mushaf
   *  scrolled meanwhile (a scroll), or a quick flick (< DRAG_FLICK_MS) long enough to turn the page (swipePage). */
  function dragInsertAt(down, up, rows) {
    if (!down || down.k == null || !up) return null;
    if ((+up.top || 0) !== (+down.top || 0)) return null;
    const dx = up.x - down.x, dy = up.y - down.y;
    if (Math.hypot(dx, dy) < DRAG_MIN_PX) return null;
    if (up.t - down.t < DRAG_FLICK_MS && swipePage(dx, dy)) return null;
    const kb = wordAt(up.x, up.y, rows);
    if (kb == null || kb === +down.k) return null;
    const words = drawnWords(rows);
    const a = words.find(w => w.k === +down.k), b = words.find(w => w.k === kb);
    if (!a || !b || (a.s != null && b.s != null && a.s !== b.s)) return null;
    return a.kl + 1 === b.k ? b.k : b.kl + 1 === a.k ? a.k : null;
  }

  // ---------------------------------------------------------------- X2.12 (b) the page follows new recitation only
  const NO_FOLLOW = new Set(['mark', 'unmark', 'threshold', 'summary']);

  /** Does this `state` message move the mushaf to the cursor's page? Not for the answer to a mark / Remove / threshold
   *  change or to the live summary of a long press on ✗ n (B3.8 reply_to; D11, 2026-10-10), and not when the cursor did
   *  not move (a Remove after Stop jumped to the session's last page, user 2026-10-01). */
  function shouldFollowCursor(msg, prevCursor) {
    if (!msg || NO_FOLLOW.has(msg.reply_to)) return false;
    if (msg.cursor == null || msg.cursor < 0) return false;
    return msg.cursor !== prevCursor;
  }

  // ---------------------------------------------------------------- U1.4 the popover closes on a tap outside
  // U1.16 (review 2026-10-11): the bar's report button was no tap outside; issue #21 (v0.12): that button is gone. The
  // tap on ☰ (its Report line) is a tap outside (else the popover would float over Settings); a shake keeps the popover
  const INSIDE_IDS = new Set(['pop', 'summary', 'confirm']);

  /** `path` = event.composedPath() (the span clicked may already be detached: openPop re-renders the page). */
  function isOutsideTap(path) {
    for (const n of path || []) {
      if (!n) continue;
      if (n.id && INSIDE_IDS.has(n.id)) return false;
      const cls = n.classList ? Array.from(n.classList) : (typeof n.className === 'string' ? n.className.split(/\s+/) : []);
      // a word: it moves the popover there. D2 / D7 (2026-10-10): a bar (a mistake on a word not said yet, .w.concealed)
      // too: it opens the popover without the expected word (in v0.7 a tap on it closed the popover)
      if (cls.includes('w')) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- X2.1d the session follows into the next surah
  /** The `extended.index_map` entries (new ayat only) added to the session's {"s:a": start} map (a new object). */
  function mergeIndexMap(indexMap, entries) {
    const out = Object.assign({}, indexMap);
    for (const e of entries || []) out[`${e.surah}:${e.ayah}`] = e.start;
    return out;
  }

  // ---------------------------------------------------------------- U1.13 Listen
  // #31 (user, 2026-10-24): vary = Vary start and end (off: "the user checks this option"), gap_s = the pause between
  // plays (#89, user 2026-10-31: 6 s, was 3; 0-30); v = the form's version (20: the pause default is 6, migrateListenForm);
  // reciter (#93, user 2026-10-31: "add a combo box in listen to change the reader, yasser dussary as default"): an id of
  // RECITER_IDS, the ids of recite/listen.py RECITERS in their order (test_ui_logic.py checks they are the same); v0.21
  // (#93 reopened, user 2026-11-01, D10): Sudais added, then Mix (a reciter per play) and the Meddeb selection; v0.22
  // (#93, plan D8): Yasser Salamah's Hadr replaces his murattal, whose old id is an alias of it (RECITER_ALIASES, as the
  // engine's listen.reciter)
  const RECITER_IDS = ['yasser_ad-dussary', 'sudais', 'yaser_salamah_hadr', 'alafasy', 'fares_abbad', 'mix', 'meddeb'];
  const RECITER_ALIASES = {yaser_salamah: 'yaser_salamah_hadr'};
  // #115 (v0.23, D3; user, 2026-11-04: "the start-stop location (surah eya or page, default surah eya)"): Surah : Eyah
  // first; v 23 marks a form saved since (its tab a choice: migrateListenForm)
  const LISTEN_DEFAULT = {tab: 'ayah', surah: 1, ayah_from: 1, ayah_to: 7, page_from: 1, page_to: 1, repeat: 17, vary: false,
    gap_s: 6, v: 23, reciter: RECITER_IDS[0]};
  const OLD_GAP_S = 3;   // #89: the pause default before v0.20
  const TAB_V = 23;      // #115 (D3): a form saved before v0.23 kept the old default tab, Page
  const GAP_MAX_S = 30;
  const N_PAGES = 604;

  function int(v, dflt) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : dflt; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  /** #93: a known reciter id, else the default (Yasser Al-Dossary), as the engine's listen.reciter does (v0.22: an old
   *  id its new one). */
  function knownReciter(id) {
    const r = typeof id === 'string' && Object.prototype.hasOwnProperty.call(RECITER_ALIASES, id) ? RECITER_ALIASES[id] : id;
    return RECITER_IDS.includes(r) ? r : RECITER_IDS[0];
  }
  /** #143 (v0.32): an ayah bound of the Page tab ("s:a": listen_plan's page tab `from` / `to`, a quick chip's range
   *  across surahs cut where the recitation starts or ends): a surah 1-114 and one of its ayat (when chapters are known),
   *  else null. */
  function listenBound(v, chapters) {
    const m = /^(\d{1,3}):(\d{1,3})$/.exec(typeof v === 'string' ? v.trim() : '');
    if (!m) return null;
    const s = +m[1], a = +m[2], ch = (chapters || []).find(c => +c.id === s);
    return s >= 1 && s <= 114 && a >= 1 && (!ch || a <= +ch.verses_count) ? `${s}:${a}` : null;
  }
  const boundAt = (b) => { const [s, a] = b.split(':').map(Number); return s * 1000 + a; };
  /** #143: the valid bounds a form carries: {from, to}, either or none. */
  function listenBounds(f, chapters) {
    const out = {}, lo = listenBound(f && f.from, chapters), hi = listenBound(f && f.to, chapters);
    if (lo) out.from = lo;
    if (hi) out.to = hi;
    return out;
  }
  /** #143: the bounds the panel keeps while the boxes of the form's tab still hold the form's range (boxes = {surah,
   *  ayah_from, ayah_to, page_from, page_to}, the selects' values): the Page tab its pages, Surah : Eyah (review c7) its
   *  surah and ayat; an edited range is another range, uncut. */
  function listenKeepBounds(form, boxes) {
    const f = form || {}, b = boxes || {}, same = (k) => int(b[k], NaN) === +f[k];
    const kept = f.tab === 'ayah' ? same('surah') && same('ayah_from') && same('ayah_to') : same('page_from') && same('page_to');
    return kept ? listenBounds(f) : {};
  }

  /** #93: the Reciter select's options [{id, label}] from listen_reciters ([{id, label, name}], B3.14): the ids this page
   *  knows, in the engine's order (a label missing: the id); none (an engine without the call, a broken answer): Yasser
   *  alone. */
  function reciterOptions(list) {
    const out = (Array.isArray(list) ? list : []).filter(r => r && RECITER_IDS.includes(r.id))
      .map(r => ({id: r.id, label: String(r.label || r.id)}));
    return out.length ? out : [{id: RECITER_IDS[0], label: 'Yasser Al-Dossary 🕋'}];
  }

  /** The Listen form (saved as settings.listen), clamped: surah 1-114, ayat 1..verses of the surah, pages 1-604, a
   *  reversed range swapped, repeat >= 0 (extra plays of the whole range), vary (#31: true only when ticked) and gap_s
   *  (#31: whole seconds 0-30, 6 when unreadable), v (#89: always LISTEN_DEFAULT.v, so a save marks the form), reciter
   *  (#93: a known id, else Yasser's).
   *  chapters = [{id, verses_count}] or null.
   *  keepOrder: clamp only (the inputs while they are typed: "from 100" with 12..15 still shown must not become
   *  15..100 before "to 110" is typed; the saved form and the plan are swapped). */
  function clampListenForm(form, chapters, keepOrder) {
    const f = Object.assign({}, LISTEN_DEFAULT, form || {});
    const out = {tab: f.tab === 'ayah' ? 'ayah' : 'page'};
    out.surah = clamp(int(f.surah, 1), 1, 114);
    const ch = (chapters || []).find(c => +c.id === out.surah);
    const n = ch ? +ch.verses_count : Infinity;
    let a = clamp(int(f.ayah_from, 1), 1, n), b = clamp(int(f.ayah_to, a), 1, n);
    if (a > b && !keepOrder) [a, b] = [b, a];
    out.ayah_from = a; out.ayah_to = b;
    let p = clamp(int(f.page_from, 1), 1, N_PAGES), q = clamp(int(f.page_to, p), 1, N_PAGES);
    if (p > q && !keepOrder) [p, q] = [q, p];
    out.page_from = p; out.page_to = q;
    // #54: a box the user emptied means 0 (one play); a form without the field keeps the default
    const emptied = typeof f.repeat === 'string' && !f.repeat.trim();
    out.repeat = emptied ? 0 : clamp(int(f.repeat, LISTEN_DEFAULT.repeat), 0, 999);
    out.vary = f.vary === true;
    out.gap_s = clamp(int(f.gap_s, LISTEN_DEFAULT.gap_s), 0, GAP_MAX_S);
    out.v = LISTEN_DEFAULT.v;
    out.reciter = knownReciter(f.reciter);
    Object.assign(out, listenBounds(f, chapters));   // #143: the Page tab's ayah bounds, when valid
    return out;
  }

  /** #89 (user, 2026-10-31: "make default pause value to 6 seconds"): a `listen` saved before v0.20 (no marker v) with
   *  the old default pause 3 gets 6, once: the page saves it back with v (clampListenForm), so a 3 chosen afterwards
   *  stays 3 and Kotlin (the car, the shortcuts) reads 6 too. Anything else comes back as it was (a new object).
   *  #115 (v0.23, D3): a form saved before v0.23 (v under 23) opens on Surah : Eyah once (its Page tab was the old
   *  default, rarely a choice); a tab chosen since stays. Kotlin reads only whether `v` is there (ListenOptions). */
  function migrateListenForm(saved) {
    if (!saved || typeof saved !== 'object') return saved == null ? null : saved;
    const out = Object.assign({}, saved);
    if (out.v == null && int(out.gap_s, null) === OLD_GAP_S) out.gap_s = LISTEN_DEFAULT.gap_s;
    if (!(int(out.v, 0) >= TAB_V)) out.tab = 'ayah';
    return out;
  }

  /** #31: Vary and the pause between plays apply only with Repeat >= 1 (one play: nothing to vary, nothing to pause
   *  between): the form greys them out otherwise ("when they set repetition to 0 then gray it out"). */
  function listenOptionsOn(form) { return !!form && int(form.repeat, 0) >= 1; }

  /** #31: what a play carries along (engine.player.play's options; AndroidEngine's message, B3.14 plan.options). */
  function listenPlayOptions(form) {
    const f = form || {};
    return {vary: f.vary === true, gap_s: clamp(int(f.gap_s, LISTEN_DEFAULT.gap_s), 0, GAP_MAX_S)};
  }

  // ---- #31 the pass shapes: the same numbers in Kotlin (ListenLogic.kt PassShape) and here (§4 of the round's plan)
  /** The standard 32-bit mulberry32 generator: a function returning numbers in [0, 1). */
  function mulberry32(a) {
    return function () {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /** #31 (user, 2026-10-24: "randomize start and end with a +[0-4] eyats … the first one is always as is … fade out
   *  randomly in the middle of the last eya"): the shape of pass `pass` (1 = the first play) of a listening with seed
   *  `seed`: {before (extra ayat before the range, 0..maxBefore), after (0..the farthest step of marginAfter), fade (ms
   *  into the last extra ayah's file where its fade-out ends, or null)}. Pass 1: the exact range. Each pass is drawn
   *  alone (Resume, ⏮ across passes, the car's Repeat see the same plays). The fade ends on a word start of that ayah
   *  between 35 % and 65 % of it (its `cuts`), else at 35-65 % of the file when it lasts 3 s or more, else none.
   *  marginAfter = the plan's margin_after ({step, ms, cuts}); maxBefore = the farthest step of its margin_before. */
  function passShape(seed, pass, maxBefore, marginAfter) {
    if (!(pass > 1)) return {before: 0, after: 0, fade: null};
    const rng = mulberry32((seed ^ Math.imul(pass, 0x9E3779B9)) >>> 0);
    const ma = marginAfter || [];
    const maxAfter = ma.reduce((m, c) => Math.max(m, +c.step || 0), 0);
    const before = Math.floor(rng() * ((+maxBefore || 0) + 1));
    const after = Math.floor(rng() * (maxAfter + 1));
    let fade = null;
    if (after > 0) {
      const last = ma.filter(c => +c.step === after).pop();
      const r = rng();
      const cuts = last && Array.isArray(last.cuts) ? last.cuts : [];
      if (cuts.length) fade = cuts[Math.floor(r * cuts.length)];
      else if (last && last.ms != null && last.ms >= 3000) fade = Math.floor(last.ms * (0.35 + 0.30 * r));
    }
    return {before, after, fade};
  }

  /** #31: the farthest step of a margin (0 for none: a plan of an older engine, a whole surah). */
  function marginSteps(margin) { return (margin || []).reduce((m, c) => Math.max(m, +c.step || 0), 0); }

  // ---- v0.21 (#92 / #93, plan D9 / D10) what a clip plays: its `src` {rid, name, url, from_ms?, to_ms?, ms, fallback?}
  // (recite/listen.py); a Mix plan's clips also carry `mix`, a src per reciter: play k plays mix[(k - 1) % n]
  /** v0.21: the mix entry of play `pass` (1 = the first play: the first reciter, Yasser) among n. */
  function mixIndex(pass, n) { return n > 0 ? (((Math.max(1, Math.floor(+pass) || 1) - 1) % n) + n) % n : 0; }

  /** v0.21 (Mix, D10): a clip as play `pass` plays it: its mix entry as src (and its ms and, in the after-margin,
   *  its fade cuts); a clip without mix as it is. */
  function passClip(clip, pass) {
    if (!clip || !Array.isArray(clip.mix) || !clip.mix.length) return clip;
    const m = clip.mix[mixIndex(pass, clip.mix.length)] || {};
    const src = Object.assign({}, m); delete src.cuts;
    const out = Object.assign({}, clip, {src, ms: m.ms});
    if (Array.isArray(m.cuts)) out.cuts = m.cuts;
    return out;
  }

  /** v0.21: the plan as play `pass` plays it (passClip on its clips and margins); a plan without mix comes back
   *  unchanged (the same object). */
  function passPlan(plan, pass) {
    const has = (cs) => Array.isArray(cs) && cs.some(c => c && Array.isArray(c.mix));
    if (!plan || !(has(plan.clips) || has(plan.margin_before) || has(plan.margin_after))) return plan;
    const map = (cs) => (cs || []).map(c => passClip(c, pass));
    return Object.assign({}, plan, {clips: map(plan.clips), margin_before: map(plan.margin_before),
      margin_after: map(plan.margin_after)});
  }

  /** v0.21: where a clip's audio is: {url, from_ms, to_ms (null: the whole file), fallback, name}: its src, or for a
   *  plan saved by 0.20 (no src) reciter.base_url + key + ".mp3" (D4.5). */
  function clipSrc(reciter, clip) {
    const r = reciter || {}, s = clip && clip.src;
    if (s && s.url) return {url: s.url, from_ms: s.from_ms != null ? +s.from_ms : null, to_ms: s.to_ms != null ? +s.to_ms : null,
      fallback: s.fallback || null, name: s.name || r.name || ''};
    return {url: (r.base_url || '') + clip.key + '.mp3', from_ms: null, to_ms: null, fallback: null, name: r.name || ''};
  }

  /** #31: the clips of one pass: the plan's margin_before clips within `before` steps, its clips, its margin_after clips
   *  within `after` steps (the margins come in playing order, a basmala with its ayah 1); the last one carries
   *  fade_ms when the pass fades out. v0.21: pass given, Mix's clips of that play (passPlan). */
  function passClips(plan, shape, pass) {
    if (pass != null) plan = passPlan(plan, pass);   // v0.21: Mix's reciter of that play
    const s = shape || {before: 0, after: 0, fade: null};
    const after = (plan.margin_after || []).filter(c => +c.step <= s.after);
    const out = (plan.margin_before || []).filter(c => +c.step <= s.before).concat(plan.clips || [], after);
    if (after.length && s.fade != null) out[out.length - 1] = Object.assign({}, out[out.length - 1], {fade_ms: s.fade});
    return out;
  }

  /** #31: the volume while a pass fades out: from 1 down to 0 over the span that ends at the cut (#89: 3 s, was 1.8 s;
   *  at most the cut itself, so a cut under 3 s into the file fades from its start and never starts quiet). */
  const FADE_MS = 3000;
  function fadeVolume(posMs, endMs, spanMs) {
    const span = Math.min(spanMs || FADE_MS, endMs);
    return span > 0 ? clamp((endMs - posMs) / span, 0, 1) : 0;
  }

  // ---- #88 how long a listening lasts
  /** #88 (user, 2026-10-31: "always show the time length of the chosen segment … count the silence, verse randomness
   *  (even by estimation)"): {segS (one play of the plan's clips), totalS, plays} for the form's Repeat, pause and Vary,
   *  from the clips' `ms` (listen_plan); null when a length it needs is missing. Between two plays: the pause (0.25 s
   *  with Vary and a pause of 0, as the players do) and, with Vary, the average extra of a play (passShape draws
   *  before and after uniformly): before = the mean over k = 0..maxBefore of the margin_before clips with step <= k;
   *  after = the mean over k = 0..maxAfter of the steps < k plus half of step k (the fade-out's place, on average).
   *  v0.21 (Mix, D10): each play counts its own reciter's lengths (passPlan); segS is the first play's. */
  function listenEstimate(plan, form) {
    const ms = (cs) => { let t = 0; for (const c of cs) { if (!c || c.ms == null || !Number.isFinite(+c.ms)) return null; t += +c.ms; } return t; };
    if (!plan || !plan.clips || !plan.clips.length) return null;
    const f = clampListenForm(form);
    const plays = f.repeat + 1;
    const pause = f.gap_s || (f.vary ? 0.25 : 0);
    // {seg, extra} of one view of the plan (Mix: one per reciter): one play, and Vary's average extra of a later play
    const one = (v) => {
      const seg = ms(v.clips);
      if (seg == null) return null;
      if (!(f.vary && plays > 1)) return {seg, extra: 0};
      const mb = v.margin_before || [], ma = v.margin_after || [];
      const nb = marginSteps(mb), na = marginSteps(ma);
      let before = 0, after = 0;
      for (let k = 0; k <= nb; k++) {
        const t = ms(mb.filter(c => +c.step <= k)); if (t == null) return null; before += t;
      }
      for (let k = 0; k <= na; k++) {
        const t = ms(ma.filter(c => +c.step < k)), h = ms(ma.filter(c => +c.step === k));
        if (t == null || h == null) return null;
        after += t + h / 2;
      }
      return {seg, extra: before / (nb + 1) + after / (na + 1)};
    };
    const n = Math.max(1, ...plan.clips.map(c => (c && Array.isArray(c.mix) ? c.mix.length : 1)));
    const views = [];
    for (let i = 0; i < Math.min(n, plays); i++) { const r = one(passPlan(plan, i + 1)); if (!r) return null; views.push(r); }
    let total = 0;
    for (let i = 0; i < views.length; i++) {   // play p (0-based) is view p % n: count each view's plays
      const k = Math.floor((plays - 1 - i) / n) + 1, later = i === 0 ? k - 1 : k;
      total += k * views[i].seg + later * views[i].extra;
    }
    const segS = views[0].seg / 1000;
    return {segS, totalS: total / 1000 + (plays - 1) * pause, plays};
  }

  /** #88: "keep the numbers well rounded": rounded first, then the unit picked: under 10 s whole seconds, under a
   *  minute the nearest 5 s ("55 seconds"), under an hour whole minutes, at least 1 ("5 min"), under 10 h one decimal
   *  ("1 hour", "1.1 hours"), else whole hours. */
  function formatDuration(s) {
    const x = Math.max(0, +s || 0);
    const r = Math.round(x);
    if (r < 10) return `${r} second${r === 1 ? '' : 's'}`;
    const r5 = Math.round(x / 5) * 5;
    if (r5 < 60) return `${r5} seconds`;
    const m = Math.max(1, Math.round(x / 60));
    if (m < 60) return `${m} min`;
    const h1 = Math.round(x / 360) / 10;
    if (h1 < 10) return h1 === 1 ? '1 hour' : `${h1} hours`;
    return `${Math.round(x / 3600)} hours`;
  }

  /** #88: the caption's end: "≈ 55 seconds (total: 17 min with 18 plays)", "≈ 1.1 hours, no repetition"; '' without
   *  an estimate. */
  function listenDurationText(est) {
    if (!est) return '';
    return est.plays > 1 ? `≈ ${formatDuration(est.segS)} (total: ${formatDuration(est.totalS)} with ${est.plays} plays)`
      : `≈ ${formatDuration(est.segS)}, no repetition`;
  }

  /** The `listen_plan` parameters of the form's current tab (B3.14), #93 with its reciter (a known id, else Yasser's). */
  function listenParams(form) {
    const reciter = knownReciter(form.reciter);
    // #143: the bounds on both tabs (review c7: on Surah : Eyah they stop Vary's margins at a cut edge)
    return form.tab === 'ayah' ? Object.assign({tab: 'ayah', surah: form.surah, ayah_from: form.ayah_from, ayah_to: form.ayah_to},
      listenBounds(form), {reciter})
      : Object.assign({tab: 'page', page_from: form.page_from, page_to: form.page_to}, listenBounds(form), {reciter});   // #143
  }

  /** "= 18 plays" next to the repeat count (the range plays once, then `repeat` more times). */
  function playsText(repeat) { const n = (+repeat || 0) + 1; return `= ${n} play${n === 1 ? '' : 's'}`; }

  /** A quick button (listen_targets entry) fills in the form: its tab, pages and repeat; the Eyah tab gets the plan's
   *  first surah and its ayat when the target has a plan. */
  function listenFormFromTarget(target, form) {
    const out = Object.assign({}, LISTEN_DEFAULT, form || {});
    out.tab = target.tab === 'ayah' ? 'ayah' : 'page';
    if (target.page_from != null) { out.page_from = target.page_from; out.page_to = target.page_to != null ? target.page_to : target.page_from; }
    if (target.repeat != null) out.repeat = target.repeat;
    // #143 (v0.32): a range across surahs cut at the recitation's first / last ayah: its bounds; none: none (the form's go)
    delete out.from; delete out.to;
    Object.assign(out, listenBounds(target));
    const p = target.plan;
    if (p && p.surah) { out.surah = p.surah; out.ayah_from = p.ayah_from; out.ayah_to = p.ayah_to; }
    return out;
  }

  // ---------------------------------------------------------------- #115 (v0.23, D3) Listen in Recite: the panel
  // (user, 2026-11-04: "replace the listen in the menu, to a button play audio (a speaker like the Windows tray) in the
  // recite page after the mic button. on click: switch to show mode, enlarge the bottom row as much as needed to have
  // the start-stop location (surah eya or page, default surah eya) and quick shortcuts and the play button and
  // repetition … when i change the start it changes the text seen so you see the start already, and when you change
  // the end it changes the eya to see the end. once you press play it will reduce all that to keep only one row")
  /** D3: the panel's first range, the page on screen: Surah : Eyah = the page's surah (`surah`, the top bar's pick,
   *  when the page holds it, else the page's first ayah's), its first and last ayah there; Page = that page. The tab,
   *  Repeat and the rest stay the form's. ayahs = the page's [{surah, ayah}] (pageData.ayahs). */
  function listenFormFromPage(ayahs, page, form, surah) {
    const out = Object.assign({}, LISTEN_DEFAULT, form || {});
    const p = int(page, 0);
    if (p >= 1) { out.page_from = p; out.page_to = p; delete out.from; delete out.to; }   // #143: a new range, uncut
    const as = (Array.isArray(ayahs) ? ayahs : []).filter(a => a && +a.surah > 0 && +a.ayah > 0);
    if (!as.length) return out;
    const s = as.some(a => +a.surah === +surah) ? +surah : +as[0].surah;
    const mine = as.filter(a => +a.surah === s).map(a => +a.ayah);
    out.surah = s; out.ayah_from = Math.min(...mine); out.ayah_to = Math.max(...mine);
    return out;
  }

  /** D3: what the text shows while the range is picked (the live preview): the end that changed, {surah, ayah} on
   *  Surah : Eyah or {page} on Page: a new tab, a new surah or From: the start; To: the end; nothing of the range
   *  (Repeat, the reciter): null. prev null: the start. */
  function listenPreviewTarget(prev, next) {
    if (!next) return null;
    const start = next.tab === 'ayah' ? {surah: +next.surah, ayah: +next.ayah_from} : {page: +next.page_from};
    if (!prev || prev.tab !== next.tab) return start;
    if (next.tab === 'ayah') {
      if (+prev.surah !== +next.surah || +prev.ayah_from !== +next.ayah_from) return start;
      return +prev.ayah_to !== +next.ayah_to ? {surah: +next.surah, ayah: +next.ayah_to} : null;
    }
    if (+prev.page_from !== +next.page_from) return start;
    return +prev.page_to !== +next.page_to ? {page: +next.page_to} : null;
  }

  /** D3: selects, nothing typed: the end just picked (`end`: 'ayah_from' | 'ayah_to' | 'page_from' | 'page_to') moves
   *  the other one when it passes it (a From past To takes To along, a To before From takes From): the range is never
   *  reversed under the finger. A new object. */
  function followRangeEnd(form, end) {
    const f = Object.assign({}, form);
    const pair = {ayah_from: ['ayah_to', 1], ayah_to: ['ayah_from', -1], page_from: ['page_to', 1], page_to: ['page_from', -1]}[end];
    if (pair && (+f[end] - +f[pair[0]]) * pair[1] > 0) f[pair[0]] = f[end];
    return f;
  }

  /** #92 (v0.23, D17): word w is in what Listen plays (.w.playing): playing = {surah, ayah, to} (to: a unit clip's last
   *  ayah, Yasser's clean recording joins its ayat without a pause; absent = the ayah alone); null = nothing. */
  function playingHas(playing, w) {
    if (!playing || !w || +w.surah !== +playing.surah) return false;
    return +w.ayah >= +playing.ayah && +w.ayah <= +(playing.to || playing.ayah);
  }

  /** D3: the pale tint of the range while the panel is open (.w.inrange): a word of the Surah : Eyah tab's surah
   *  between its ayat, or every word of a page of the Page tab's range. */
  function inListenRange(form, w, page) {
    if (!form || !w) return false;
    if (form.tab === 'ayah') return +w.surah === +form.surah && +w.ayah >= +form.ayah_from && +w.ayah <= +form.ayah_to;
    if (!(+page >= +form.page_from && +page <= +form.page_to)) return false;
    const b = listenBounds(form), at = +w.surah * 1000 + +w.ayah;   // #143: cut at its ayah bounds
    return (!b.from || at >= boundAt(b.from)) && (!b.to || at <= boundAt(b.to));
  }

  /** D3: what closing the panel gives back ("close without playing restores mode/page/scroll"). saved = {mode, page,
   *  scroll} at its opening; now = {played (▶ or a start: what is on screen stays), mode, page}. The mode only while it
   *  is still Shown (a mode picked meanwhile stays); the page when the preview left it; the scroll (on that page).
   *  -> {mode, page, scroll}, null for what stays. */
  function listenPanelClose(saved, now) {
    const n = now || {};
    if (!saved || n.played) return {mode: null, page: null, scroll: null};
    return {mode: saved.mode && saved.mode !== 'show' && n.mode === 'show' ? saved.mode : null,
      page: +saved.page > 0 && +saved.page !== +n.page ? +saved.page : null,
      scroll: saved.scroll != null && Number.isFinite(+saved.scroll) ? +saved.scroll : null};
  }

  /** D3: the speaker left of the microphone shows only with the microphone off: never while it listens, looks for the
   *  place or a start opens, never during a review card, with the panel open (its own bar) or in Listen's row (its chip
   *  opens the panel). o = {running, paused, searching, starting, card, panel, bar, pending}; v0.23 review: pending = a
   *  microphone press waiting for the speech model (a start opens: seconds, a phone's download minutes). */
  function speakerButton(o) {
    o = o || {};
    // #128 (v0.24): a card with its result (cardDone) shows it: its tap opens Listen on the card's segment
    return !(o.searching || o.starting || o.pending || (o.running && !o.paused) || (o.card && !o.cardDone) || o.panel
      || o.bar === 'listen');
  }

  // #115 (v0.25; user, 2026-11-06: "in the listen row, add another row of quick buttons: this page, this surah, last
  // bloc I played, last last bloc I played, before before last bloc I played (with better names referring to the
  // content …), Al-Kahf, Al-Mulk, AYATUL KURSI, YA SIN, AL Rahmen … you can scroll horizontally through them")
  const LISTEN_FIXED = [['kahf', 18, 1, 110], ['mulk', 67, 1, 30], ['kursi', 2, 255, 255, 'Ayat al-Kursi'],
    ['yasin', 36, 1, 83], ['rahman', 55, 1, 78]];
  function rangeOnly(f) {
    f = f || {};
    return f.tab === 'page' ? Object.assign({tab: 'page', page_from: +f.page_from, page_to: +f.page_to}, listenBounds(f))   // #143
      : {tab: 'ayah', surah: +f.surah, ayah_from: +f.ayah_from, ayah_to: +f.ayah_to};
  }
  /** #115 (v0.25): a range named by its content: "p. 12–15", "Al-Kahf" (a whole surah), "Al-Baqarah 255–257". */
  function listenRangeName(f, chapters) {
    const r = rangeOnly(f);
    if (r.tab === 'page') {
      const pages = r.page_from === r.page_to ? `p. ${r.page_from}` : `p. ${r.page_from}–${r.page_to}`;
      // #143: "p. 293–305 (18:1–19:6)", "(from 18:1)", "(to 19:6)"
      const cut = r.from && r.to ? `${r.from}–${r.to}` : r.from ? `from ${r.from}` : r.to ? `to ${r.to}` : '';
      return cut ? `${pages} (${cut})` : pages;
    }
    const ch = (chapters || []).find(c => +c.id === r.surah), name = ch ? ch.name_simple : `Surah ${r.surah}`;
    if (ch && r.ayah_from === 1 && r.ayah_to === +ch.verses_count) return name;
    return r.ayah_from === r.ayah_to ? `${name} ${r.ayah_from}` : `${name} ${r.ayah_from}–${r.ayah_to}`;
  }
  /** #115 (v0.25): the shortcuts row: [{key, label, form}] (form: the range a press sets) in the user's order: this
   *  page, this surah, the last 3 ranges played (newest first, named by their content), then Al-Kahf, Al-Mulk, Ayat
   *  al-Kursi, Ya-Sin, Ar-Rahman; a range already in the row is not repeated. o = {page, surah, recent, chapters}. */
  function listenShortcuts(o) {
    o = o || {};
    const chs = o.chapters || [], out = [], seen = new Set();
    const add = (key, form, label) => {
      const sig = JSON.stringify(rangeOnly(form));
      if (seen.has(sig)) return;
      seen.add(sig); out.push({key, label: label || listenRangeName(form, chs), form: rangeOnly(form)});
    };
    if (+o.page >= 1) add('page', {tab: 'page', page_from: +o.page, page_to: +o.page}, 'This page');
    const ch = chs.find(c => +c.id === +o.surah);
    if (ch) add('surah', {tab: 'ayah', surah: +ch.id, ayah_from: 1, ayah_to: +ch.verses_count}, 'This surah');
    (Array.isArray(o.recent) ? o.recent : []).slice(0, 3).forEach((f, i) => {
      if (f && (f.tab === 'page' || f.tab === 'ayah')) add('recent' + i, f);
    });
    for (const [key, s, a, b, label] of LISTEN_FIXED) add(key, {tab: 'ayah', surah: s, ayah_from: a, ayah_to: b}, label);
    return out;
  }
  /** #115 (v0.25): the ranges played, newest first, at most 3, each once (settings.listen_recent). */
  function listenRecent(list, form) {
    const r = rangeOnly(form), sig = JSON.stringify(r);
    return [r].concat((Array.isArray(list) ? list : []).filter(f => f && JSON.stringify(rangeOnly(f)) !== sig).map(rangeOnly)).slice(0, 3);
  }

  /** #127 (v0.28; user, 2026-11-05: "be sure that the Juz, Sajda, 1/4, 1/2 symbols are shown with the text"): the
   *  mark before an ayah that opens a hizb quarter (۞) with its words: "Juz 2" (a juz opens there), "Hizb 5" (a hizb),
   *  else ¼ ½ ¾ of the hizb; null for another ayah. a = the page's ayah entry {quarter, juz}. */
  function quarterMark(a) {
    if (!a || !(+a.quarter >= 1)) return null;
    const q = +a.quarter, pos = (q - 1) % 4;
    const label = +a.juz >= 1 ? `Juz ${a.juz}` : pos === 0 ? `Hizb ${(q - 1) / 4 + 1}` : ['', '¼', '½', '¾'][pos];
    return {text: '۞', label, title: `${label === '¼' || label === '½' || label === '¾' ? label + ' of hizb ' + (Math.floor((q - 1) / 4) + 1) : label}`};
  }

  /** #126 (v0.28; user, 2026-11-05: "shaking the phone will either do the send feedback or replay with audio or
   *  nothing … default is replay"): the shake's action from the settings: shake_action, else 0.12-0.27's shake_report
   *  (ticked: feedback, else nothing set: the default); 'replay' | 'report' | 'none'. */
  function shakeAction(saved) {
    saved = saved || {};
    if (['replay', 'report', 'none'].includes(saved.shake_action)) return saved.shake_action;
    return saved.shake_report === true ? 'report' : 'replay';
  }

  // D3: the plays select (Repeat = plays − 1: settings.listen.repeat keeps its meaning for the car and the shortcuts);
  // the car's Repeat cycle (no repeat, 1, 3, 7, 17) is among them
  // #115 (v0.24; user, 2026-11-06: "x1, x3, x5, x11, x19, x40 only")
  const PLAYS = [1, 3, 5, 11, 19, 40];
  /** D3: the plays select's options [{repeat, text: '×19'}]: only PLAYS (#115, v0.24). */
  function playsOptions() { return PLAYS.map(n => ({repeat: n - 1, text: `×${n}`})); }
  /** #115 (v0.24): a saved Repeat (the car's 17, an older choice) as the nearest of PLAYS (the larger on a tie). */
  function snapRepeat(repeat) {
    const plays = clamp(int(repeat, LISTEN_DEFAULT.repeat), 0, 999) + 1;
    return PLAYS.reduce((best, n) => Math.abs(n - plays) <= Math.abs(best - plays) ? n : best, PLAYS[0]) - 1;
  }

  /** D3: the length in the panel's bar row, short: "≈ 3 min · total 1.1 hours" (one play, all the plays), "≈ 3 min"
   *  with one play; '' without an estimate (#88's numbers, L.listenEstimate). */
  function listenLengthText(est) {
    if (!est) return '';
    return est.plays > 1 ? `≈ ${formatDuration(est.segS)} · total ${formatDuration(est.totalS)}` : `≈ ${formatDuration(est.segS)}`;
  }

  /** D3: the now-playing chip of Listen's row: the ayah and the play, "2:255 · 3/18" (the clip's label, else surah:ayah;
   *  the pause between plays: "pause · 4/18", the play that follows); '' when no Listen plays (the car's Recite is
   *  none). */
  function listenChipText(s) {
    if (!s || !LISTEN_ON.has(s.status) || s.source === 'recite') return '';
    const n = +s.passes > 1 && +s.pass ? +s.passes : 0;
    if (s.kind === 'gap' || (s.label === 'Pause' && !s.key)) return 'pause' + (n ? ` · ${Math.min(+s.pass + 1, n)}/${n}` : '');
    const where = s.label || (+s.surah > 0 && +s.ayah > 0 ? `${+s.surah}:${+s.ayah}` : '…');
    return where + (n ? ` · ${+s.pass}/${n}` : '');
  }

  // ---- #105 (v0.23, D5) / #114 (D6) the quick chips
  const QUICK_KINDS = ['weak', 'learn', 'manzil'];
  const QUICK_NAMES = {weak: 'Weak page', learn: 'Learn page', manzil: 'Oldest page'};
  /** #105 (D5; user, 2026-11-02: "I prefer to just not show the button rather than polluting the UI with unavailable
   *  stuff, just wait to when it becomes available to show it. it can be hidden again if it does not exist anymore"):
   *  the quick chips from listen_targets' answer t: each kind's target, null = no chip; a failed call (t no object)
   *  keeps the chips drawn last (prev; none before: none). The keys stay the engine's (manzil, #114). */
  function quickChips(t, prev) {
    const out = {};
    const from = t && typeof t === 'object' ? t : (prev || {});
    for (const k of QUICK_KINDS) out[k] = from[k] && typeof from[k] === 'object' ? from[k] : null;
    return out;
  }

  /** #105 / #114 (D5, D6: "Oldest page" on screen): a chip's words: {label (the engine's; Learn page always, its
   *  "Next to learn" is the car's), short (the detail's first part: "p. 12", "1:1", "p. 12–15"), lock (#91: Learn page
   *  locked: the reason, said in a toast at its tap; '' otherwise), title}. review = the Review exists (L.reviewOn). */
  function quickChipView(kind, q, review) {
    const t = q || {};
    const label = kind === 'learn' ? QUICK_NAMES.learn : String(t.label || QUICK_NAMES[kind] || kind);
    const detail = String(t.detail || '');
    const lock = kind === 'learn' ? learnLockReason(t.lock, review) : '';
    const n = clamp(int(t.repeat, 0), 0, 999) + 1;
    return {label, short: detail.split(' · ')[0], lock,
      title: `${lock ? lock + ' (advice: it still plays). ' : ''}${label}: ${detail || 'its range'}, ${n} play${n === 1 ? '' : 's'}`};
  }

  /** U1.1b: the 15 lines of a page, with the leading empty lines of pages 1 and 2 (7 empty, then the text) shared above
   *  and below the text, so the opening pages are centred like the printed mushaf instead of sitting at the bottom. */
  function centreLines(lines) {
    let n = 0;
    while (n < lines.length && lines[n].kind === 'empty') n++;
    const move = n < 2 ? 0 : Math.ceil(n / 2);   // 7 -> 3 above, 4 below: the text sits a little above the middle
    if (!move || n === lines.length || lines[lines.length - 1].kind === 'empty') return lines.slice();
    return lines.slice(move).concat(lines.slice(0, move));
  }

  /** About > Licences (P0.6): the licenses/<file> mentions of an already escaped text become links to the viewer
   *  (data-lic); a URL that merely contains "licenses/" (creativecommons.org/licenses/by/4.0/) is left alone. */
  function linkLicenceFiles(html) {
    return String(html).replace(/(^|[^\w\/.\-])licenses\/([\w\-]+(?:\.[\w\-]+)+)/g,
      (m, pre, f) => `${pre}<a href="#" data-lic="${f}">licenses/${f}</a>`);
  }

  /** The now-playing line from a player state (engine.player.onState). Between clips (each one loads) it keeps the
   *  ayah and the pass: only the plan's very first clip says "Loading" (K7, no flash at every ayah). */
  function nowPlayingText(s) {
    if (!s || !s.status || s.status === 'idle') return '';
    if (s.status === 'ended') return 'Finished';
    if (s.status === 'error') return 'Error: ' + (s.message || 'cannot play');
    const parts = [];
    // #31: the pause between two plays (the PC player: no clip; Android: its pause item): the play that comes next
    if (s.kind === 'gap' || (s.label === 'Pause' && !s.key)) {
      parts.push(s.status === 'paused' ? 'Paused' : 'Pause');
      if (s.passes > 1 && s.pass) parts.push(`then pass ${Math.min(+s.pass + 1, +s.passes)} / ${s.passes}`);
      return parts.join(' · ');
    }
    if (s.status === 'paused') parts.push('Paused');
    if (s.status === 'loading' && (s.index == null || (s.index === 0 && (s.pass || 1) === 1))) parts.push('Loading');
    if (s.label) parts.push(s.label);
    if (s.passes > 1 && s.pass) parts.push(`pass ${s.pass} / ${s.passes}`);
    if (s.to_download && s.downloaded != null && s.downloaded < s.to_download) parts.push(`downloaded ${s.downloaded} / ${s.to_download}`);
    return parts.join(' · ');
  }

  // ---------------------------------------------------------------- U1.4c the speech model, loaded at the first press
  const MODEL_LOADS = 3;   // `load` asked at most 3 times when nobody is loading the model

  /** The next step of ensureModel from the engine's last answer r ({ready, loading, installed, downloading, pct, error},
   *  from `ready` or `load`) and what was done ({loads, downloaded, waited (a download this press waited on), justLoaded}):
   *  'done', 'download' (a phone without the model, B3.13: once, before any load; Kotlin joins its own download or
   *  starts one), 'load', 'poll' (wait, then ask `ready`; always after a load that is not ready yet; `downloading`: Kotlin
   *  downloads the model, D1 (v0.9): never a second download) or 'fail' with `why` (`download`: the download failed).
   *  D2 (v0.9, user 2026-10-11): installed === false comes before any error: a fresh phone's `ready` also carried "the
   *  speech model is not downloaded yet" as an error, tested first, so the press failed (in red, for ever) instead of
   *  downloading. #78 (v0.20, D5) review: done.retry (Android, engine.holdsAudio) and the model installed: an error
   *  before this press loaded (a failed load, a held start discarded) is loaded once more (Kotlin's `load` loads again
   *  from "error: ..."); its error then fails. The PC and the web fail at once as before. */
  function modelStep(r, done) {
    r = r || {}; done = done || {};
    if (r.ready) return {step: 'done'};
    if (r.downloading) return {step: 'poll', downloading: true};
    if (r.installed === false) {
      if (!done.downloaded && !done.waited && !done.loads) return {step: 'download'};
      return {step: 'fail', download: true, why: String(r.error || 'the download did not finish')};
    }
    if (r.error && done.retry === true && r.installed === true && !done.loads) return {step: 'load'};
    if (r.error) return {step: 'fail', why: String(r.error)};
    if (r.loading || done.justLoaded) return {step: 'poll'};
    if ((done.loads || 0) >= MODEL_LOADS) return {step: 'fail', why: 'the model did not load'};
    return {step: 'load'};
  }

  /** D2 (v0.9, user 2026-10-11: "it should download automatically with a small progress bar"): what the page shows for
   *  Kotlin's download of the speech model (D1) from its last model_download event m ({state: 'running' | 'done' |
   *  'failed', pct, bytes, total, error, retry_s}): {show (the thin bar on the bottom bar's top edge), pct (0-100, whole),
   *  title, busy (the microphone busy-outlined), toast: null | {text, error, ms}}. done: "Speech model downloaded." 3 s;
   *  failed: a red toast that hides after 10 s, unless it failed for the same reason as the failure said last
   *  (lastFailure: Kotlin retries by itself, 30 s ... every 10 min, and says each failure). */
  function modelDownloadView(m, lastFailure) {
    const st = m && typeof m === 'object' ? m.state : null;
    const out = {show: false, pct: 0, title: '', busy: false, toast: null};
    if (st === 'running') {
      const raw = m.pct != null ? +m.pct : (+m.total > 0 ? 100 * (+m.bytes || 0) / +m.total : 0);
      out.pct = clamp(Math.round(Number.isFinite(raw) ? raw : 0), 0, 100);
      out.show = out.busy = true; out.title = `Downloading the speech model: ${out.pct} %`;
    } else if (st === 'done') {
      out.toast = {text: 'Speech model downloaded.', error: false, ms: 3000};
    } else if (st === 'failed') {
      const why = String(m.error == null ? '' : m.error);
      if (lastFailure == null || why !== String(lastFailure)) {
        const reason = why.trim().replace(/[.\s]+$/, '');
        out.toast = {text: `Could not download the speech model${reason ? ': ' + reason : ''}. It tries again by itself `
          + 'when the internet is back.', error: true, ms: ERROR_TOAST_MS};
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- the toast (D2, v0.9)
  const TOAST_MS = 4000, ERROR_TOAST_MS = 10000;

  const READ_BASE_MS = 2000, READ_CHAR_MS = 80, READ_MAX_MS = 20000;

  /** #64 (user, 2026-10-29: "i don't even have time to read them"): the time to read a toast, 2 s + 80 ms a character
   *  (12.5 characters a second), at most 20 s. */
  function readingMs(text) {
    return Math.min(READ_MAX_MS, READ_BASE_MS + READ_CHAR_MS * String(text == null ? '' : text).length);
  }

  /** How long a toast stays (ms): what the caller asks (Infinity: until another message, e.g. the text size while
   *  pinching), else 4 s; an error 10 s unless a duration is given, and never for ever (user, 2026-10-11: "the red
   *  message should disappear after a while"; v0.8 kept errors until the next message or Esc). #64: never less than
   *  the text's reading time (readingMs), a caller's shorter duration included. */
  function toastMs(error, ms, text) {
    const n = ms == null ? NaN : +ms, read = readingMs(text);
    if (error) return Math.max(Number.isFinite(n) && n > 0 ? n : ERROR_TOAST_MS, read);
    const asked = ms == null || Number.isNaN(n) ? TOAST_MS : n;
    return asked === Infinity ? asked : Math.max(asked, TOAST_MS, read);
  }

  /** After the model loaded (seconds on a PC, minutes for a phone's download), whether the press that asked for it
   *  still starts: 'start', 'busy' (a session or a search started meanwhile) or 'left' (the user left Recite, e.g. to
   *  play something in Listen: a microphone session there would record the reciter, U1.13; or pressed Listen's play
   *  meanwhile (`played`), which opens Recite since 2026-10-04: the session would stop that playback; or the page is
   *  `hidden`: the app went to the background during a download, review 2026-10-11: no microphone from there). v0.23
   *  review (#115 D3): Listen is a panel inside Recite: the panel open meanwhile (`panel`) is the old view left. */
  function startAfterModel(s) {
    s = s || {};
    if (s.running || s.starting || s.searching) return 'busy';
    return s.view === 'recite' && !s.panel && !s.played && !s.hidden ? 'start' : 'left';
  }

  /** #78 (v0.20, D5; user, 2026-10-30: "why don't you just start recording on clic and when the model loading is done
   *  you forward the recording fifo until reaching the live audio"): what a microphone or search press does, from the
   *  engine's `ready` answer r ({ready, installed, downloading, error}) and `holds` (engine.holdsAudio: Android keeps
   *  the audio while the model loads): 'now' (ready), 'hold' (the session and the microphone open at once while an
   *  installed model loads: holds, installed, not downloading, no load error) or 'wait' (the model first, as before:
   *  the PC, the web, a model missing or downloading, a load that failed). */
  function startPlan(r) {
    r = r || {};
    if (r.ready) return 'now';
    return r.holds === true && r.installed === true && !r.downloading && !r.error ? 'hold' : 'wait';
  }

  // ---------------------------------------------------------------- X2.2 text modes: what is visible, Shown resets
  const FINAL = new Set(['ok', 'wrong', 'missing', 'hinted']);
  const CONFIRMING = new Set(['provisional_wrong', 'provisional_missing']);

  /** D4 (#4, user 2026-10-10): a verdict being confirmed as a mistake (taupe, "gris tourterelle"): provisional wrong /
   *  skipped at or above the threshold, not the user's own mark. It is no reading of the word's history (yet). */
  function confirming(st, threshold) {
    return !!st && !st.user && CONFIRMING.has(st.status) && st.score >= threshold;
  }

  /** D2 (#2, 2026-10-10): a mistake on a word the reciter never said correctly: the tracker conceals it (X2.4c, the lost
   *  word, until said, revealed or Stop), or a final wrong / skipped verdict at or above the threshold, or one being
   *  confirmed, on a word neither marked by the user, nor revealed (hinted), nor said correctly once (`said`, B3.8).
   *  A concealed word the user marked correct (+ Correct after the replay) is no mistake: it is no bar either. */
  function unsaidMistake(st, threshold) {
    if (!st) return false;
    if (st.concealed) return !(st.user && st.status === 'ok');
    if (st.user || st.hinted || st.said) return false;
    return ((st.status === 'wrong' || st.status === 'missing') && st.score >= threshold) || confirming(st, threshold);
  }

  /** Is this word visible (not a grey block in Hidden, rendered at all in Blind)? st = its session state; o = {inRevealed
   *  (revealed with ◂ / ⏮ outside a session), inShown (appeared during this session: never disappears, U1.2d, but
   *  before `first` after a #33 restart further on), gi (its
   *  session index or null), first (X2.1c: words before a mid-page start are never shown), cursor, remask (X2.2, user
   *  2026-10-04: a finished session's words were hidden again by a switch to / from Shown), live (a session runs or is
   *  paused, ■ not pressed) and threshold (D2: during it a mistake on a word not said yet is a bar, not the word; a
   *  provisional verdict on a word not said yet is not the word either (review 2026-10-11, #2: a word heard only as
   *  nonsense, D6, or wrong under the threshold, was drawn, joined `shown` and stayed the word once it turned "being
   *  confirmed"): it shows once said, final, revealed or after ■); #39 (v0.16): inCue (a word of a review card's cue,
   *  drawn greyed before the run-up: never a word of the session, never a hint)}.
   *  Independent of the text mode on purpose: the page adds every visible word to `shown` (the cue's words excepted). */
  function wordVisible(st, o) {
    o = o || {};
    const first = o.first || 0;
    if (o.inRevealed || o.inCue) return true;
    // #33 review: a restart further on (first grew) puts the words before it back to not recited: shown before, they
    // are no longer (X2.1c), unless hinted or marked by the user
    if (o.inShown && o.gi != null && o.gi < first && !(st && (st.hinted || st.user))) return false;
    if (o.inShown) return true;      // U1.2d; #7: a word on screen that turns lost stays (clickable)
    if (o.remask) return false;
    if (o.live && unsaidMistake(st, o.threshold)) return false;   // its bar shows the mistake, not the word
    const status = String(st.status || 'pending');
    if (status.startsWith('provisional') && o.live && !st.said && !st.hinted) return false;   // not said yet: hidden
    return !!st.hinted || FINAL.has(status) || status.startsWith('provisional') || (o.gi != null && o.gi >= first && o.gi <= o.cursor);
  }

  /** D2: the bar drawn instead of a word in Hidden / Blind during a session (fixed length, no clue): 'lost' (red: a final
   *  verdict, or the word the tracker concealed), 'confirming' (taupe: being confirmed) or null (no bar: the word, a
   *  grey block or nothing). o = wordVisible's o + mode. After ■ (live false) nothing is a bar. */
  function placeholderKind(st, o) {
    o = o || {};
    if (!st || o.mode === 'show' || o.remask || !o.live || wordVisible(st, o) || !unsaidMistake(st, o.threshold)) return null;
    return st.concealed || FINAL.has(st.status) ? 'lost' : 'confirming';
  }

  /** X2.2 / #29 (user, 2026-10-20: "in blind mode the user should not know yet he finished the ayah until he recited the
   *  first word of next ayah"): is an ayah's marker drawn? Shown and Hidden draw every marker. In Blind it needs the
   *  ayah's whole last written word visible (lastSeen, U1.1e) and either the next ayah's whole first written word
   *  visible (nextSeen: said, final or revealed), no next ayah (hasNext false: 114:6), or the session that went through
   *  the ayah over (closed: ■ or a saved session, the result view). Only the drawing waits: the ayah counts as recited
   *  with its last word. o = {mode, lastSeen, hasNext, nextSeen, closed}. */
  function ayahMarkerShown(o) {
    o = o || {};
    if (o.mode !== 'blind') return true;
    if (!o.lastSeen) return false;
    return !o.hasNext || !!o.nextSeen || !!o.closed;
  }

  /** #86 (v0.20, D12; user 2026-10-31: "in the blid mode, the eya number is actually a big of a hint … empty accolade
   *  "{  }" only the hidden mode and the show mode will print the number"): an ayah marker's text, '﴿n﴾'; in Blind
   *  '﴿' + two no-break spaces + '﴾'. The car's picture keeps its number (CarText.kt: it shows only after the ayah). */
  function ayahMarkerText(n, mode) {
    return mode === 'blind' ? '﴿  ﴾' : '﴿' + n + '﴾';
  }

  /** #113 (v0.23, D9; user, 2026-11-04: "when i start reciting in the middle of the page there is no sign that i
   *  skipped anything at the beginning of the page, in Blind mode … maybe better just keep some space and eventually
   *  3 dots"): where Blind draws its "…" (the words before the first word drawn were not recited). lines = the page's
   *  lines (pageLines: {kind, runs: [[start, n, ayahEnd]]}), drawn[k] = page word k is drawn (a word, a bar, a review
   *  card's grey cue), o = {fit, words (the page's: {surah, ayah, idx})} -> null or {line (index in lines), at, k (the
   *  first drawn word)}: 'inline' on k's line when that line holds a skipped word (the "…" takes its room), else
   *  'alone' on the nearest words line above (wholly skipped, so blank: the "…" centred there); Own size (fit 'free'):
   *  'para', a line of its own before the paragraph that holds k. None when nothing is drawn (the starter hint's
   *  case, #40), when k is the page's first word, or when k opens a surah (its header says where it starts). */
  function skipMark(lines, drawn, o) {
    o = o || {};
    const d = Array.isArray(drawn) ? drawn : [], ws = Array.isArray(o.words) ? o.words : [];
    const k0 = d.findIndex(Boolean);
    if (k0 <= 0) return null;
    const w = ws[k0];
    if (w && +w.ayah === 1 && +w.idx === 0) return null;
    const ls = Array.isArray(lines) ? lines : [];
    const words = (ln) => !!ln && ln.kind === 'words' && Array.isArray(ln.runs) && ln.runs.length > 0;
    const li = ls.findIndex(ln => words(ln) && ln.runs.some(([s, n]) => k0 >= +s && k0 < +s + +n));
    if (li < 0) return null;
    if (o.fit === 'free') return {line: li, at: 'para', k: k0};
    if (Math.min(...ls[li].runs.map(run => +run[0])) < k0) return {line: li, at: 'inline', k: k0};
    for (let j = li - 1; j >= 0; j--) if (words(ls[j])) return {line: j, at: 'alone', k: k0};
    return null;
  }

  /** #107 (v0.23, D10; user, 2026-11-02, issue #107: a tap on the ayah marker {62} underlines the fewest words before
   *  it, from the end of the ayah backwards, that tell the place uniquely, so a qari can recite on from 2:63; it may be
   *  longer than an ayah and run onto the page before): the words the marker of ayah s:a links to. words / ayahs = the
   *  page's (`ayahs[].link` = k of quran_text.context_words(s, a + 1), #40's table, B3.8; `link_header`) -> {k, keys
   *  (page word indices in reading order: the last k words before the marker on this page, never out of the surah),
   *  before (how many of them are on the page before), header (they reach the surah's start: its header is part of
   *  them), next {surah, ayah}} | {end: true, next: the next surah's first ayah or null} (a surah's last ayah) | null
   *  (no such ayah on the page, or its entry has no `link`). */
  function ayahLink(words, ayahs, s, a) {
    const ws = Array.isArray(words) ? words : [];
    const e = (Array.isArray(ayahs) ? ayahs : []).find(x => x && +x.surah === +s && +x.ayah === +a);
    if (!e || !('link' in e)) return null;   // an engine without the link (none on screen)
    if (e.link == null) return {end: true, next: +s < 114 ? {surah: +s + 1, ayah: 1} : null};
    const end = +e.start + +e.n - 1;
    let first = end;
    while (first > 0 && ws[first - 1] && +ws[first - 1].surah === +s) first--;
    const k = Math.max(1, Math.round(+e.link) || 1), from = Math.max(first, end - k + 1);
    const keys = [];
    for (let j = from; j <= end; j++) keys.push(j);
    return {k, keys, before: Math.max(0, k - keys.length), header: !!e.link_header, next: {surah: +s, ayah: +a + 1}};
  }

  /** #107 (v0.23, D10): the toast of a marker's tap. o = {k, before (words on the page before), page (its number),
   *  next ('2:63'), mode, header (the surah's name when the words reach its start), hidden (how many of them a live
   *  session does not show yet), end, nextSurah (a surah's last ayah: the next surah's name; none: 114:6)}. Blind never
   *  names the ayah (#86: the number is a clue). */
  function ayahLinkText(o) {
    o = o || {};
    if (o.end) return o.nextSurah ? `The surah ends here: ${o.nextSurah} follows.` : "The Qur'an ends here.";
    const k = Math.max(1, Math.round(+o.k) || 1), one = k === 1;
    const who = o.mode === 'blind' || !o.next ? 'The next ayah' : String(o.next);
    const these = one ? 'this word' : `these ${k} words`;
    const out = [o.header ? `${who} is certain after ${these}, counted from the start of ${o.header} (its name tells it).`
      : `${who} is certain after ${these}: ${one ? 'it occurs' : 'they occur'} only once in the Qur'an.`];
    const b = Math.round(+o.before) || 0;
    if (b > 0 && o.page) out.push(b === 1 ? `The first one is on page ${o.page}.` : `The first ${b} are on page ${o.page}.`);
    const h = Math.round(+o.hidden) || 0;
    if (h > 0) out.push(h === 1 ? '1 of them is not shown yet.' : `${h} of them are not shown yet.`);
    return out.join(' ');
  }

  /** U1.2b (D4, 2026-10-10): this session's reading of a word for the history glow: the user's mark, or a final
   *  verdict ('mistake' at or above the threshold, else 'ok'); a provisional verdict is no reading (it was the orange
   *  glow of #4). null outside a session, and once it is saved (the server's readings hold it: no double count).
   *  ctx = {session (one is on the page), saved}. */
  function sessionOutcome(st, threshold, ctx) {
    ctx = ctx || {};
    if (!st || !ctx.session || ctx.saved) return null;
    if (st.user) return st.status === 'ok' ? 'ok' : 'mistake';
    if (FINAL.has(st.status)) return isMistake(st, threshold) ? 'mistake' : 'ok';
    return null;
  }

  /** B3.8: a session word (state / session_load) as the page keeps it (D2, 2026-10-10: `said` included). */
  function wordState(w) {
    w = w || {};
    const st = {status: w.status || 'pending', score: w.score == null ? 0 : w.score, hyp: w.hyp == null ? null : w.hyp,
      hinted: !!w.hinted, lost: !!w.lost, concealed: !!w.concealed, said: !!w.said, user: !!w.user,
      t0: w.t0 == null ? null : w.t0, t1: w.t1 == null ? null : w.t1};
    // #72 (v0.19, X2.12b): an insertion before the word, w0 = its own start (t0..w0: the extra words)
    if (w.ins) { st.ins = true; st.w0 = w.w0 == null ? null : w.w0; }
    // #67: a loaded session's label of the user's carries the tracker's own state under it (session_load's auto): a
    // whole word state (the replay times kept), drawn as it is when a double tap gives it back (#72: with its own ins)
    if (w.auto) st.auto = wordState(Object.assign({}, w, {ins: false}, w.auto, {user: false, auto: null}));
    return st;
  }

  /** D1 (#1, 2026-10-10): what ◂ / ⏮ send during a session. ◂ reveals the earliest bar of the page shown first (hint{i},
   *  barGi = its session index; v0.7 revealed the word after the cursor and left the red bar), else the word after the
   *  reciter (hint without i, X2.4b); ⏮ is unchanged (the rest of the ayah, skip_to without i). */
  function sessionRevealMsg(kind, barGi, silent) {
    // #49 (v0.17): silent = a Review card with the microphone off: the words are read in the mind (B3.8 {silent})
    const m = kind !== 'word' ? {type: 'skip_to'} : barGi != null && barGi >= 0 ? {type: 'hint', i: +barGi} : {type: 'hint'};
    if (silent) m.silent = true;
    return m;
  }

  /** #73 (v0.19, D2; user 2026-10-29: "when the session is paused or stopped and you clic next it counts as ok, until
   *  he double clic to flip it … but not the hidden mode"): are ◂ / ⏮ during a session a silent reading (#49:
   *  hint{silent} / skip_to{silent})? Only while the user paused it (not the page's own pause around a clip or a
   *  replay: autoPaused), never on the car's session the page follows (car), never in Hidden (the mode wins, a card
   *  too); then in Blind, a live Review card (#49) or a card left with ✕ (cardSilent, #57).
   *  v0.22 (#101 D2/P4; user, 2026-11-02: "I am ok with the proposal do them all"): one meaning per gesture, the modes
   *  only draw: the microphone off by the user = read, in every mode (a card or not; in Hidden the engine makes the
   *  word a practice row, counted nowhere: practice_words). o = {paused, autoPaused, car, card, cardSilent, mode}
   *  (card, cardSilent, mode: no longer read). */
  function silentReveal(o) {
    o = o || {};
    return !!o.paused && !o.autoPaused && !o.car;
  }

  /** #73 (v0.19, D3): ◂ / ⏮ with no session running on the page. Blind: 'silent_start' (a silent session starts at the
   *  word they reveal, start{mic_off, at}), 'wait' while a start is under way (its one pending reveal is queued: the
   *  press does nothing); a search, a Review card on screen (its strip decides), Hidden and Shown: 'show' (X2.3: only
   *  shown). #73 review: a start stops Listen and, on Android, ends the engine's session: 'show' while Listen plays,
   *  loads or is paused (listening) or the car's Recite owns the engine (car: its recitation or its Find where I am, the
   *  page following nothing); 'wait' too while a press's start waits for the model download or load (modelBusy: a
   *  start then cancels that wait or is dropped). Review of 0.19: 'wait' also while ■ still saves the session on screen
   *  (stopping: a new session opened over it, and on the web its `done` closed the new one). o = {mode, running,
   *  starting, searching, review, listening, car, modelBusy, stopping}. v0.22 (#101 D2): Hidden too ('silent_start':
   *  the words read there are practice rows); Shown has no ◂ (v0.21, D5): 'show'. */
  /** v0.22 review (#97, user 2026-11-01: "I recite, mic off, i chose a surah then clicked button next"): does ◂ / ⏮
   *  go to the open group (hint / skip_to after its reciter)? Not when the user switched its microphone off and the
   *  page shown holds none of its next words (another surah picked, another page): the page's own words are shown
   *  there (reveal's outside path: the surah pick's floor), never a word of the old group counted as read. A card, a
   *  clip's pause (autoPaused) and a group listening keep the engine's reveal. */
  function revealToGroup(o) {
    o = o || {};
    return !(o.paused && !o.autoPaused && !o.card && !o.onGroupPage);
  }

  function revealOutside(o) {
    o = o || {};
    if ((o.mode !== 'blind' && o.mode !== 'hide') || o.running || o.searching || o.review || o.listening || o.car) return 'show';
    return o.starting || o.modelBusy || o.stopping ? 'wait' : 'silent_start';
  }

  /** v0.22 (#97 D10; user, 2026-11-01: "i chose a surah then clicked button next, it showed a word before that surah
   *  and at the beginning of the page, it should have showed something at the beginning of the surah. if i switched to
   *  left right page or … a specific page with the input box then yes give the first word of the page"): the index of
   *  the picked surah's first word on the page shown (the surah select's choice, kept on its page: surahPick = {page,
   *  surah}); ◂ outside a session never reveals a word before it (reveal's hidden()). 0 without a pick, for a pick on
   *  another page or a surah not on it. */
  /** v0.22 review 2 (#97 D10): does the surah picked with the select on the page shown win over the paused group whose
   *  next words are on it (groupWords: those words, {surah, ayah, idx})? Yes when the pick is on this page and none of
   *  them is in the picked surah: ◂ / ⏮ then take the page's path (revealFloor: the picked surah's first word) and the
   *  microphone searches (onGroupPage false); a pick of the surah the group goes on in leaves the group in front. */
  function surahPickWins(groupWords, pick, page) {
    if (!pick || pick.page !== page || !Array.isArray(groupWords) || !groupWords.length) return false;
    return !groupWords.some(w => w && +w.surah === +pick.surah);
  }

  function revealFloor(words, pick, page) {
    if (!Array.isArray(words) || !pick || pick.page !== page) return 0;
    const k = words.findIndex(w => w && +w.surah === +pick.surah);
    return k < 0 ? 0 : k;
  }

  /** #84 (v0.20, D10; user 2026-10-31: "if it is in mic on, then keep this color. if it is in mic off then use a green
   *  color pale"): do ◂ / ⏮ count a press as read (pale green) rather than as a hint, a mistake (tan)? Read with no
   *  session running on the page (no session yet, a start not answered yet: X2.3 shows, Blind's silent start reads) or
   *  when a press is a silent reveal (silentReveal: Blind paused by the user, a card's microphone off); a hint while the
   *  microphone listens, the page's own pause for a clip, the car's session, a paused Shown / Hidden session (the user's
   *  stated aim: what the press counts as). o = reveal()'s inputs: {running, session, paused, autoPaused, car, card,
   *  cardSilent, mode}. v0.22 (#101 D2): silentReveal no longer reads the mode: a paused Shown / Hidden session reads
   *  too (pale green). */
  function hintsRead(o) {
    o = o || {};
    return !(o.running && o.session) || silentReveal(o);
  }

  /** #73 (v0.21, D5; user 2026-11-01: "Hidden : do not log ok but log mistakes"): the toast of a + Correct the page
   *  does not save: in Hidden (practice) with no session on screen (not the running session's word, `live`, and no
   *  finished or loaded session the mark would name, `named`), a correct reading would count as recited; null
   *  otherwise (+ Mistake, another mode, a session's word: its own rule decides). v0.21 review: a Remove of a mistake
   *  (o.last, the word's newest outcome) turns it into a correct reading: refused the same way (a Remove of a correct
   *  reading drops it, an undo takes a mark back: saved). o = {mode, live, named, last}. */
  function hiddenCorrectRefused(event, o) {
    o = o || {};
    if (o.mode !== 'hide' || o.live || o.named) return null;
    if (event === 'correct') return 'Hidden is practice: + Correct is not saved (+ Mistake is). Switch to Shown or Blind to count it.';
    if (event === 'remove' && o.last === 'mistake') {
      return 'Hidden is practice: Remove mistake is not saved (it would count as read correctly). Switch to Shown or Blind to count it.';
    }
    return null;
  }

  /** v0.21 review (#73, D5): does the saved session on screen (finished and saved, or loaded with ◀: its folder) hold a
   *  reading of the word, so that a mark on it names that session (Profile.add_mark: only when it read the word)?
   *  st = the page's stateOf(w) (pending: a word it never covered or did not reach). */
  function sessionReadIt(session, st) {
    return !!(session && session.folder && st && st.status && st.status !== 'pending');
  }

  /** #73 (v0.19, D4): the B3.8 mode{mode} a text-mode change sends while a session the page owns is open (started, not
   *  being stopped, not a search, not the car's session it follows: the phone's mode never makes the car's practice);
   *  null otherwise. o = {running, session, stopping, car, searching, ago}. v0.21 review (D5, practice per word): ago =
   *  seconds since the press of a mode sent once it settled (the H key): the engine puts the switch there. */
  function modeMsg(m, o) {
    o = o || {};
    if (!o.running || !o.session || o.stopping || o.car || o.searching) return null;
    const ago = Math.round((+o.ago || 0) * 100) / 100;
    return ago > 0 ? {type: 'mode', mode: m, ago} : {type: 'mode', mode: m};
  }

  /** D3 (#3, user 2026-10-10): the bar's unsettled-speech gauge (U1.2c) and ⚠ from a state. Paused reads as finished
   *  (the state of ❚❚ carries paused, and the page knows it paused): an empty gauge, no ⚠; the next state after the
   *  resume sets them again. #70 (v0.19, D1): the page passes `paused || !running`, so the final decode's state that
   *  comes after ■ reads as finished too. */
  function barSignals(m, paused) {
    m = m || {};
    if (paused || m.paused) return {speech: 0, latency: 0, warn: false};
    return {speech: m.speech_s != null ? +m.speech_s : (+m.buffer_s || 0), latency: +m.latency_s || 0, warn: !!m.off_track};
  }

  /** X2.2 (user, 2026-10-04): what a text-mode change does to the reveals. Outside a session (not running, which
   *  includes paused, starting or searching), Shown means everything was seen: a change to Shown, or from Shown back to
   *  Hidden / Blind, clears the reveals ({clear}: the ◂ / ⏮ reveals and the words shown) and masks a finished session's
   *  words again ({remask}). Hidden <-> Blind keeps them; during a session nothing disappears (U1.2d). */
  function modeChangeEffect(from, to, ctx) {
    ctx = ctx || {};
    const none = {clear: false, remask: false};
    if (from === to || (from !== 'show' && to !== 'show')) return none;
    if (ctx.running || ctx.starting || ctx.searching) return none;
    return {clear: true, remask: !!ctx.hasSession};
  }

  /** U1.11: the colour class of a Progress level (ok / warn / bad); nothing for an unknown or missing level (an older
   *  engine without progress.manzil.revised_level). */
  function levelClass(level) { return ['ok', 'warn', 'bad'].includes(level) ? 'lvl-' + level : ''; }

  /** Issue #13 (user, 2026-10-13): the Progress line under Total learned, from progress.new_learned: "New ayat learned:
   *  <b>2</b> today · <b>9</b> this week · <b>59</b> in 2026". Once every ayah is learned (learned.n = total_ayat; the
   *  rounded percent already reads 100 from 6233 on) a count at 0 is left out, and the whole line (null) when all three
   *  are; until then a 0 is shown. null for an engine without new_learned. */
  function newLearnedLine(p, opts) {
    const nl = p && p.new_learned;
    if (!nl || typeof nl !== 'object') return null;
    const all = !!(p.learned && p.total_ayat && +p.learned.n >= +p.total_ayat);
    // U1.19 (issue #13, v0.12): the Stats page's Overall line leaves today out ({today: false}): Today has its own line
    const withToday = !(opts && opts.today === false);
    const parts = [[nl.today, 'today'], [nl.week, 'this week'], [nl.year, nl.year_number ? 'in ' + nl.year_number : 'this year']]
      .filter(([, label]) => withToday || label !== 'today')
      .map(([n, label]) => [Math.max(0, Math.round(+n || 0)), label])
      .filter(([n]) => !(all && n === 0))
      .map(([n, label]) => `<b>${n}</b> ${label}`);
    return parts.length ? 'New ayat learned: ' + parts.join(' · ') : null;
  }

  /** #96 (D2, user 2026-11-01: "the errors I am counting does not match with the current state"): the Stats page's
   *  Current state line under Perfect learning, from stats.to_fix (the ayat / words whose latest reading is a mistake,
   *  learned or not: the Progress table's Err summed). null for stats without it (before 0.21). */
  function toFixLine(s) {
    const f = s && s.to_fix;
    if (!f || typeof f !== 'object') return null;
    const n = Math.max(0, Math.round(+f.ayat || 0)), w = Math.max(0, Math.round(+f.words || 0));
    return `With a mistake now: <b>${n} ${n === 1 ? 'ayah' : 'ayat'}</b> (${w} ${w === 1 ? 'word' : 'words'})`;
  }

  /** U1.19 (issue #13): the Stats page's Today list (HTML items, from `stats`). "Ayat learned" follows the #13 rule of
   *  newLearnedLine: once every ayah is learned, a 0 is left out (user, 2026-10-13: "hidden if total learned is already
   *  100% and they are at 0"). */
  function statsTodayLines(s) {
    const t = (s && s.today) || {};
    const all = !!(s && s.learned && s.total_ayat && +s.learned.n >= +s.total_ayat);
    const learned = Math.max(0, Math.round(+t.learned || 0));
    return [
      ...(all && learned === 0 ? [] : [`Ayat learned: <b>${learned}</b>`]),
      `Mistakes corrected: <b>${t.corrected}</b> <span class="lbl">(a mistake before today, recited right today)</span>`,
      `Pages recited: <b>${t.pages}</b>`,
    ];
  }

  // ---------------------------------------------------------------- issue #13 (D6, user 2026-10-17): Progress / Stats
  /** U1.11 revised: the Progress page's three checks, each done today or not. Manzil: while its date is green (orange
   *  or red, and nothing recited yet: to do). Weakest page: unless its count is red (no weak page = no mistake: done).
   *  Next to learn: when it moved forward by at least one ayah today (progress.next_advanced_today = its mushaf
   *  position now minus at midnight; every ayah recited: done). #39 (v0.16): with the Review page's queue q
   *  (review_queue, its own call when Progress opens), a 4th check: review, done once no card is due today (no q:
   *  no such key, the line is not shown). */
  function progressChecks(p, q) {
    const out = !p || typeof p !== 'object' ? {manzil: false, weak: false, next: false} : {
      manzil: !!(p.manzil && p.manzil.revised_level === 'ok'),
      weak: !p.weak || p.weak.err_level !== 'bad',
      next: !p.next_to_learn || (+p.next_advanced_today || 0) >= 1,
    };
    if (q !== undefined) out.review = reviewCounters(q).due === 0;
    return out;
  }

  /** #91 (v0.21, D4; user, 2026-11-01: "ok we only lock the next to learn, if 3 weak pages or 10+ review"): the reason
   *  Next to learn is locked, from progress.learn_lock (or a Listen learn target's `lock`), '' when it is not. Python
   *  gives none once Next to learn moved forward today (the checked box wins). review: the engine has the review calls
   *  (reviewOn); without them (the web: no Review page) a lock from the Review backlog alone is dropped, a lock from
   *  the red pages stays (its reason names them). Advice only: the line's link and the button still work. */
  function learnLockReason(lock, review) {
    if (!lock || typeof lock !== 'object' || typeof lock.reason !== 'string' || !lock.reason) return '';
    if (!review && !((+lock.red_pages || 0) >= 3)) return '';
    return lock.reason;
  }

  /** #105 (v0.23, D5; user, 2026-11-02: "on a fresh install the progress is empty, you can populate it with an
   *  informative guideline"): nothing recited yet (no progress, or progress.pages empty): the guide instead of the
   *  table. */
  function progressFresh(p) {
    return !p || typeof p !== 'object' || !Array.isArray(p.pages) || p.pages.length === 0;
  }

  /** #105 (D5): the Progress check lines to draw, in order ('manzil' = the Oldest page, #114 D6), each only when it has
   *  something to say: nothing recited → Next to learn alone (the guide says the rest); afterwards the Oldest page
   *  when there is one, the Weakest page ("none" is then an achievement), Review where the review exists (its queue q
   *  answered), Next to learn. */
  function progressLines(p, q) {
    if (progressFresh(p)) return ['next'];
    return [...(p.manzil ? ['manzil'] : []), 'weak', ...(q && typeof q === 'object' ? ['review'] : []), 'next'];
  }

  /** #105 (D5; user: "something to read, not too long"): a fresh Progress' guide under Next to learn, HTML lines: the
   *  first a paragraph, the middle ones a list, the last a paragraph; 7 lines where the review exists, 6 without it. */
  function progressGuide(review) {
    return [
      `<b>Your progress appears here once you recite.</b> Each day it gives you up to ${review ? 'four' : 'three'} small tasks:`,
      '<b>Next to learn</b>: the first ayah you have not recited yet. Recite a few new ayat each day from there.',
      '<b>Weakest page</b>: the page with the most mistakes. Recite it again until fewer than 3 are left.',
      '<b>Oldest page</b> (the manzil): the page you recited longest ago. Recite it before it is 6 days old, so what you learned stays.',
      ...(review ? ['<b>Review</b>: the passages you got wrong, brought back on the days you need them.'] : []),
      'Under them, every page you recited: its mistakes, the days since you last recited it, how much of it is learned.',
      'Start in Recite: press the microphone and recite <span class="nowrap">Al-Fatiha</span>, or wherever you are.',
    ];
  }

  // ---------------------------------------------------------------- #105 (v0.23, D5) calm errors of a computation
  // user, 2026-11-02: "maybe a red info bulle here is too much of 'our app is out of control'"
  const COMPUTE_RETRY_MS = [800, 2000];   // the waits before the 2 retries of a transient error

  /** #105 (D5): an error worth asking again: fetch's TypeError (Chrome "Failed to fetch", Firefox "NetworkError …",
   *  Safari "Load failed": nothing answers), a 502-504 (a server restarting), an engine still starting. A Python error
   *  (500) is no such error. */
  function transientError(e) {
    if (!e) return false;
    if (e instanceof TypeError || e.name === 'TypeError') return true;
    if ([502, 503, 504].includes(+e.status)) return true;
    return /failed to fetch|networkerror|load failed|network request failed|cannot reach|still starting|not started yet/i
      .test(String(e.message || e));
  }

  /** #105 (D5): a computation the page asks by itself (Progress, Stats, the Review list, Listen's chips): call() again
   *  after COMPUTE_RETRY_MS (0.8 s, then 2 s) while the error is transient, then {value, error} (error null on
   *  success); never throws. opts.sleep(ms) and opts.waits for the tests. */
  async function computeQuietly(call, opts) {
    const o = opts || {}, waits = Array.isArray(o.waits) ? o.waits : COMPUTE_RETRY_MS;
    const sleep = typeof o.sleep === 'function' ? o.sleep : (ms) => new Promise(r => setTimeout(r, ms));
    for (let i = 0; ; i++) {
      try { return {value: await call(), error: null}; }
      catch (e) {
        if (i >= waits.length || !transientError(e)) return {value: null, error: e || new Error('failed')};
        await sleep(waits[i]);
      }
    }
  }

  /** #105 (D5): the grey note of a computation that failed after its retries (the page adds ↻ Try again; {again} is
   *  that icon, L.iconHtml): on the PC (engine kind http) a TypeError is the server not answering (#105's screenshot
   *  was a stopped server); else "<what> could not be computed just now.". */
  function computeErrorNote(e, what, kind) {
    if (kind === 'http' && e && (e instanceof TypeError || e.name === 'TypeError')) {
      return "Meddeb's server is not answering: start it again, then {again}.";
    }
    return `${what || 'This'} could not be computed just now.`;
  }

  // ---------------------------------------------------------------- #39 the Review page (v0.16; U1.10, U1.20)
  // user, 2026-10-25: "Build something, let's see; only the Android app, not the web for now."
  /** The engine offers the review calls (engine.features.review: Android and the PC; the web's engine: none). */
  function reviewOn(features) { return !!features && features.review === true; }

  /** review_queue's counters, cleaned (whole numbers >= 0): {red (today's errors, due again today), green (read right
   *  once before today, due today), due (counters.total_due), suspended}. */
  function reviewCounters(q) {
    const c = (q && q.counters) || {};
    const n = (v) => Math.max(0, Math.round(+v) || 0);
    return {red: n(c.red), green: n(c.green), due: n(c.total_due), suspended: n(c.suspended)};
  }

  const REVIEW_TAGS = {new: 'new', red: 'to fix', green: 'to confirm', stubborn: 'stubborn'};
  /** #46 (user, 2026-10-26: "also show the span of the card for example Al Bakarah 12, Al Bakarah 12-13"): a card's
   *  surah and target ayat, 'Al-Baqarah 12' / 'Al-Baqarah 12-13' (names = {surah id: English name}); the surah alone
   *  without a target. */
  function reviewSpanText(card, names) {
    const c = card || {};
    const name = (names && names[c.surah]) || `Surah ${c.surah}`;
    const t = Array.isArray(c.target) ? c.target.map(Number) : [];
    if (!(t[0] > 0)) return name;
    return t[1] > t[0] ? `${name} ${t[0]}-${t[1]}` : `${name} ${t[0]}`;
  }

  /** A row of the Review list (a review_queue card): {title (the span · the page), span, detail (its mistakes in the
   *  last 5 readings · the engine's why), tag (the card's state), tagText}. #46: the span is named (the hidden test of
   *  #39 is dropped). */
  function reviewCardView(card, names) {
    const c = card || {};
    const span = reviewSpanText(c, names);
    const n = Math.max(0, Math.round(+c.errors) || 0);
    const tag = REVIEW_TAGS[c.state] ? c.state : 'new';
    // #103 (v0.22, plan D6): a join card names the openings it asks to tell apart
    const sim = Array.isArray(c.similar) ? c.similar.length : 0;
    // #116 (v0.23): a gap card (hole: its ayat) never tried wrong says no "0 mistakes" (its why says never recited)
    const gap = Array.isArray(c.hole) && c.hole.length > 0 && n === 0;
    return {title: c.page ? `${span} · page ${c.page}` : span, span,
      detail: [gap ? '' : `${n} mistake${n === 1 ? '' : 's'}`, c.why ? String(c.why) : '',
        sim >= 2 ? `${sim} similar openings to tell apart` : ''].filter(Boolean).join(' · '),
      tag, tagText: REVIEW_TAGS[tag]};
  }

  /** #103 (v0.22, plan D6; user, 2026-11-02: "show 62 and ask for 63 then show 82 and ask for 83 and 84 then show 92 and
   *  ask for 93 all three show in any order and if I pass all good"): a join card's run, the indices of its challenges
   *  (card.similar) in today's order (card.join_order, else the mushaf's), then null (the card's own run, as any card)
   *  when the card holds words outside its own challenge's opening (a word past the deciding word: the user's "review
   *  cards are not only about mutashabihat"); [] for a card with fewer than 2 challenges (an ordinary card). */
  function reviewJoinChain(card) {
    const c = card || {}, sim = Array.isArray(c.similar) ? c.similar : [];
    if (sim.length < 2) return [];
    const o = Array.isArray(c.join_order) ? c.join_order.map(Number) : [];
    const ok = o.length === sim.length && sim.every((_m, i) => o.includes(i));
    const order = ok ? o : sim.map((_m, i) => i);
    const own = sim.find(m => m && m.own);
    const inOwn = (k) => {
      if (!own || !Array.isArray(own.target)) return false;
      const [s, a, i] = String(k).split(':').map(Number), [ts, a1, a2] = own.target.map(Number);
      const key = Array.isArray(own.key) ? own.key.map(Number) : [];
      return s === ts && a >= a1 && a <= a2 && (key[a - a1] == null || i <= key[a - a1]);
    };
    const rest = (Array.isArray(c.words) ? c.words : []).some(k => !inOwn(k));
    return rest ? order.concat([null]) : order;
  }

  /** #116 (v0.23, D18; user 2026-11-04: "the limit of cards a day should be increased, default to 15, and have an input
   *  about it in the settings"): Settings › Review › Cards a day, as recite/review.py daily_cards: a whole number 1-100
   *  (a fraction rounded, out of range clamped), 15 when missing or not a number. */
  const REVIEW_DAILY = 15;
  function reviewDaily(v) {
    if (v == null || typeof v === 'boolean' || (typeof v === 'string' && !v.trim())) return REVIEW_DAILY;
    const x = Math.round(+v);
    return Number.isFinite(x) ? Math.max(1, Math.min(100, x)) : REVIEW_DAILY;
  }

  /** #46 (user, 2026-10-26: "the review page did not change while I have quite some new errors done today"): the line
   *  under the counters from review_queue's today_mistakes {words, cards, one_more, not_learned, next_to_learn} and
   *  counters.waiting; '' when there is nothing to say. #116 (v0.23): the day's caps from review_queue's caps
   *  {cards, new} (15 / 5 by default). */
  function reviewTodayText(q) {
    const t = (q && q.today_mistakes) || {}, c = (q && q.counters) || {};
    const n = (v) => Math.max(0, Math.round(+v) || 0);
    const parts = [];
    if (n(t.words)) {
      parts.push(`Today: ${n(t.words)} word${n(t.words) === 1 ? '' : 's'} missed`);
      if (n(t.cards)) parts.push(`${n(t.cards)} in cards`);
      if (n(t.one_more)) parts.push(`${n(t.one_more)} need${n(t.one_more) === 1 ? 's' : ''} one more mistake to become a card`);
      if (n(t.not_learned)) parts.push(`${n(t.not_learned)} in ayat not learned yet`);
      if (n(t.next_to_learn)) parts.push(`${n(t.next_to_learn)} on the page you are learning`);
    }
    const caps = (q && q.caps) || {}, cards = n(caps.cards) || REVIEW_DAILY, fresh = n(caps.new) || Math.ceil(cards * 3 / 10);
    if (n(c.waiting)) parts.push(`${n(c.waiting)} more card${n(c.waiting) === 1 ? ' waits' : 's wait'} for the next days (${cards} a day, ${fresh} of them new)`);
    return parts.join(' · ');
  }

  /** #51 (user, 2026-10-27: "I clic next card. I end up in the same Quran text"): the card Next card opens, from
   *  today's round `cards` after the card `cur` just done: the first that shares no word and no target ayah with it (a
   *  failed card recomputed after its session has a new id at the same place); null: none left. #81 (v0.20, D8; user,
   *  2026-10-30: "not seeing card one before at least 45min !"): never a card waiting for its retry (wait_until). */
  function reviewNextCardOf(cards, cur) {
    const list = (Array.isArray(cards) ? cards : []).filter(c => c && !c.wait_until);
    if (!cur) return list[0] || null;
    const t = (c) => (Array.isArray(c.target) ? c.target.map(Number) : []);
    const ct = t(cur), cw = new Set(cur.words || []);
    const overlaps = (c) => c.id === cur.id || (c.words || []).some(w => cw.has(w))
      || (+c.surah === +cur.surah && t(c).length === 2 && ct.length === 2 && t(c)[0] <= ct[1] && ct[0] <= t(c)[1]);
    return list.find(c => c && !overlaps(c)) || null;
  }

  /** #81 (v0.20, D8): the status when Next card finds no card ready (reviewNextCardOf null) and opens the list: the
   *  soonest retry of today's round ("Next card at 10:35"), else that nothing else is due today. */
  function reviewWaitText(cards) {
    const at = (Array.isArray(cards) ? cards : []).map(c => c && c.wait_until).filter(Boolean).map(String).sort();
    return at.length ? `Next card at ${at[0]}` : 'No other card due today.';
  }

  /** #115 (v0.23, D4; user, 2026-11-04: "same for the review mode i want to reach it in an easier manner more smoother,
   *  suggest something … as a button in the bottom menu?"): the cards button left of the speaker, from review_queue's
   *  answer q: {show, count (the cards ready now: due today, not waiting for a retry), text (its badge: "3", "99+"),
   *  card (the first of them in the round's order: what a tap starts, as Start in the list), title}. Shown only where
   *  the engine has the review (features.review), a card is ready, the microphone is off and no card runs, never with
   *  the panel or Listen's row: hidden, never disabled (#105). o = {features, running, paused, searching, starting,
   *  card, panel, bar, pending (v0.23 review: a press waiting for the speech model, as speakerButton)}. */
  function reviewButtonView(q, o) {
    o = o || {};
    const ready = (q && Array.isArray(q.cards) ? q.cards : []).filter(c => c && !c.wait_until);
    const n = ready.length;
    // #115 (v0.24): also with Listen's panel or row (a tap hides them: onReviewBtnTap)
    const show = reviewOn(o.features) && n > 0 && !o.card
      && !o.searching && !o.starting && !o.pending && !(o.running && !o.paused);
    return {show, count: n, text: n > 99 ? '99+' : String(n), card: ready[0] || null,
      title: `Review: ${n} card${n === 1 ? '' : 's'} ready — tap: the first one; long press: the Review list`};
  }

  /** #49 (user, 2026-10-27: "I just wanted to stop the mic don't tell me my mistake"): ■ (the button, S, the voice
   *  «stop») during a card's live session: 'pause' (the microphone off, the card stays open, nothing graded), 'none'
   *  (already off: Next ends the card), else 'stop'. o = {live (the card's session starting or running), running,
   *  paused}. */
  function cardStopAction(o) {
    o = o || {};
    if (!o.live || !o.running) return 'stop';
    return o.paused ? 'none' : 'pause';
  }

  /** The cue drawn in place on the run-up's page (review_card's cue.lines, line numbers of `page`): the keys of the
   *  words on those lines that come before the run-up's first ayah `from` ({surah, ayah}); its first words, on the
   *  same line, are the user's to recite. */
  function reviewCueKeys(page, lines, from, floor) {
    const ws = page && Array.isArray(page.words) ? page.words : [];
    const want = new Set((lines || []).map(Number)), f = from || {};
    // (2026-11-06) floor {surah, ayah}: never a word before the recited run (plan's cue.floor)
    const low = (w) => !floor || +w.surah > +floor.surah || (+w.surah === +floor.surah && +w.ayah >= +floor.ayah);
    const before = (w) => (+w.surah < +f.surah || (+w.surah === +f.surah && +w.ayah < +f.ayah)) && low(w);
    const out = [];
    for (const ln of (page && page.lines) || []) {
      if (!want.has(+ln.n)) continue;
      for (const [start, n] of ln.runs || []) {
        for (let k = +start; k < +start + +n; k++) { const w = ws[k]; if (w && before(w)) out.push(`${w.surah}:${w.ayah}:${w.idx}`); }
      }
    }
    return out;
  }

  /** The session index of the last word of ayah surah:ayah from the session's index map ({"s:a": start}): the next
   *  ayah's start minus 1 (the next surah's once the session followed it, X2.1d), else the session's last word
   *  (nWords - 1); null when the ayah is not in the session. */
  function reviewTargetLast(indexMap, surah, ayah, nWords) {
    const m = indexMap || {}, s = m[`${surah}:${ayah}`];
    if (s == null) return null;
    let next = null;
    for (const v of Object.values(m)) if (+v > +s && (next == null || +v < next)) next = +v;
    if (next != null) return next - 1;
    return +nWords > +s ? +nWords - 1 : null;
  }

  /** The card strip's Next (user, #39: "a Next button green-outlined ("skip for now") becomes filled Next once the task
   *  is done"): filled once the target's last word (lastGi) has a final verdict (or the user's) or the cursor passed
   *  it; o = {lastGi, st (its state), cursor, paused (the microphone off)} -> {filled, action ('skip' | 'done': ■ and
   *  the result), label, title}. */
  function reviewNextState(o) {
    o = o || {};
    const st = o.st || {}, gi = o.lastGi;
    // v0.17 review (#49): a last word heard but not settled yet is done too: ■ during a card only pauses, and a pause
    // leaves the word just said provisional (no final step): said, heard right with the cursor on it, or, the
    // microphone off (o.paused), any provisional verdict (one still being confirmed with the microphone on: not yet)
    const s = String(st.status), on = +o.cursor >= +gi;
    const heard = !!st.said || (on && (s === 'provisional_ok' || (!!o.paused && s.startsWith('provisional'))));
    const done = gi != null && (FINAL.has(String(st.status)) || !!st.user || heard || +o.cursor > +gi);
    return done ? {filled: true, action: 'done', label: 'Next', title: 'The card is done: stop and see the result'}
      : {filled: false, action: 'skip', label: 'Next', title: "Skip this card for now: it comes back at the end of today's round"};
  }

  /** #106 (v0.23, D8; user, 2026-11-03: "after the finish of a review whether by mic recitation or by next button, any
   *  of them reaching the objective, there is no more finish button but it jumps automatically"): does the card's
   *  attempt stop now (■: the session saved, then its result)? o = {phase, filled (reviewNextState's: the target's last
   *  word read, aloud or in the mind: the microphone, ◂, a long press, a practice's ↻, a join step's), live (its
   *  session runs or is paused), stopping (■ already under way), fired (it already stopped this attempt)}. */
  function reviewAutoFinish(o) {
    o = o || {};
    return o.phase === 'running' && !!o.filled && !!o.live && !o.stopping && !o.fired;
  }

  /** #106 (v0.23, D8): when the card comes back, from review_result's answer r (B3.16: wait_min, due_days, next_due,
   *  why): 'in 40 min' (a retry today, after its wait), 'today' (ready again), 'tomorrow', 'in 5 days', 'suspended',
   *  'not counted' (a Hidden practice), 'no more reviews' (no card any more); an engine without due_days: 'on 9 Nov
   *  2026'. */
  function reviewAgainText(r) {
    r = r && typeof r === 'object' ? r : {};
    const why = String(r.why || '');
    if (why === 'Suspended') return 'suspended';
    if (why.startsWith('Practice (Hidden)')) return 'not counted';
    if (r.next_due == null) return 'no more reviews';
    if (+r.wait_min >= 1) return `in ${Math.ceil(+r.wait_min)} min`;
    const d = r.due_days == null || r.due_days === '' || !Number.isFinite(+r.due_days) ? null : Math.round(+r.due_days);
    if (r.next_due === 'today' || d === 0) return 'today';
    if (d === 1) return 'tomorrow';
    if (d != null && d > 1) return `in ${d} days`;
    const day = dayText(r.next_due);
    return day ? `on ${day}` : '';
  }

  /** #106 (v0.23, D8; user, 2026-11-03: "I directly get a nice 'tick 2:63, review again in 5 days' 'Next card' …
   *  you change the text 'X 2:63, review again in 40 min'"): review_result's answer r for the card's target {surah,
   *  from, to} (absent: from r's target ayat) -> {label: [line 1 '✓ 2:63-65' | '✗ 2:63, 65', line 2 the
   *  reviewAgainText], toast: '✓ 2:63, review again in 5 days' · '✗ 2:63, 65 · review again tomorrow' (several ✗:
   *  a middle dot, the comma is taken) · '✓ 2:63-65, no more reviews' · '✓ 2:63, practice (Hidden): not counted'}.
   *  A Hidden practice read without a ✗ is ✓ (it is not counted, #73: the engine's passed is false). */
  function reviewResultText(r, target) {
    r = r && typeof r === 'object' ? r : {};
    const ayat = (Array.isArray(r.ayat) ? r.ayat : []).filter(a => a && a.role !== 'runup');
    let t = target && target.surah != null ? target : null;
    if (!t) {
      const ns = ayat.map(a => +a.ayah);
      t = {surah: ayat.length ? ayat[0].surah : '', from: ns.length ? Math.min(...ns) : '', to: ns.length ? Math.max(...ns) : ''};
    }
    const again = reviewAgainText(r), bad = ayat.filter(a => !a.ok).map(a => +a.ayah);
    const ok = !!r.passed || (again === 'not counted' && ayat.length > 0 && !bad.length);
    const span = +t.from === +t.to ? `${t.surah}:${t.from}` : `${t.surah}:${t.from}-${t.to}`;
    const head = ok ? `✓ ${span}` : `✗ ${t.surah}:${(bad.length ? bad : [t.to]).join(', ')}`;
    const tail = again === 'not counted' ? 'practice (Hidden): not counted'
      : ['suspended', 'no more reviews', ''].includes(again) ? again : `review again ${again}`;
    return {label: [head, again], toast: tail ? head + (head.includes(',') ? ' · ' : ', ') + tail : head};
  }

  /** #106 (v0.23, D8): a mark after the result asked review_result again (old -> now answers): 'Changed: ✗ 2:63,
   *  review again in 40 min' when the ✓ / ✗ or when the card comes back changed; null when they did not (a wait
   *  counts as the same however many minutes are left: the clock moves between two answers). */
  function reviewFlipText(old, now, target) {
    if (!old || !now || typeof old !== 'object' || typeof now !== 'object') return null;
    const a = reviewResultText(old, target), b = reviewResultText(now, target);
    const kind = (r) => +r.wait_min >= 1 ? 'wait' : reviewAgainText(r);
    if (a.label[0] === b.label[0] && kind(old) === kind(now)) return null;
    return 'Changed: ' + b.toast;
  }

  /** #106 (v0.23, D8): is a mark on `word` ({surah, ayah}) one that changes the card's result? Only after the result
   *  (phase 'result', its answer there or still being checked), on a word of the card's graded ayat (`card` = {surah,
   *  from: the run-up's first ayah, to: the target's last}; a join step: its member's), and, when `folder` (the card's
   *  saved session) is given, with that session on screen (`session`: the folder the mark names). */
  function reviewRegradeNeeded(o) {
    o = o || {};
    const w = o.word || {}, c = o.card || {};
    if (o.phase !== 'result' || w.surah == null || c.surah == null) return false;
    if (o.folder != null && o.session !== o.folder) return false;
    return +w.surah === +c.surah && +w.ayah >= +c.from && +w.ayah <= +c.to;
  }

  /** #55 / #57 (user, 2026-10-28/29: "keep it in one location"; "the row of review button, from left to right, should
   *  contain: X … restart … 'Recite until 2:65' … skip (sur fond blanc) … finish (sur fond vert) … next card … the help
   *  button … next to the help button … a play segment button"): the card's row as 7 fixed slots, always the same and
   *  in the same order; a slot that does not apply is greyed (on false), never removed, so nothing moves. #82 (v0.20,
   *  D9; user, 2026-10-30/31: "from left to right: 3 dots, X, fill space, ?, play, circle arrow, skip/finish button. no
   *  need to show anymore the target eya during the card review"): more ⋯, exit ✕, label (the space between), help ?,
   *  play ▶, again ↻, main; no label while the card starts or runs (the result's as before). o = {phase ('starting' |
   *  'running' | 'leaving' | 'result' | 'short'), filled (the target's last word read, aloud or in the mind: reviewNextState), result (review_result's answer, null
   *  while it is computed), target {surah, from, to}, playing (the segment's ▶ holds the player), paused (#83: the
   *  player paused from outside: ▶, a press resumes), why (the 'short' reason),
   *  saving (page review 2026-10-29: ■ pressed, Finish's save under way: drawn as 'leaving', nothing invites a press)}
   *  -> {slots: [{k, text, on, cls?, title}]} (#106, v0.23: the result's label has a second line, `sub`). */
  function reviewRowView(o) {
    o = o || {};
    const t = o.target || {}, raw = String(o.phase || '');
    const live0 = raw === 'starting' || raw === 'running';
    const phase = live0 && o.saving ? 'leaving' : raw, r = phase === 'result' ? (o.result || null) : null;
    const checking = phase === 'result' && !r;
    let label = {text: '', title: ''};   // #82: the target is no longer named while the card runs
    // #103 (v0.22, D6): a join chain's step ("1 of 3") while its challenge runs
    const ch = o.chain && +o.chain.n > 1 ? o.chain : null;
    if (ch && live0) label = {text: `${+ch.step + 1} of ${+ch.n}`, title: 'Similar openings: one challenge after the other, in a new order each day'};
    let main = {text: 'Skip', cls: 'skip', on: phase === 'running',
      title: "Skip this card for now: the next card opens; this one comes back at the end of today's round"};
    // #106 (v0.23, D8; user, 2026-11-03: "there is no more finish button but it jumps automatically"): no Finish: once
    // the target is read the card ends by itself (L.reviewAutoFinish); meanwhile, while it is saved (Saving…) and
    // checked (Checking…), the main slot is the Next card to come, greyed (nothing changes width)
    const ending = {text: 'Next card', cls: 'nextcard', on: false, title: 'The card ends by itself: its result comes'};
    if (live0 && o.filled) main = ending;
    if (phase === 'leaving') label = {text: 'Saving…', title: ''};
    else if (checking) { label = {text: 'Checking…', title: ''}; main = ending; }
    else if (r) {
      // #106 (v0.23, D8): two lines, "✓ 2:63" / "in 5 days" (L.reviewResultText); the whole sentence in the tooltip
      const v = reviewResultView(r), x = reviewResultText(r, t);
      label = {text: x.label[0], sub: x.label[1],
        title: [x.toast, v.ayat.map(a => `${a.text} ${a.ok ? '✓' : '✗'}${a.runup ? ' (run-up)' : ''}`).join(', '), v.why, v.due]
          .filter(Boolean).join(' · ')};
      main = {text: 'Next card', cls: 'nextcard', on: true, title: "The next card of today's round"};
    } else if (phase === 'short') {
      label = {text: 'Nothing saved', title: String(o.why || 'Too short to be saved: nothing was reviewed.')};
      main = {text: 'Next card', cls: 'skip', on: true, title: "The next card of today's round"};
    }
    const busy = phase === 'starting' || phase === 'leaving';
    return {slots: [
      // #115 (v0.24; user, 2026-11-06: "the X of the review row will be more to the left"): ✕ first, as in Listen's row;
      // #128 (v0.24): no ▶, the bar's speaker plays the card's segment once its result is there
      {k: 'exit', text: '✕', on: !busy, title: 'Leave review mode: the page stays as it is (a recitation goes on)'},
      {k: 'more', text: '⋯', on: phase !== 'leaving', title: 'Bury until tomorrow, Previous card, Review list'},
      Object.assign({k: 'label', on: true}, label),
      {k: 'help', text: '?', on: !!r, title: 'How to learn this place: what went wrong, the similar passages, a method'},
      {k: 'again', text: '↻', on: phase === 'running' || !!r || phase === 'short',
        title: 'Again from the hint: recite this card once more (as practice)'},
      Object.assign({k: 'main'}, main)]};
  }

  /** #59 (v0.18): a session message the page adopts as the car's recitation it follows: a `started` of Android Auto's
   *  Recite (client 'car-N'), never a Find where I am search (the car's search becomes its session, which comes next). */
  function adoptsCarSession(m) {
    return !!m && m.type === 'started' && !m.search && /^car-\d+$/.test(String(m.client || ''));
  }

  /** #57 ?: review_help's answer h ({words: [{text, twins…}], method: [lines], sources: [{title, url}]}, B3.16) -> the
   *  panel's blocks [{title, items: [{text, href?}]}]: what went wrong (one line per ✗ word; a pass: none), how to learn
   *  it, why this works (the sources as links). */
  function reviewHelpBlocks(h) {
    h = h && typeof h === 'object' ? h : {};
    const words = (Array.isArray(h.words) ? h.words : []).filter(w => w && w.text).map(w => ({text: String(w.text)}));
    const method = (Array.isArray(h.method) ? h.method : []).filter(Boolean).map(t => ({text: String(t)}));
    const sources = (Array.isArray(h.sources) ? h.sources : []).filter(x => x && x.url)
      .map(x => ({text: String(x.title || x.url), href: String(x.url)}));
    // #103 (v0.22, D6): a join card's panel (review_help{joins}): the group, where the openings split (the deciding word
    // marked: segments [{text, key}]), what was said in each challenge
    const group = h.group ? [{text: String(h.group)}] : [];
    const split = (Array.isArray(h.split) ? h.split : []).filter(r => r && r.text).map(r => ({text: String(r.text),
      depth: Math.max(0, Math.round(+r.depth) || 0),
      segments: (Array.isArray(r.segments) ? r.segments : []).map(x => ({text: String(x.text || ''), key: !!x.key})),
      ayat: (Array.isArray(r.ayat) ? r.ayat : []).map(String)}));
    const members = (Array.isArray(h.members) ? h.members : []).filter(x => x && x.text).map(x => ({text: String(x.text)}));
    return [words.length ? {title: 'What went wrong', items: words} : null,
      group.length ? {title: 'Similar openings', items: group} : null,
      split.length ? {title: 'Where they split', items: split} : null,
      members.length ? {title: 'Your answers', items: members} : null,
      method.length ? {title: 'How to learn it', items: method} : null,
      sources.length ? {title: 'Why this works', items: sources} : null].filter(Boolean);
  }

  /** #57 ▶: the ayat the card's segment plays: from the grey cue's first ayah (cueKeys 's:a:i' in the card's surah;
   *  else the run-up's first) to the last target ayah with a ✗ (passed: the target's last). */
  function reviewSegment(data, result, cueKeys) {
    const d = data || {}, s = +d.surah, t = Array.isArray(d.target) ? d.target.map(Number) : [];
    const cue = (cueKeys || []).map(k => String(k).split(':').map(Number)).filter(([cs]) => cs === s);
    const from = cue.length ? Math.min(...cue.map(([, a]) => a)) : +d.runup_from || t[0];
    const bad = ((result && Array.isArray(result.ayat)) ? result.ayat : [])
      .filter(a => a.role !== 'runup' && !a.ok && +a.surah === s).map(a => +a.ayah);
    return {surah: s, from, to: bad.length ? Math.max(...bad) : t[t.length - 1]};
  }

  /** review_result r -> what the strip shows: {passed, head, ayat: [{text 's:a', ok, runup}], due ('Next review: today' |
   *  'Next review: 29 Oct 2026'), why (the engine's sentence), help (offer Help me learn: a fail the engine flags)}. */
  function reviewResultView(r) {
    if (!r || typeof r !== 'object') return {passed: false, head: 'No result', ayat: [], due: '', why: '', help: false};
    const ayat = (Array.isArray(r.ayat) ? r.ayat : []).map(a => ({text: `${a.surah}:${a.ayah}`, ok: !!a.ok, runup: a.role === 'runup'}));
    const day = r.next_due === 'today' ? 'today' : dayText(r.next_due);
    return {passed: !!r.passed, head: r.passed ? 'Passed' : 'Not yet', ayat, due: day ? `Next review: ${day}` : '',
      why: r.why ? String(r.why) : '', help: !r.passed && !!r.help};
  }

  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
    'November', 'December'];
  /** 'yyyy-mm-dd' (+ n days) -> '25 Sep 2026' (UTC arithmetic: no time zone or DST shift); '' when unreadable. */
  function dayText(iso, plus) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + (plus || 0)));
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
  }

  /** U1.19: the averaging window of the Stats page (stats.avg.window_days: 28, or 7..27 days early on). */
  function averageWindowText(days) {
    const n = Math.round(+days || 28);
    return n === 28 ? 'last 4 weeks' : `last ${n} days`;
  }

  /** U1.19: a slope per week (stats.slope.*): '+12.5 a week', '−1.0 a week' (a real minus sign) or 'flat'. */
  function slopeText(x) {
    const v = Math.round((+x || 0) * 10) / 10;
    if (v === 0) return 'flat';
    return (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1) + ' a week';
  }

  /** U1.19, issue #30 (user, on 0.12: "a combo box to choose from which speed to consider (since the beginning, since
   *  last month, since last week) … default since last month"): the "Pace over" choices, stats.pace.windows' keys in
   *  the select's order, with their names ('month' = 28 days, the page's other averages; "Last 7 days", not "last
   *  week": on this page "this week" runs from Monday). */
  const PACE_WINDOWS = [['all', 'Since the beginning'], ['month', 'Last 4 weeks'], ['week', 'Last 7 days']];

  /** Issue #30: the saved choice (settings.stats_pace) -> one of PACE_WINDOWS' keys; absent or unknown: 'month'. */
  function normalizePaceWindow(v) {
    return PACE_WINDOWS.some(([k]) => k === v) ? v : 'month';
  }

  /** Issue #30: the days a pace counts: 'since 18 Aug 2026' (since the beginning: stats.series.start), else the
   *  window's days as averageWindowText says them ('last 4 weeks', 'last 7 days', 'last N days' early on). */
  function paceWindowText(key, days, start) {
    return key === 'all' && dayText(start) ? `since ${dayText(start)}` : averageWindowText(days);
  }

  /** U1.19: the finish date line from a window of stats.pace.windows ({days, ayat, ayat_per_week, finish}), the ayat
   *  left (stats.pace.remaining) and the window's label (paceWindowText; default: its days). Issue #30: a window with
   *  ayat but no date is past year 9999 (since the beginning, little learned), not "no ayah learned". */
  function finishText(win, remaining, label) {
    if (remaining != null && +remaining === 0) return "The whole Qur'an is learned.";
    if (!win || typeof win !== 'object') return '';
    const lbl = label || averageWindowText(win.days);
    if (!(+win.ayat > 0)) return `No new ayah learned ${/^since /.test(lbl) ? lbl : 'in the ' + lbl}: no finish date yet.`;
    const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(win.finish || '');
    if (!m) return 'Finish date: too far away at this pace.';
    return `Finish date: around ${MONTHS[+m[2] - 1]} ${m[1]}`;
  }

  /** U1.19, issue #30: the Stats page's "Pace and finish date" list (HTML items) over the chosen window (key, see
   *  normalizePaceWindow): the pace and its days, the ayat left, the finish date; only the last line once nothing is
   *  left; nothing without stats. */
  function paceLines(s, key) {
    const pace = s && s.pace;
    if (!pace || typeof pace !== 'object') return [];
    const k = normalizePaceWindow(key);
    const w = (pace.windows && pace.windows[k]) || {};
    const label = paceWindowText(k, w.days, s.series && s.series.start);
    const finish = finishText(w, pace.remaining, label);
    if (+pace.remaining === 0) return [finish];
    return [
      `Pace: <b>${+w.ayat_per_week || 0}</b> new ayat a week <span class="lbl">(${label})</span>`,
      `Left to learn: <b>${pace.remaining} ayat</b>`,
      finish,
    ];
  }

  /** #80 (D7, user 2026-10-30: "New ayat a week: 54.2 (average of the last 4 weeks) Pages recited a day: 4.8 (average of
   *  the last 4 weeks)" … "this text change also with the change of the combo box"): Over time's two average lines
   *  (HTML) for the Pace over choice (key): stats.pace.windows[key].ayat_per_week and .pages_per_day, named by their
   *  days ('average of the last 7 days', 'average since 25 Sep 2026'); a window without pages_per_day (an older engine):
   *  the 4 weeks' stats.avg; nothing without stats. */
  function averageLines(s, key) {
    if (!s || !s.avg || typeof s.avg !== 'object') return [];
    const k = normalizePaceWindow(key);
    const w = ((s.pace || {}).windows || {})[k];
    const own = !!(w && w.pages_per_day != null);
    const label = own ? paceWindowText(k, w.days, s.series && s.series.start) : averageWindowText(s.avg.window_days);
    const avg = /^since /.test(label) ? `average ${label}` : `average of the ${label}`;
    return [
      `New ayat a week: <b>${own ? +w.ayat_per_week || 0 : s.avg.ayat_per_week}</b> <span class="lbl">(${avg})</span>`,
      `Pages recited a day: <b>${own ? w.pages_per_day : s.avg.pages_per_day}</b> <span class="lbl">(${avg})</span>`,
    ];
  }

  /** #69 (user, 2026-10-29: "in the stats show precision recall of the AI mistakes detection (subject to the 3 time
   *  slots of the combo box (from begining , last 4 weeks , last 7 days)"): the block under "Pace and finish date" for
   *  the Pace over choice (key, normalizePaceWindow), from stats.detection[key] = {tp, fp, tn, fn, precision, recall,
   *  readings} (recite/stats.py: precision = tp / (tp + fp), recall = tp / (tp + fn), null when that is 0/0) -> {title:
   *  'Mistake detection (<the window, as the pace says it>)', lines (HTML)}: each figure in % with its counts; #69
   *  review: a null figure says why ("Meddeb found no mistake (N words)": none flagged among the N words it judged;
   *  "no mistake to find": none made), and no word judged at all (readings 0: no recitation aloud in these days, or
   *  only hints and words read in the mind) is the one line "No word read aloud in these days"; null without
   *  detection (an older engine): no block. */
  function detectionLines(stats, key) {
    const s = stats || {}, k = normalizePaceWindow(key), d = s.detection && s.detection[k];
    if (!d || typeof d !== 'object') return null;
    const w = ((s.pace || {}).windows || {})[k] || {};
    const title = `Mistake detection (${paceWindowText(k, w.days, s.series && s.series.start)})`;
    const n = +d.readings || 0;
    if (!n) return {title, lines: ['No word read aloud in these days']};
    const pct = (v) => `<b>${Math.round(+v * 100)} %</b>`, tp = +d.tp || 0;
    const found = tp + (+d.fp || 0), made = tp + (+d.fn || 0);
    const precision = d.precision == null ? `Precision: Meddeb found no mistake (${n} word${n === 1 ? '' : 's'})`
      : `Precision ${pct(d.precision)} (` + (found === 1 ? `the 1 mistake Meddeb found was ${tp ? 'real' : 'not real'})`
        : `${tp} of the ${found} mistakes Meddeb found ${tp === 1 ? 'was' : 'were'} real)`);
    const recall = d.recall == null ? 'Recall: no mistake to find'
      : `Recall ${pct(d.recall)} (` + (made === 1 ? `Meddeb ${tp ? 'found' : 'missed'} your 1 mistake)`
        : `Meddeb found ${tp} of your ${made} mistakes)`);
    return {title, lines: [precision, recall]};
  }

  /** U1.19: the chart's lines in the legend's order, and its geometry (SVG user units; the page scales it). */
  const STATS_LINES = [['learned', 'Total learned'], ['perfect', 'Perfect learning'], ['next', 'Next to learn']];
  const STATS_CHART = {w: 320, h: 160, l: 34, r: 10, t: 8, b: 20};

  /** A round top for the y axis (1, 1.5, 2, 2.5, 3, 4, 5, 6, 8 x 10^k, at least 5), never above the whole Qur'an
   *  (cap) when the values are not. */
  function niceMax(v, cap) {
    if (!(v > 0)) return 5;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    let m = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(s => s * p).find(s => s >= v - 1e-9);
    if (cap && v <= cap) m = Math.min(m, cap);
    return Math.max(m, 5);
  }

  /** 'yyyy-mm-dd' + n days ('' for no date). */
  function isoPlusDays(iso, n) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + (n || 0))).toISOString().slice(0, 10);
  }

  /** #60 (user, 2026-10-28: "when changing the value in the combo box, the x axis of the plot changes to the last 4
   *  weeks, 1 week, begining"): stats.series cut to the last windowDays days, from the value at the end of the day
   *  before them (a weekly series: its last point at or before that day), its days from 0 and its start moved; a
   *  window that reaches the first day (or none) leaves the series as it is. */
  function statsSeriesSince(series, windowDays) {
    const days = series && Array.isArray(series.days) ? series.days : [];
    const w = Math.floor(+windowDays || 0);
    if (!series || !series.start || days.length < 2 || !(w > 0)) return series;
    const from = days[days.length - 1] - w;
    if (from <= 0) return series;
    let i0 = 0;
    days.forEach((d, i) => { if (d <= from) i0 = i; });
    const shift = days[i0], out = Object.assign({}, series, {start: isoPlusDays(series.start, shift),
      days: days.slice(i0).map(d => d - shift)});
    for (const [k] of STATS_LINES) if (Array.isArray(series[k])) out[k] = series[k].slice(i0);
    return out;
  }

  /** #60: the chart's series for Stats' "Pace over" choice (pace.windows[key].days), the whole series when the window
   *  is unknown. #80 (D7): the select is always shown, so the chart follows it also once the whole Qur'an is learned. */
  function statsWindowSeries(stats, key) {
    const s = stats || {}, pace = s.pace || {};
    const win = (pace.windows || {})[normalizePaceWindow(key)];
    return statsSeriesSince(s.series, win && win.days);
  }

  /** #60: the legend's slopes over the chosen window (stats.py: pace.windows[key].slope), else the 4 weeks' (slope). */
  function statsWindowSlope(stats, key) {
    const s = stats || {}, win = ((s.pace || {}).windows || {})[normalizePaceWindow(key)];
    return win && win.slope ? win.slope : s.slope;
  }

  /** #60 ("the y axis aligns to start at the bottom at minimum of this period"): the y axis of the shown values,
   *  [lo, hi]: lo = their minimum rounded down to a power of ten of their spread (0 stays 0; a flat line: 2 under
   *  it), hi = lo + a round height (niceMax) that fits them, never above the whole Qur'an (cap). */
  function statsYRange(values, cap) {
    const vs = values.map(v => +v || 0), max = Math.max(0, ...vs), min = vs.length ? Math.min(...vs) : 0;
    let lo = 0;
    if (min > 0) {
      const spread = max - min;
      if (spread <= 0) lo = Math.max(0, min - 2);
      else { const step = Math.pow(10, Math.floor(Math.log10(spread))); lo = Math.floor(min / step) * step; }
    }
    return [lo, lo + niceMax(max - lo, cap ? cap - lo : 0)];
  }

  /** U1.19: the inline SVG chart of stats.series ({start, days: day offsets, learned, perfect, next}): one 2 px
   *  polyline per shown line (opts.show {learned, perfect, next}, default all; the y axis from the shown lines'
   *  rounded minimum (#60; 0 when one of them is 0) to a round top that fits them, statsYRange), a dot at today's
   *  value, grid lines at the bottom, the middle and the top, the first and last dates under it, and a hidden guide
   *  line for the page's tap / hover readout. null with fewer than 2 points. */
  function statsChartSvg(series, opts) {
    opts = opts || {};
    const days = series && Array.isArray(series.days) ? series.days : [];
    if (!series || !series.start || days.length < 2) return null;
    const G = STATS_CHART, W = G.w, H = G.h, last = days[days.length - 1] || 1;
    const show = Object.assign({learned: true, perfect: true, next: true}, opts.show || {});
    const lines = STATS_LINES.filter(([k]) => show[k] && Array.isArray(series[k]) && series[k].length === days.length);
    const [lo, top] = statsYRange(lines.flatMap(([k]) => series[k]), opts.total || 6236);
    const r1 = (v) => Math.round(v * 10) / 10;
    const x = (d) => r1(G.l + (W - G.l - G.r) * d / last);
    const y = (v) => r1(G.t + (H - G.t - G.b) * (1 - ((+v || 0) - lo) / (top - lo)));
    const ticks = [lo, (lo + top) / 2, top].filter(v => Number.isInteger(v));
    const out = [`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${
      lines.map(([k, name]) => `${name} ${series[k][series[k].length - 1]}`).join(', ') || 'No line shown'}">`];
    for (const v of ticks) {
      out.push(`<line class="grid${v === lo ? ' base' : ''}" x1="${G.l}" x2="${W - G.r}" y1="${y(v)}" y2="${y(v)}"/>`);
      out.push(`<text class="tick" x="${G.l - 4}" y="${y(v) + 3}" text-anchor="end">${v}</text>`);
    }
    out.push(`<text class="tick" x="${G.l}" y="${H - 5}" text-anchor="start">${dayText(series.start)}</text>`);
    out.push(`<text class="tick" x="${W - G.r}" y="${H - 5}" text-anchor="end">${dayText(series.start, last)}</text>`);
    out.push(`<line class="guide" x1="${G.l}" x2="${G.l}" y1="${G.t}" y2="${H - G.b}" visibility="hidden"/>`);
    for (const [k, name] of lines) {
      const pts = days.map((d, i) => `${x(d)},${y(series[k][i])}`).join(' ');
      out.push(`<polyline class="ln ln-${k}" data-line="${k}" points="${pts}"><title>${name}</title></polyline>`);
      out.push(`<circle class="dot dot-${k}" cx="${x(last)}" cy="${y(series[k][days.length - 1])}" r="3.5"/>`);
    }
    out.push('</svg>');
    return out.join('');
  }

  /** U1.19: the series' point nearest to a fraction (0 = the first day, 1 = today) of the chart's width. */
  function statsPointAt(series, frac) {
    const days = series && Array.isArray(series.days) ? series.days : [];
    if (!days.length) return -1;
    const want = Math.max(0, Math.min(1, +frac || 0)) * days[days.length - 1];
    let best = 0;
    days.forEach((d, i) => { if (Math.abs(d - want) < Math.abs(days[best] - want)) best = i; });
    return best;
  }

  /** U1.19: the readout of point i ('12 Jan 2026 · Total learned 3 · Perfect learning 3 · Next to learn 3'). */
  function statsPointText(series, i, show) {
    if (!series || !Array.isArray(series.days) || !(i >= 0 && i < series.days.length)) return '';
    const shown = Object.assign({learned: true, perfect: true, next: true}, show || {});
    return [dayText(series.start, series.days[i]),
      ...STATS_LINES.filter(([k]) => shown[k] && Array.isArray(series[k])).map(([k, name]) => `${name} ${series[k][i]}`)]
      .join(' · ');
  }

  // ---------------------------------------------------------------- U1.13 one bar for Recite and Listen (user, 2026-10-04)
  const LISTEN_ON = new Set(['playing', 'loading', 'paused']);

  /** Which buttons the bottom bar shows: 'listen' (Listen's row: its chip, ❚❚ / ▶ and ■; #115, v0.23, D3: the microphone
   *  stays a microphone beside it) wherever a Listen playback is on; 'recite' otherwise (the microphone, or a session's:
   *  a recitation keeps priority). ctx = {status, source (listen_state.source: the car's Recite is 'recite', not
   *  a Listen playback), running, starting, searching, mode (the text mode), seen (the page saw this playback
   *  play since it last came to the front)}.
   *  Issue #19 (user, 2026-10-16/17, D4): outside the Listen view, Hidden and Blind are always Recite's ("if someone
   *  select blind then automatically it is recite mode"), and a paused playback the page never saw play (the car, the
   *  notification, Meddeb started or brought back) leaves the bar to Recite.
   *  v0.22 (#98 D11; user, 2026-11-01: "… closed the review with the X then listen … I still see two buttons: stop in
   *  red and mic … fix the buttons"): the Listen view's bar is always Listen's, a recitation running or not (its ▶
   *  saves the recitation first: onPlayClick); elsewhere a recitation keeps priority. #115 (v0.23, D3): no Listen view
   *  any more (its panel opens in Recite, over a recitation's bar never): a recitation keeps priority everywhere. */
  function barMode(ctx) {
    ctx = ctx || {};
    if (ctx.running || ctx.starting || ctx.searching) return 'recite';
    if (!LISTEN_ON.has(ctx.status) || ctx.source === 'recite') return 'recite';
    if (ctx.mode === 'hide' || ctx.mode === 'blind') return 'recite';
    if (ctx.status === 'paused' && ctx.seen !== true) return 'recite';
    return 'listen';
  }

  /** Issue #19 (D4): picking Hidden or Blind stops a Listen playback, playing or paused (the car's Recite is none). */
  function modeStopsListen(mode, status, source) {
    return mode !== 'show' && LISTEN_ON.has(status) && source !== 'recite';
  }

  /** #115 (v0.23, D3) + #101 (D2: ▶ ❚❚ ■ only beside a speaker): Listen's row for a player status, its own buttons
   *  beside the now-playing chip, never the microphone's: {pause (the ICON key of #lPause: ❚❚ while it plays, ▶ while
   *  paused), title, stop (■ shows)}. */
  function listenRow(status) {
    if (status === 'playing' || status === 'loading') return {pause: 'pause', title: 'Pause the reciter', stop: true};
    if (status === 'paused') return {pause: 'play', title: 'Resume the reciter', stop: true};
    return {pause: 'play', title: 'Play', stop: false};
  }

  /** U1.13 (user, 2026-10-04): the mushaf follows the ayah being played, only when the clip changes (a page turned by
   *  hand stays until the next ayah; a new pass alone does not move it). prev = the clip followed last ({key, index} or
   *  null), s = the player state. Returns null (nothing to do: not playing, the car's Recite, the same clip, an empty
   *  Android state) or {clip: {key, index} (the new prev), page (0: unknown, e.g. Android car Surahs plans: ask
   *  `locate`), locate: {surah, ayah >= 1} (the basmala's page is its surah's ayah 1), ayah: {surah, ayah} to highlight,
   *  null for the basmala (ayah 0)}. */
  function listenFollow(prev, s) {
    if (!s || s.source === 'recite' || !(s.status === 'playing' || s.status === 'loading')) return null;
    const surah = +s.surah || 0, ayah = +s.ayah || 0;
    if (!s.key && !surah) return null;
    const clip = {key: s.key || '', index: s.index == null ? null : +s.index};
    if (prev && prev.key === clip.key && prev.index === clip.index) return null;
    return {clip, page: +s.page || 0, locate: surah ? {surah, ayah: Math.max(1, ayah)} : null,
      ayah: surah && ayah ? {surah, ayah} : null};
  }

  // ---------------------------------------------------------------- U1.12 About: the versions (user, 2026-10-04)
  /** engine.call('versions') = {app, platform, items: [[name, version]...], profile} (B3.8) -> the title's version
   *  ("0.6.0" reads 0.6, like Android's versionName) and the profile folder (Settings). Issue #25 (v0.13, user: "delete
   *  the details Python … Android 16 (API 36) not needed anymore"): `platform` and `items` are no longer shown.
   *  v null (an older engine without `versions`): both empty. */
  function versionsText(v) {
    v = v && typeof v === 'object' ? v : {};
    return {app: String(v.app || '').replace(/^(\d+\.\d+)\.0$/, '$1'), profile: v.profile ? String(v.profile) : ''};
  }

  // ---------------------------------------------------------------- U1.1 / U1.1b display modes (user, 2026-10-04)
  const FITS = ['page', 'width', 'free'];
  const FIT_INFO = {page: {icon: 'fitpage', name: 'Fit page'}, width: {icon: 'fitwidth', name: 'Fit width'},
    free: {icon: 'fitfree', name: 'Own size'}};
  const FONT_MAX = 72;       // Own size: at most 72 px (user, 2026-10-04)
  const FIT_CAP = 64;        // Fit page / Fit width never grow past 64 px (a wide PC window)
  // #137 (v0.26; user, 2026-11-06: "page 299 and page 300, the font size is different while I was expecting all Quran
  // text size to be the same across the whole book"): the widest Madani line of the whole mushaf, in em of the bundled
  // Amiri Quran with the minimal word gaps (page 579: 993.8 px at 40 px, measured on all 604 pages; + 1 %)
  const BOOK_LINE_EM = 25.1;
  /** #137 (v0.26): the line width every page is fitted to (px at `ref`): the whole book's widest line, so every page
   *  has the same size; a page measured wider still (another renderer) keeps its own, never cut. */
  function bookMaxW(maxW, ref) { return Math.max(+maxW || 0, BOOK_LINE_EM * (+ref || 40)); }
  const LINE_EM = 1.95;      // one Madani line needs 1.95 em (the marks above / below)

  /** settings.fit, cleaned: 'page' (the 15 lines in the box, the default), 'width' or 'free'. */
  function normalizeFit(f) { return FITS.includes(f) ? f : 'page'; }

  /** The display button (V): Fit page -> Fit width -> Own size -> Fit page. */
  function nextFit(f) { return FITS[(FITS.indexOf(normalizeFit(f)) + 1) % FITS.length]; }

  /** The display button's icon (the ICON table of index.html) and the mode's name (tooltip, toast). */
  function fitInfo(f) { return FIT_INFO[normalizeFit(f)]; }

  /** The mushaf font of a display mode. o = {fit, availW, availH (the box without padding nor scrollbar), maxW (the
   *  widest Madani line measured at `ref` px, the minimal gaps included), nLines (15), ref, fontPx (settings.font_px),
   *  scrollbar (px a scrollbar takes: 0 on phones)}. Fit page: the widest line fits the width and the lines fit the
   *  height (U1.1b, 9-64 px); Fit width: the width only (minus the scrollbar once the lines overflow the height), never
   *  below Fit page; Own
   *  size: the saved size (nothing saved yet: 1.5x Fit page), never below the Fit page size of this page on this screen
   *  and at most 72 px (user, 2026-10-04). Returns {font, min (the Fit page size)}. */
  function fitFont(o) {
    const ref = o.ref || 40, maxW = Math.max(1, o.maxW), lines = (o.nLines || 15) * LINE_EM;
    const fontW = ref * o.availW / maxW;
    const page = Math.max(9, Math.min(fontW, o.availH / lines, FIT_CAP));
    const fit = normalizeFit(o.fit);
    if (fit === 'width') {
      let w = Math.min(fontW, FIT_CAP);
      if (o.scrollbar > 0 && w * lines > o.availH) w = Math.min(ref * (o.availW - o.scrollbar) / maxW, FIT_CAP);
      return {font: Math.max(page, w), min: page};   // at the Fit page size nothing scrolls: never smaller than it
    }
    if (fit === 'free') {
      const own = +o.fontPx > 0 ? +o.fontPx : defaultOwnSize(page);
      return {font: clamp(own, page, FONT_MAX), min: page};
    }
    return {font: page, min: page};
  }

  /** The default Own size (settings.font_px_default, D10 2026-10-10): the first Own size ever computed, 1.5x the Fit
   *  page size `min`, within [min, 72]. */
  function defaultOwnSize(min) { return clamp(Math.round(min * 1.5), min, FONT_MAX); }

  const TEXT_SLACK = 0.08;   // #43: the text block may be 8 % wider than its widest line (a little air between words)
  // #43 review: and at least 24 em wide (the 95th percentile of a page's widest line: 23.5 em), so the block keeps one
  // width on nearly every page turn instead of following each page's widest line; a wider page widens it
  const TEXT_STEADY_EM = 24;
  /** #43 (user, 2026-10-25: "on a large screen like web or tablet, there might be too much space between words so I
   *  think it makes sense to center the text rather than having too much space"): the width cap of the mushaf's text
   *  block, which the page centres. o = {fit, maxW (the widest Madani line at `ref` px, the minimal gaps included, as
   *  for fitFont), ref, font (the size in use), availW (the box)}. Fit page / Fit width: the widest line's natural
   *  width at that font plus 8 %, when that is narrower than the box; 0 (no cap: the box's width) otherwise: a phone in
   *  portrait, whose font fills the width with that line, and always in Own size (its words flow and wrap: a justified
   *  line spreads by less than one word, a narrower block would only shorten its lines) or without a measure. */
  function textWidthCap(o) {
    o = o || {};
    if (normalizeFit(o.fit) === 'free') return 0;
    const maxW = +o.maxW, ref = +o.ref || 40, font = +o.font, availW = +o.availW;
    if (!(maxW > 1) || !(font > 0) || !(availW > 0)) return 0;
    const cap = Math.max(TEXT_STEADY_EM * font, maxW * font / ref) * (1 + TEXT_SLACK);
    return cap < availW ? cap : 0;
  }

  /** D10 (user, 2026-10-10: "half a gesture = +1, a whole one at most +4"): the whole pixels a two-finger pinch adds,
   *  from the finger distance ratio r = d1 / d0: sign(ln r) * min(4, round(4 * (|ln r| / ln 3)^2.6)); a whole gesture
   *  (3x apart) = 4 px, half of it = 1 px whether half is 1.73x (log scale) or 2x (half the finger travel; review
   *  2026-10-11: the square gave 2 px there), 2.5x = 2 px, under 1.6x nothing (v0.7 scaled the size by r: 1.5x apart was
   *  +10 px). */
  function pinchStep(ratio) {
    const r = +ratio;
    if (!(r > 0) || !Number.isFinite(r)) return 0;
    const x = Math.abs(Math.log(r)) / Math.log(3), n = Math.min(4, Math.round(4 * Math.pow(x, 2.6)));
    return n === 0 ? 0 : (r > 1 ? n : -n);
  }

  /** A two-finger pinch in Own size: the size at its start f0 (whole pixels) plus pinchStep(d1 / d0), never below `min`
   *  (the Fit page size) nor above `max`; live while pinching (the toast says "Text size 34 px"). */
  function pinchFont(f0, d0, d1, min, max) {
    const lo = Math.ceil(min - 1e-9), hi = Math.floor(max || FONT_MAX);
    return clamp(Math.round(f0) + (d0 > 0 && d1 > 0 ? pinchStep(d1 / d0) : 0), lo, hi);
  }

  /** D10: Ctrl + wheel (a PC touchpad's pinch, a mouse wheel): 1 px per 100 of deltaY accumulated over one gesture (a
   *  mouse notch), at most 4; wheel up (negative) = larger. A gesture ends after WHEEL_GAP_MS without a wheel event. */
  const WHEEL_GAP_MS = 600;
  function wheelStep(acc) {
    const n = Math.min(4, Math.floor(Math.abs(+acc || 0) / 100));
    return n === 0 ? 0 : (acc < 0 ? n : -n);
  }

  /** A wheel event's deltaY in pixels (Firefox reports lines, 3 per notch, or pages). */
  function wheelPixels(deltaY, deltaMode) { return (+deltaY || 0) * (deltaMode === 1 ? 100 / 3 : deltaMode === 2 ? 800 : 1); }

  /** D10 (user, 2026-10-10): "Text size 24 px · before 23 px · default 30 px" (before = the size when the gesture
   *  started, default = settings.font_px_default; each one only when known). */
  function sizeToast(size, before, def) {
    const px = (v) => `${Math.round(v)} px`;
    const out = [`Text size ${px(size)}`];
    if (before > 0) out.push(`before ${px(before)}`);
    if (def > 0) out.push(`default ${px(def)}`);
    return out.join(' · ');
  }

  // ---------------------------------------------------------------- X2.15 voice commands, page side (user, 2026-10-04)
  const VOICE_TOAST = {next: 'Voice: next word', eyah: 'Voice: rest of the ayah', replay: 'Voice: replay'};

  /** What the page does with a state's `voice` (B3.8: {name, via, heard, t0, t1, words: [i_from, i_to] | null, before},
   *  once): the engine already applied next / eyah (hint / skip_to). {act: 'play' (Yasser plays session words words[0]
   *  .. words[1], one ayah), 'before' (#36: the session's cue, `before`), 'stop' (as ■), 'pause' (as ❚❚) or 'none';
   *  words; toast}. next / eyah play only with ctx.revealAudio (settings.reveal_audio); replay always plays. #36 (user,
   *  2026-10-23: "when I just started a recite session and I say directly aawedha … it should play the Eya before this
   *  page, but if a new sourat starts at the beginning of this page then just say the sourat name"): a replay before the
   *  first word plays the cue the engine sends with it (the ayah before, the surah's name, or the words before a found
   *  place); an engine without one: "Nothing recited yet to replay." */
  function voiceAction(v, ctx) {
    ctx = ctx || {};
    const name = v && v.name;
    const words = v && Array.isArray(v.words) && v.words.length === 2 ? [+v.words[0], +v.words[1]] : null;
    const none = {act: 'none', words: null, toast: VOICE_TOAST[name] || null};
    if (name === 'stop' || name === 'pause') return {act: name, words: null, toast: null};
    // #36 (v0.16, user 2026-10-25: "since I didn't start yet, it is better to start with a line hint rather than showing
    // a word and counting it as a mistake … I directly say kalima, you read the hint. Then I say kalima again, you read
    // and show the next word"): a next or a replay with no words and a cue (B3.8 `before`) is the cue, whatever the
    // Reciter audio setting; the next's toast says the second one shows the word
    const b = v && v.before;
    if ((name === 'replay' || name === 'next') && !words && b && typeof b === 'object' && b.kind) {
      const toast = b.kind === 'surah' ? `Voice: ${b.name} begins here`
        : b.kind === 'ayah' ? `Voice: ${b.surah}:${b.ayah}, the ayah before`
        : name === 'next' ? 'Voice: the words before' : VOICE_TOAST.replay;
      return {act: 'before', words: null, before: b, toast: name === 'next' ? toast + ' (say it again for the word)' : toast};
    }
    if (name === 'replay') {
      if (words) return {act: 'play', words, toast: VOICE_TOAST.replay};
      return {act: 'none', words: null, toast: 'Nothing recited yet to replay.'};
    }
    if ((name === 'next' || name === 'eyah') && words && ctx.revealAudio !== false) return {act: 'play', words, toast: none.toast};
    return none;
  }

  /** #36 / #58 (v0.18, user 2026-10-28: "I hear a3outhou billeh, last eya of Al kahf, 'sourat Mariem'"): what the page
   *  plays for a cue (`before`, B3.8: {kind, surah, ayah, name?, steps: [clip…], opening}): its steps in order, each
   *  a clip as the engine gave it (Yasser's ayah or words before; at a surah's first ayah the previous surah's last
   *  ayah, then the recorded «سورة …», static/audio/surah_names/NNN.mp3); ctx.opening puts the ta'awwudh first (the
   *  car's automatic start only). [] for nothing playable. */
  function cueSteps(before, ctx) {
    const b = before && typeof before === 'object' ? before : {};
    const steps = (Array.isArray(b.steps) ? b.steps : []).filter(c => c && c.url).map(c => ({clip: c}));
    if (steps.length && ctx && ctx.opening && b.opening && b.opening.url) steps.unshift({clip: b.opening});
    return steps;
  }

  // ---------------------------------------------------------------- X2.4b the revealed word is on screen (user, 2026-10-09)
  /** [from, to] (session word indices) of the words a state revealed, for the page to show: the reply to ◂ / ⏮ (hint /
   *  skip_to without i: `revealed`, B3.8) or a voice next / eyah (`voice.words`); null otherwise (a replay plays the
   *  ayah so far but reveals nothing: the page must not jump back to its first word). */
  function revealedRange(msg) {
    const pair = (r) => Array.isArray(r) && r.length === 2 ? [+r[0], +r[1]] : null;
    if (!msg) return null;
    if (msg.reply_to === 'hint' || msg.reply_to === 'skip_to') return pair(msg.revealed);
    const v = msg.voice;
    return v && (v.name === 'next' || v.name === 'eyah') ? pair(v.words) : null;
  }

  /** Outside a session: the page's word indices ◂ ('word') / ⏮ ('ayah') reveal. hidden[k] = word k of the page is not
   *  visible yet; ayahs = the page's [{start, n}]. ◂: the first hidden word, with the joined parts of its written word
   *  after it (joined[j], the page words' `joined`; U1.1e, #22); ⏮: from it to the end of its ayah on this page. []
   *  when every word is visible (the page then opens the next page and reveals there). */
  function revealIndices(kind, hidden, ayahs, joined) {
    const k = (hidden || []).indexOf(true);
    if (k < 0) return [];
    if (kind !== 'ayah') {
      // U1.1e (#22): the whole written word: its joined parts after k too (joined[j]: page word j has no written word
      // of its own, the word before it holds it)
      const out = [k];
      for (let j = k + 1; joined && joined[j]; j++) out.push(j);
      return out;
    }
    const a = (ayahs || []).find(x => k >= x.start && k < x.start + x.n);
    const end = a ? a.start + a.n : k + 1, out = [];
    for (let j = k; j < end; j++) out.push(j);
    return out;
  }

  // ---------------------------------------------------------------- U1.1e one slot per written word (v0.12, #22)
  /** A page word with no written word of its own (`joined`, B3.8; a page without the flag: an empty html), that follows
   *  the word before it in the same ayah (يَٰبَنِىَّ = يا + بني: the 2nd spoken word is drawn inside the 1st one). */
  function joinsPrevious(w, prev) {
    if (!w || !prev || w.surah !== prev.surah || w.ayah !== prev.ayah || w.idx !== prev.idx + 1) return false;
    return w.joined != null ? !!w.joined : !String(w.html || '').trim();
  }

  /** The page's written words: [[page index, ...], ...], one group per span the page draws, in order: a joined word
   *  goes with the word before it (same ayah, the previous index), a word without its partner (first in the range)
   *  gets its own group (defensive: the data never starts a line or a page with one). start / n: a line run (default:
   *  the whole list). */
  function writtenGroups(words, start, n) {
    words = words || [];
    const lo = start == null ? 0 : +start, hi = n == null ? words.length : Math.min(words.length, lo + +n);
    const out = [];
    for (let k = lo; k < hi; k++) {
      if (out.length && joinsPrevious(words[k], words[k - 1])) out[out.length - 1].push(k);
      else out.push([k]);
    }
    return out;
  }

  /** U1.5 (D1, review of v0.12): the text that names a written word in a list: its parts' Uthmani joined, g = its page
   *  indices (L.writtenGroups). The joined part has none of its own in 367 places (يَٰبَنِىَّ + ""), its own in two
   *  (2:181, 13:37: بَعْدَ + مَا = بَعْدَمَا). recite.app.written_text is the same rule. */
  function writtenText(words, g) {
    return (g || []).map(k => (words && words[k] && words[k].uthmani) || '').join('');
  }

  const HIST_RANK = {' h-green': 1, ' h-orange': 2, ' h-red': 3};
  /** How the page draws a written word from its parts (one per spoken word, in order): {key, visible, bar ('lost' |
   *  'confirming' | null, L.placeholderKind), mistake, missing, lost, hinted, confirming, lastBad (no verdict on
   *  screen, its newest reading is a mistake), hist (histClass)}. visible only when every part is visible (no clue for
   *  the 2nd part); a bar while it is hidden and any part is a bar (red 'lost' wins over taupe); a colour when any part
   *  has it; the worst history glow; focus = the part a tap opens (the first with a bar, a mistake or being confirmed,
   *  else the first whose newest reading is a mistake, else the first); keys = every part's key. */
  function groupView(parts) {
    parts = parts || [];
    const any = (f) => parts.some(p => !!(p && p[f]));
    const visible = parts.length > 0 && parts.every(p => p && p.visible);
    const bars = visible ? [] : parts.filter(p => p && p.bar);
    const bar = !bars.length ? null : (bars.some(p => p.bar === 'lost') ? 'lost' : 'confirming');
    let hist = '';
    for (const p of parts) { const h = (p && p.hist) || ''; if ((HIST_RANK[h] || 0) > (HIST_RANK[hist] || 0)) hist = h; }
    let focus = parts.findIndex(p => p && (p.bar || p.mistake || p.confirming));
    if (focus < 0) focus = parts.findIndex(p => p && p.lastBad);   // review of v0.12 (#22): outside a session
    focus = Math.max(0, focus);
    return {visible, bar, mistake: any('mistake'), missing: any('missing'), lost: any('lost'), hinted: any('hinted'),
      confirming: any('confirming'), hist, focus, keys: parts.map(p => p && p.key)};
  }

  /** The scroll that shows newly revealed words in a scrolling display mode (Fit width, Own size). o = {top, bottom
   *  (content px of the first revealed word's top and the last one's bottom), scrollTop, view (the box's visible
   *  height), maxScroll, line (one text line, px)}. Hidden below, or on the last visible line: down just enough to
   *  show its line and one more under it (user: "that line or even 2"); hidden above: up, one line above it; the
   *  first revealed word never leaves the top. Returns the new scrollTop, or null when nothing has to move. */
  function revealScroll(o) {
    let t = o.scrollTop;
    if (o.bottom + o.line > o.scrollTop + o.view) t = Math.min(o.bottom + o.line - o.view, o.top);
    else if (o.top < o.scrollTop) t = o.top - o.line;
    t = clamp(t, 0, Math.max(0, o.maxScroll));
    return Math.abs(t - o.scrollTop) < 1 ? null : t;
  }

  // ---------------------------------------------------------------- R6.6 / X2.18 one loudness (user, 2026-10-10)
  /** The mistake click's peak gain (same shape as before: 1050 -> 680 Hz, 4 ms up, down by 75 ms): 0.12 * 10^((-18 -
   *  (-33.4)) / 20) = 0.71, i.e. its energy over 100 ms equals the -18 LUFS of Yasser's clips and of the replay (D9).
   *  The car's MistakeTone.PEAK (ReciteProgress.kt) is the same. */
  const CLICK_PEAK = 0.7;

  // ---------------------------------------------------------------- U1.5 / U1.1d the session browser (user, 2026-10-10)
  const LONG_PRESS_MS = 500, LONG_PRESS_SLOP = 10;

  /** D11: the long press on ✗ n without breaking its tap (pointer events). state = {down, x, y, fired}; ev = {type:
   *  'down' (x, y) | 'move' (x, y) | 'timer' (LONG_PRESS_MS after 'arm') | 'up' | 'cancel' | 'click'}. Returns {state,
   *  action}: 'arm' (start the timer), 'disarm' (clear it: released, or moved more than LONG_PRESS_SLOP px), 'long' (open
   *  the summary), 'swallow' (the click that ends a long press), 'tap' (toggle total / page) or 'none'. A new pointerdown
   *  forgets a long press whose click never came (Chrome on Android often fires none). */
  function pressStep(state, ev) {
    const s = Object.assign({down: false, fired: false}, state || {});
    ev = ev || {};
    const out = (action) => ({state: s, action});
    switch (ev.type) {
      case 'down': s.down = true; s.fired = false; s.x = +ev.x || 0; s.y = +ev.y || 0; return out('arm');
      case 'move':
        if (s.down && Math.hypot((+ev.x || 0) - s.x, (+ev.y || 0) - s.y) > LONG_PRESS_SLOP) { s.down = false; return out('disarm'); }
        return out('none');
      case 'timer':
        if (!s.down) return out('none');
        s.down = false; s.fired = true; return out('long');
      case 'up': case 'cancel':
        if (!s.down) return out('none');
        s.down = false; return out('disarm');
      case 'click':
        if (s.fired) { s.fired = false; return out('swallow'); }
        return out('tap');
      default: return out('none');
    }
  }

  /** #62 (v0.23, D12; user, 2026-11-04: "double clicking in between does not work and sliding 2 words switches to the
   *  next page XD so what do you suggest as a safer gesture to insert between words?"): a long press on a word toggles
   *  the insertion before it. state = {phase: 'idle' | 'armed' | 'held', x, y, k, swallow}; ev = {type: 'down' (x, y,
   *  k: the word's page index; null: off the words) | 'timer' (LONG_PRESS_MS after 'arm') | 'move' (x, y) | 'up' (x, y)
   *  | 'cancel' | 'click'}. Returns {state, action}: 'arm' (start the timer), 'disarm' (a tap or a scroll before the
   *  timer: clear it, nothing else), 'held' (the timer: the buzz and the pale ⚡ say "let go"), 'commit' (released after
   *  'held' within LONG_PRESS_SLOP px of where it came down: toggle the insertion before k), 'drop' (after 'held' a move
   *  of more than LONG_PRESS_SLOP px, a release that far, or a cancel: the browser's pan; nothing marked), 'swallow'
   *  (the click that ends a commit or a drop, once), 'tap' (any other click: the word's own) or 'none'. It commits on
   *  the release, never at 500 ms: a finger that rests before it scrolls drops it. A new 'down' forgets a click that
   *  never came (Chrome on Android sends none after a long press). */
  function holdStep(state, ev) {
    const s = Object.assign({phase: 'idle', swallow: false}, state || {});
    ev = ev || {};
    const out = (action) => ({state: s, action});
    const far = () => ev.x != null && ev.y != null && Math.hypot((+ev.x || 0) - s.x, (+ev.y || 0) - s.y) > LONG_PRESS_SLOP;
    const end = (action) => { const was = s.phase; s.phase = 'idle'; if (was === 'held') s.swallow = true; return out(action); };
    switch (ev.type) {
      case 'down':
        s.swallow = false;
        if (ev.k == null) { s.phase = 'idle'; s.k = null; return out('none'); }
        Object.assign(s, {phase: 'armed', x: +ev.x || 0, y: +ev.y || 0, k: +ev.k});
        return out('arm');
      case 'timer':
        if (s.phase !== 'armed') return out('none');
        s.phase = 'held'; return out('held');
      case 'move':
        if (s.phase === 'idle' || !far()) return out('none');
        return end(s.phase === 'armed' ? 'disarm' : 'drop');
      case 'up':
        if (s.phase === 'idle') return out('none');
        return end(s.phase === 'armed' ? 'disarm' : far() ? 'drop' : 'commit');
      case 'cancel':
        if (s.phase === 'idle') return out('none');
        return end(s.phase === 'armed' ? 'disarm' : 'drop');
      case 'click':
        if (s.swallow) { s.swallow = false; return out('swallow'); }
        return out('tap');
      default: return out('none');
    }
  }

  /** #62 (D12): the toast of a long press's toggle: the gap's own (doubleTapStep{ins}), its undo said as the gesture
   *  that made it ("long press again"); o.masked (Hidden's grey block, a bar: groupSpan draws no ⚡ there): an insertion
   *  marked says where it went ("Insertion marked before a hidden word"). */
  function holdToast(toast, o) {
    let t = String(toast == null ? '' : toast).replace(/double tap again/g, 'long press again');
    if (o && o.masked) t = t.replace(/^Marked as an insertion/, 'Insertion marked before a hidden word');
    return t;
  }

  /** D11: the summary box's bottom row ◀ older session · ↺ Reset · ▶ newer session, from the session's nav{older, newer,
   *  index, count} (B3.8 done / session_load). During a session (running, paused, starting, searching, stopping) all
   *  three are greyed. Returns {older, newer, reset}: {on, title} each. */
  function summaryNav(nav, ctx) {
    ctx = ctx || {};
    const btn = (on, title) => ({on: !!on, title});
    if (ctx.running || ctx.paused || ctx.starting || ctx.searching || ctx.stopping) {
      const t = 'Stop the session first';
      return {older: btn(false, t), newer: btn(false, t), reset: btn(false, t)};
    }
    const n = nav || {};
    return {older: btn(n.older, n.older ? 'Older session' : 'No older session'),
      newer: btn(n.newer, n.newer ? 'Newer session' : 'This is the newest session'),
      reset: btn(true, 'Reset the page: verdicts, counters and revealed words (R); saved sessions stay')};
  }

  /** "yyyy-mm-dd hh:mm" of a session: from its started_at (ISO) or its folder name ("yyyy-mm-dd hh-mm-ss sourah ..."). */
  function sessionWhen(startedAt, folder) {
    for (const v of [startedAt, folder]) {
      const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{2})[:-](\d{2})/.exec(String(v || ''));
      if (m) return `${m[1]} ${m[2]}:${m[3]}`;
    }
    return '';
  }

  /** D11: the summary box's header. Live: "Live summary (not saved yet)"; a finished or loaded session: "Session of
   *  yyyy-mm-dd hh:mm · n min · k of N" (each part when known; nav.index counts from 0, the oldest saved session);
   *  a session too short to be saved says so. */
  function summaryHead(m, live) {
    if (live) return 'Live summary (not saved yet)';
    m = m || {};
    if (!m.folder) return 'Session finished (too short to be saved)';
    const when = sessionWhen(m.started_at, m.folder), parts = [when ? `Session of ${when}` : 'Saved session'];
    const d = +m.duration_s;
    if (m.duration_s != null && Number.isFinite(d)) parts.push(d < 60 ? `${Math.round(d)} s` : `${Math.round(d / 60)} min`);
    const nav = m.nav;
    if (nav && nav.count > 0 && nav.index != null && nav.index >= 0) parts.push(`${+nav.index + 1} of ${nav.count}`);
    return parts.join(' · ');
  }

  // ---------------------------------------------------------------- U1.16 report a bug (user, 2026-10-10; D3 v0.9)
  /** D3 (v0.9, user #8, 2026-10-11: a screenshot and an issue naming the app version, the screenshot and the session,
   *  nothing attached): the toast once the issue page is on its way. o = {android, text (Kotlin's answer), shot (the
   *  screenshot's answer {ok, name, folder}), opened (PC: the window of the click went to the issue), url}. Android: its
   *  answer's text ("Screenshot <name> saved in Download/Meddeb. Describe the bug on the GitHub page."), else the same
   *  from the screenshot; PC: the page that opened, else a link to it (the window was blocked). Returns {text, link}. */
  function reportToast(o) {
    o = o && typeof o === 'object' ? o : {};
    if (o.android) {
      if (o.text) return {text: String(o.text), link: null};
      const shot = o.shot && o.shot.ok && o.shot.name
        ? `Screenshot ${o.shot.name} saved in ${o.shot.folder || 'Download/Meddeb'}. ` : 'No screenshot. ';
      return {text: shot + 'Describe the bug on the GitHub page.', link: null};
    }
    if (o.opened) return {text: 'Describe the bug on the GitHub page that opened.', link: null};
    return {text: 'Describe the bug on the GitHub page:', link: o.url ? {href: String(o.url), text: 'open the new issue'} : null};
  }

  // ---------------------------------------------------------------- U1.17 Settings > Space used (issue #14, 2026-10-13)
  /** A size in decimal units like Android's settings ("999 B", "12.3 KB", "12.3 MB", "123 MB", "1.4 GB"). */
  function formatBytes(n) {
    n = Math.max(0, +n || 0);
    if (n < 1000) return `${Math.round(n)} B`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let u = -1;
    do { n /= 1000; u++; } while (n >= 999.5 && u < units.length - 1);   // 999.6 KB would round to "1000 KB"
    return (n < 99.95 ? n.toFixed(1) : String(Math.round(n))) + ' ' + units[u];
  }

  const STORAGE_MAIN = ['listen_audio', 'recordings', 'history'];
  const STORAGE_OTHER = ['model', 'app', 'profile_other', 'screenshots', 'old_reports', 'backups'];
  const STORAGE_OPTIONAL = new Set(['screenshots', 'old_reports', 'backups']);   // shown only when they hold something
  const STORAGE_NAMES = {listen_audio: 'Listen audio', recordings: 'Your recordings', history: 'Mistake history',
    model: 'Speech model', app: 'Meddeb app and its data', profile_other: 'Settings and logs',
    screenshots: 'Bug report screenshots', old_reports: 'Old bug reports (Meddeb 0.8)',
    backups: 'Profile copies (import and export)'};
  const nOf = (k, one, many) => `${k} ${k === 1 ? one : (many || one + 's')}`;

  function storageDetail(r) {
    const f = +r.files || 0;
    switch (r.id) {
      case 'listen_audio': return `The reciters' ayah files kept for Listen and the voice commands (${nOf(f, 'file')}). Deleted files download again when they are played.`;
      case 'recordings': return `Your voice (${nOf(f, 'recording')}${r.orphans ? `, ${r.orphans} without their session` : ''}). Deleting keeps your verdicts, the history and Progress; the sessions can no longer be replayed.`;
      case 'history': return `The verdicts of ${nOf(+r.sessions || 0, 'session')} and ${nOf(+r.marks || 0, 'mark')}: Progress, the word colours, the Listen buttons and the corrections Meddeb learned from you come from them.`;
      case 'model': return 'Needed to recite; Meddeb would download it again by itself.';
      case 'app': return "The app itself, its Python and Qur'an data, and Android's caches.";
      case 'profile_other': return "Your settings (never deleted here) and Meddeb's diagnostics log.";
      case 'screenshots': return `Taken by the report button (${nOf(f, 'file')}), in Download/Meddeb.`;
      case 'old_reports': return `Bug report files of Meddeb 0.8 (${nOf(f, 'file')}); they hold copies of a recording, your marks and settings.`;
      case 'backups': return `Your profile as it was before an import (${nOf(+r.folders || 0, 'copy', 'copies')})`
        + (r.export_bytes ? ' and the copy of your last export kept on the phone' : '') + ', recordings included.';
    }
    return '';
  }

  /** storage's answer (+ the engine kind) -> {total, totalBytes, label, main, other, note, error}; a row = {id, name,
   *  detail, bytes, size, deletable, canDelete, blocked}. Unknown ids are ignored; the optional rows at 0 bytes are
   *  hidden; the recordings and the history cannot be deleted while a recitation is not saved, Listen audio while
   *  Listen plays or is paused. The PC counts its profile only. */
  function storageView(answer, kind) {
    const a = answer && typeof answer === 'object' ? answer : {};
    const byId = new Map((Array.isArray(a.rows) ? a.rows : []).filter(r => r && STORAGE_NAMES[r.id]).map(r => [r.id, r]));
    let totalBytes = 0;
    const view = (id) => {
      const r = byId.get(id);
      if (!r) return null;
      const bytes = Math.max(0, +r.bytes || 0);
      totalBytes += bytes;
      if (STORAGE_OPTIONAL.has(id) && !bytes) return null;
      const blocked = !r.deletable ? null
        : a.recording && (id === 'recordings' || id === 'history') ? 'Stop the recitation first'
        : id === 'listen_audio' && a.listen_active ? 'Stop Listen first' : null;
      return {id, name: STORAGE_NAMES[id], detail: storageDetail(r), bytes, size: formatBytes(bytes),
        deletable: !!r.deletable, canDelete: !!r.deletable && bytes > 0 && !blocked, blocked,
        files: +r.files || 0, sessions: +r.sessions || 0, marks: +r.marks || 0, folders: +r.folders || 0,
        orphans: +r.orphans || 0, exportBytes: +r.export_bytes || 0};
    };
    const main = STORAGE_MAIN.map(view).filter(Boolean), other = STORAGE_OTHER.map(view).filter(Boolean);
    const pc = kind === 'http';
    return {totalBytes, total: formatBytes(totalBytes), label: pc ? 'Space used by your profile' : 'Space used',
      main, other,
      note: pc ? 'On the PC, Listen plays the files from EveryAyah and keeps none (your browser has its own cache).' : '',
      error: a.error ? String(a.error) : ''};
  }

  const UNDO = ' This cannot be undone. Export the profile first (Settings > Profile) to keep a copy.';

  /** The question before a delete (U1.17): what goes, what stays. */
  function storageConfirmText(row) {
    const s = row.size;
    switch (row.id) {
      case 'listen_audio': return `Delete the Listen audio (${s}, ${nOf(row.files, 'file')})? The reciters' ayat download again when they are played (internet needed).`;
      case 'recordings': return `Delete your recordings (${s}, ${nOf(row.files, 'recording')})? Your verdicts, the history and Progress stay, but the sessions can no longer be replayed.` + UNDO;
      case 'history': return `Delete your mistake history (${s}: ${nOf(row.sessions, 'session')}, ${nOf(row.marks, 'mark')})? Progress, the word colours, the Listen buttons and the corrections Meddeb learned from you start again from zero. Your recordings stay on the device (and in an export), but Meddeb can no longer replay or browse those sessions. Your settings stay.` + UNDO;
      case 'screenshots': return `Delete the bug report screenshots (${s}, ${nOf(row.files, 'file')})? Only Meddeb's own screenshots are deleted.`;
      case 'old_reports': return `Delete the old bug reports (${s}, ${nOf(row.files, 'file')})? They hold copies of a recording, your marks and settings.` + UNDO;
      case 'backups': return `Delete the profile copies (${s})? They are your profile as it was before an import`
        + (row.exportBytes ? ', and the copy of your last export kept on the phone (the file you sent stays where you sent it)' : '')
        + ', recordings included.' + UNDO;
    }
    return `Delete ${row.name} (${s})?`;
  }

  /** The toast after a delete: {text, error}. */
  function storageDoneText(r, row) {
    const name = row ? row.name : 'It';
    if (!r || r.ok === false) return {text: `Not deleted: ${String((r && r.reason) || 'no reason given').replace(/[.\s]+$/, '')}.`, error: true};
    const kept = r.kept ? ` ${nOf(+r.kept, 'file')} in use ${+r.kept === 1 ? 'was' : 'were'} kept.` : '';
    return {text: `${name} deleted: ${formatBytes(r.bytes)} freed.${kept}`, error: false};
  }

  // ---------------------------------------------------------------- D4.9 the export's choices (#71, v0.19)
  const EXPORT_KINDS = ['settings', 'mistakes', 'recordings'];
  const EXPORT_NAMES = {settings: 'Settings and logs', mistakes: 'Mistake history', recordings: 'Recordings'};

  /** #71 (user, 2026-10-29: "[ ] settings (taille in Mb) [ ] mistakes (taille in Mb) [ ] recordings (taille in Gb) by
   *  default all checked then you clic export"): the export dialog from export_plan's kinds (or its whole answer; null
   *  when the sizes could not be measured: the labels without a size) and the ticked ids (null: all) -> {rows: [{id,
   *  name, label, bytes, size, checked}] in the fixed order, kinds (the ticked ones, that order), totalBytes, total
   *  ("Total: 1.1 GB", '' without sizes), canExport (one at least)}. Sizes on disk, U1.17's units. */
  function exportChoices(plan, checked) {
    const list = Array.isArray(plan) ? plan : plan && Array.isArray(plan.kinds) ? plan.kinds : null;
    const byId = new Map((list || []).filter(r => r && EXPORT_NAMES[r.id]).map(r => [r.id, r]));
    const ticked = Array.isArray(checked) ? new Set(checked) : null;
    let totalBytes = 0;
    const rows = EXPORT_KINDS.map((id) => {
      const r = byId.get(id), on = ticked ? ticked.has(id) : true;
      const bytes = r ? Math.max(0, +r.bytes || 0) : null;
      if (on && bytes) totalBytes += bytes;
      return {id, name: EXPORT_NAMES[id], label: bytes == null ? EXPORT_NAMES[id] : `${EXPORT_NAMES[id]} (${formatBytes(bytes)})`,
        bytes, size: bytes == null ? '' : formatBytes(bytes), checked: on};
    });
    const kinds = rows.filter(r => r.checked).map(r => r.id);
    return {rows, kinds, totalBytes, total: list ? `Total: ${formatBytes(totalBytes)}` : '', canExport: kinds.length > 0};
  }

  /** D4.9 (Android 10+): the line under Settings › Profile's "Keep a copy for the PC" (android_shared_copy's answer):
   *  "Last copy: 2026-10-30 09:12, 6.8 MB (Download/Meddeb/<name>)." or "No copy yet.". Local time. */
  function sharedCopyLine(s) {
    if (!s || !(+s.last_ms > 0)) return 'No copy yet.';
    return `Last copy: ${minuteText(+s.last_ms)}, ${formatBytes(s.bytes)}${s.name ? ` (Download/Meddeb/${s.name})` : ''}.`;
  }
  /** A time in milliseconds as the phone's local "yyyy-mm-dd HH:MM". */
  function minuteText(ms) {
    const d = new Date(ms), z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
  }
  // emulator check of 0.19 (2026-10-30): the copy a tick asks for is written on its own thread a few seconds later
  // (5.8 MB in 3.5 s): the page asks for the line again after these waits (ms), so it never stays at "No copy yet."
  const SHARED_COPY_RECHECK_MS = [5000, 20000];

  // ---------------------------------------------------------------- P5.15 (v0.32) Settings › Phone › Android Auto
  // user, 2026-11-30: "from time to time the meddeb app does not show up in the list of apps in Auto": Android's
  // standby buckets (UsageStatsManager) in words; Samsung's sleeping apps end in rare or restricted
  const AUTO_BUCKETS = new Map([[5, 'exempt (never held back)'], [10, 'active (in use now)'],
    [20, 'working set (used regularly)'], [30, 'frequent (used often)'], [40, 'rare (Android may hold Meddeb back)'],
    [45, 'restricted (Android holds Meddeb back)'], [50, 'never used']]);
  const AUTO_ALLOW = 'Let Meddeb run in the background';
  // Android's battery question is a dialog over Meddeb: the page stays visible (no visibilitychange at its answer), so
  // after a press the page reads the facts again after these waits (ms) while Settings is shown
  const AUTO_RECHECK_MS = [4000, 10000, 20000];

  /** Kotlin's android_auto_check answer f ({last_ms (0 = never), last_cold, last_answer_ms, battery_ignored,
   *  background_restricted, bucket, auto_version (null = not installed), error?, open_error?}) -> {lines, allow:
   *  {label, disabled}}: the last car connection (when, whether Meddeb started for the car or was already running, how
   *  long Android Auto waited for it), the battery (unrestricted = Android ignores Meddeb's battery optimization), the
   *  background restriction, the standby bucket and Android Auto's version, each in plain words; a fact Kotlin did not
   *  send is left out. The button "Let Meddeb run in the background" is greyed ("Already allowed") once the battery is
   *  unrestricted. */
  function androidAutoView(f) {
    const lines = [];
    f = f && typeof f === 'object' ? f : {};
    if (f.error) lines.push(`Cannot read Android Auto's facts: ${f.error}`);
    if (f.last_ms !== undefined && f.last_ms !== null) {
      if (+f.last_ms > 0) {
        const how = [];
        if (f.last_cold === true) how.push('Meddeb started for the car');
        else if (f.last_cold === false) how.push('Meddeb was already running');
        const ms = f.last_answer_ms === null || f.last_answer_ms === undefined ? -1 : +f.last_answer_ms;
        if (ms >= 0) how.push(`answered in ${ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`}`);
        lines.push(`Last car connection: ${minuteText(+f.last_ms)}${how.length ? ` (${how.join(', ')})` : ''}`);
      } else lines.push('Last car connection: never');
    }
    if (typeof f.battery_ignored === 'boolean') lines.push(`Battery: ${f.battery_ignored ? 'unrestricted' : 'optimized'}`);
    if (typeof f.background_restricted === 'boolean') {
      lines.push(`Background: ${f.background_restricted ? 'restricted' : 'allowed'}`);
    }
    if (typeof f.bucket === 'number') lines.push(`Standby: ${AUTO_BUCKETS.get(f.bucket) || `group ${f.bucket}`}`);
    if (f.auto_version === null) lines.push('Android Auto: not installed');
    else if (typeof f.auto_version === 'string' && f.auto_version) lines.push(`Android Auto: version ${f.auto_version}`);
    if (f.open_error) lines.push(`Android's page did not open: ${f.open_error}`);
    const allowed = f.battery_ignored === true;
    return {lines, allow: {label: allowed ? 'Already allowed' : AUTO_ALLOW, disabled: allowed}};
  }

  // ---------------------------------------------------------------- P5.16 / U1.18 the app update (issue #12, 2026-10-13)
  const UPDATE_OFFERED = new Set(['available', 'downloading', 'verifying', 'permission', 'ready', 'installing', 'failed']);
  const mb1 = (b) => (Math.max(0, +b || 0) / 1e6).toFixed(1);
  // #32 review: About's auto update text per Kotlin step (update_state's auto_step); 'wait_background' / 'install' only
  // for a 'ready' download (updateView)
  const AUTO_STEP_TEXT = new Map([['wait_wifi', ' Auto update waits for Wi-Fi.'],
    ['wait_session', ' Auto update waits for the end of the recitation.'], ['wait_listen', ' Auto update waits while Listen plays.'],
    ['gave_up', ' Auto update gave up on this version: press Update.']]);

  /** Kotlin's update_state u -> {menu ('' = no line), required, show (About's block), text, notes, bar (null | 0-100),
   *  button (null | {label, action: start | check | settings}), cancel, link}. A check of an offer already known
   *  keeps it on screen (" (checking…)"). */
  function updateView(u) {
    u = u && typeof u === 'object' ? u : {};
    const st = String(u.state || 'idle'), cur = String(u.current || ''), lat = u.latest == null ? '' : String(u.latest);
    const label = lat ? `Update ${cur} → ${lat}` : '';
    const offered = !!lat && UPDATE_OFFERED.has(st);
    const pct = clamp(Math.round(+u.pct || 0), 0, 100);
    const why0 = String(u.error == null ? '' : u.error).trim().replace(/[.\s]+$/, '');
    const why = why0.charAt(0).toUpperCase() + why0.slice(1);   // a sentence of its own after "verified."
    const out = {menu: offered ? (st === 'downloading' ? `${label} · ${pct} %` : label) : '', required: offered && !!u.required,
      show: st !== 'idle' || !!u.checking, text: '', notes: [], bar: null, button: null, cancel: false,
      link: u.page_url ? String(u.page_url) : null};
    const notes = Array.isArray(u.notes) ? u.notes.map(String).filter(Boolean).slice(0, 10) : [];
    // #32: with Auto update on Wi-Fi ticked About says what it waits for. Review: worded from Kotlin's step (auto_step,
    // AutoStep in lowercase), not from the setting alone ("waits for Wi-Fi" showed on Wi-Fi and after it gave up);
    // none, a download starting or no step (an older app): nothing
    // (re-review: only while the setting is on: Kotlin's last step stays stale until its next tick after an untick)
    const step = u.auto === true ? String(u.auto_step || '') : '';
    const autoText = AUTO_STEP_TEXT.get(step) || (st === 'ready' && (step === 'wait_background' || step === 'install')
      ? ' It installs when you leave Meddeb.' : '');
    // #76 (v0.20, D3): an offer from update.json's beta entry says so; on stable (Beta versions unticked) a newer beta
    // is named (beta_latest), and a newer beta installed waits for a newer stable (stable_code: the last check's stable
    // versionCode; an older app sends none of these: nothing changes)
    const onBeta = u.beta === true, name = u.channel === 'beta' ? `${lat} (beta)` : lat;
    const betaTip = !onBeta && u.beta_latest ? ` Beta ${u.beta_latest} is available: tick Beta versions to get it.` : '';
    const ahead = !onBeta && u.stable_code != null && +u.current_code > +u.stable_code;
    switch (st) {
      case 'up_to_date': out.text = 'Meddeb is up to date.'
        + (ahead ? ` Beta versions are off: the next stable version newer than ${cur} will be offered.` : '') + betaTip; break;
      case 'check_failed': out.text = `Could not check for updates${why0 ? ': ' + why0 : ''}.`; out.button = {label: 'Check again', action: 'check'}; break;
      case 'available': out.text = `Meddeb ${name} is available (${mb1(u.size)} MB).` + (u.required ? ` Meddeb ${cur} is no longer supported: please update.` : '')
        + autoText + betaTip;
        out.notes = notes; out.button = {label, action: 'start'}; break;
      case 'downloading': out.text = `Downloading Meddeb ${name}: ${pct} % (${mb1(u.bytes)} of ${mb1(u.total)} MB)`; out.bar = pct; out.cancel = true; break;
      case 'verifying': out.text = 'Checking the download…'; out.bar = 100; break;
      case 'permission': out.text = 'Android asks once: allow Meddeb to install its updates (Install unknown apps > Allow from this source), then come back.';
        out.button = {label: 'Open the setting', action: 'settings'}; break;
      case 'ready': out.text = `Meddeb ${name} is downloaded and verified.` + (why ? ` ${why}.` : '')
        + autoText; out.button = {label: 'Install', action: 'start'}; break;
      case 'installing': out.text = `Installing Meddeb ${name}: Meddeb closes while Android updates it` + (u.notify ? '; a notification opens it again' : '')
        + '. Your profile and the speech model stay.'; break;
      case 'failed': out.text = `The update failed${why0 ? ': ' + why0 : ''}.`; out.button = {label: 'Try again', action: 'start'}; break;
      case 'needs_android': out.text = `Meddeb ${lat} needs Android ${u.min_android} or newer.`; break;
      case 'other_key': out.text = `Meddeb ${lat} is signed with another key than this app (a test build?): it cannot update it.`; break;
      default: out.text = '';
    }
    if (u.checking) out.text = out.text && offered ? out.text + ' (checking…)' : 'Checking for updates…';
    if (!out.text) out.show = false;
    return out;
  }

  /** A toast: the first start after an update (once: ctx.toldUpdated), or a failure of a download or install the user
   *  started, once per failure (u.seq vs ctx.toldSeq) and only away from About (About says it). */
  function updateToast(u, ctx) {
    u = u || {}; ctx = ctx || {};
    if (u.just_updated_from && !ctx.toldUpdated) return {text: `Meddeb updated: ${u.just_updated_from} → ${u.current}.`, error: false, ms: 4000, kind: 'updated'};
    if (u.state === 'failed' && u.trigger === 'press' && ctx.view !== 'about' && u.seq !== ctx.toldSeq)
      return {text: `The update failed: ${String(u.error || '').replace(/[.\s]+$/, '')}.`, error: true, ms: null, kind: 'failed'};
    return null;
  }

  /** #32 (user, 2026-10-22: "a checkbox for the auto update on wifi and if checked it will ask directly for the right
   *  to Install apps because that will be needed"): Settings › Updates › Auto update on Wi-Fi after an update_state u
   *  (Kotlin's, with `permission` = Android lets Meddeb install apps). saved = the settings (auto_update), asking = the
   *  page asked Android for that permission when the box was ticked and the user is back. -> {checked (the box),
   *  turnOff (save auto_update false), toast}: on without the permission unticks itself (back from the question: "stays
   *  off"; later, the permission withdrawn: "was turned off"); on with it: "is on" right after the question; off, or
   *  the permission unknown (no state yet, an older app): left as it is. */
  function autoUpdateAfter(saved, u, asking) {
    const on = !!saved && saved.auto_update === true;
    const keep = {checked: on, turnOff: false, toast: null};
    if (!on || !u || typeof u !== 'object' || u.permission == null) return keep;
    if (u.permission === false) {
      return {checked: false, turnOff: true, toast: asking
        ? 'Auto update on Wi-Fi stays off: Android did not allow Meddeb to install apps.'
        : 'Auto update on Wi-Fi was turned off: Android no longer allows Meddeb to install apps.'};
    }
    return asking ? {checked: true, turnOff: false, toast: 'Auto update on Wi-Fi is on.'} : keep;
  }

  /** The question before a download on mobile data (null: no question; nothing left to download: none). */
  function updateConfirm(u) {
    u = u || {};
    if (!u.metered || !['available', 'failed'].includes(u.state)) return null;
    const left = Math.max(0, (+u.size || 0) - (+u.bytes || 0));
    return left > 0 ? `Download the update (${mb1(left)} MB) over mobile data?` : null;
  }

  /** #79 (X2.5b): the alarm threshold's precision / recall, measured by d02_PoC/benchmark/replay_sessions.py on the
   *  user's 8 recorded sessions (results/threshold_curve.json; tests/test_threshold_curve.py keeps them equal):
   *  positives = the words he marked as mistakes, known_false = the words he marked correct; per threshold the alarms,
   *  the marked mistakes caught and the marked-correct words flagged (fa_user). */
  const THRESHOLD_CURVE = {model: 'fastconformer_quran', positives: 7, known_false: 10, rows: [
    {threshold: 0.5, alarms: 31, caught: 4, fa_user: 6},
    {threshold: 0.55, alarms: 31, caught: 4, fa_user: 6},
    {threshold: 0.6, alarms: 30, caught: 4, fa_user: 6},
    {threshold: 0.65, alarms: 26, caught: 4, fa_user: 5},
    {threshold: 0.7, alarms: 24, caught: 4, fa_user: 5},
    {threshold: 0.75, alarms: 21, caught: 4, fa_user: 2},
    {threshold: 0.8, alarms: 17, caught: 3, fa_user: 1},
    {threshold: 0.85, alarms: 10, caught: 2, fa_user: 0},
    {threshold: 0.9, alarms: 7, caught: 1, fa_user: 0},
    {threshold: 0.95, alarms: 2, caught: 0, fa_user: 0},
    {threshold: 1, alarms: 2, caught: 0, fa_user: 0},
  ]};
  const THRESHOLD_MIN = 0.5, THRESHOLD_DEFAULT = 0.6, THRESHOLD_STEP = 0.05;   // every flagged word scores >= 0.5

  /** {threshold, precision (caught / (caught + fa_user), null when nothing is flagged), recall (caught / positives),
   *  alarms, caught, fa_user} at a threshold of the curve (a number or the slider's string), null off the curve. */
  function thresholdPR(t) {
    const row = THRESHOLD_CURVE.rows.find(r => Math.abs(r.threshold - Number(t)) < 1e-9);
    if (!row) return null;
    const flagged = row.caught + row.fa_user;
    return {threshold: row.threshold, precision: flagged ? row.caught / flagged : null,
      recall: row.caught / THRESHOLD_CURVE.positives, alarms: row.alarms, caught: row.caught, fa_user: row.fa_user};
  }

  /** The slider's top: the highest threshold whose recall equals the default's and whose precision is not lower
   *  (above it the replay loses marked mistakes: "a value that make no sense", #79). */
  const THRESHOLD_MAX = (() => {
    const base = thresholdPR(THRESHOLD_DEFAULT);
    return THRESHOLD_CURVE.rows.map(r => thresholdPR(r.threshold))
      .filter(p => p.recall === base.recall && p.precision != null && p.precision >= base.precision)
      .reduce((m, p) => Math.max(m, p.threshold), THRESHOLD_DEFAULT);
  })();

  /** A saved value or a ?threshold= on the slider: on the 0.05 grid within [THRESHOLD_MIN, THRESHOLD_MAX]; not a
   *  number (null, '', 'abc') -> the default 0.6. */
  function clampThreshold(v) {
    const n = v === null || v === undefined || v === '' ? NaN : Number(v);
    if (!Number.isFinite(n)) return THRESHOLD_DEFAULT;
    const grid = Math.round(n / THRESHOLD_STEP) * THRESHOLD_STEP;
    return +Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, grid)).toFixed(2);
  }

  /** The line under the slider: "0.60: precision 40 % · recall 57 %" for the saved value; while the user drags to
   *  another one, that one's first and "(now 0.60: …)"; another model than the curve's: not measured. */
  function thresholdLabel(saved, dragged, model) {
    const fmt = (t) => Number(t).toFixed(2);
    const shown = dragged == null || dragged === '' ? saved : dragged;
    if (model !== THRESHOLD_CURVE.model) return `${fmt(shown)}: not measured for this model`;
    const text = (t) => {
      const p = thresholdPR(t);
      if (!p) return `${fmt(t)}: not measured`;
      const pct = (x) => x == null ? '–' : Math.round(100 * x);
      return `${fmt(t)}: precision ${pct(p.precision)} % · recall ${pct(p.recall)} %`;
    };
    return Math.abs(Number(shown) - Number(saved)) < 1e-9 ? text(saved) : `${text(shown)} (now ${text(saved)})`;
  }

  // ---------------------------------------------------------------- U1.22 (user, 2026-11-30: "a sort of next next next
  // showing the different use-cases, also allowing to choose the size of the text etc. … keep having guidelines during
  // the app that should stop showing after … maybe 5 times then you can show less and less if the button is being
  // used"): the first-start tour and the tips. Every rule is here; the page only measures and draws (index.html: tipCtx,
  // tipShow, tourDraw). The constants sit together so that the owner's trial can tune them.
  const TIP_CAP = [5, 3, 1, 0];          // shows of a tip by the uses of its control (0, 1, 2, 3+)
  const TIP_VET_CAP = 2, TIP_VET_BASIC_CAP = 1;   // a profile with history: twice at most, a basic tip once (lead, 2026-11-30)
  const TIP_GAP_MIN = 360;               // 6 h between two shows, doubling with each show and use
  const TIP_RUN_MAX = 3, TIP_DAY_MAX = 6, TIP_DAY_MAX_VET = 2;   // per page load, per day (a profile with history: 2)
  const TIP_COOL_MS = 45000, TIP_CHAIN_MS = 2000, TIP_LIVE_MAX = 2, TIP_LIVE_WAIT_S = 10, TIP_SHOWN_MS = 1500;
  const TIP_GRACE_MS = 600;              // a tap closes a tip only after this (the tap that made it come never does)
  const TIP_LAST_DAY = 90, TIP_NEW_ONLY_DAY = 30;
  const TOUR_STATES = ['due', 'offered', 'done', 'skipped'];
  /** The keys a use of a control is counted under (index.html: tipUse; never in setMode, setFit, loadPage, start …). */
  const TIP_USES = ['mic', 'micOff', 'cardMic', 'next', 'cardNext', 'nextHold', 'mode', 'fit', 'pinch', 'page', 'surah',
    'dbl', 'tap', 'insert', 'bolt', 'marker', 'pill', 'pillHold', 'place', 'voice', 'listen', 'chip', 'play', 'lnow',
    'lpause', 'revBtn', 'revStart', 'revHelp', 'revMain', 'revMore', 'menu', 'report', 'progLink', 'progSort',
    'statsWin', 'statsChart', 'key', 'tourStart', 'tipsToggle'];
  /** The tips, in their tie-break order: {id, anchor ('#id …': a CSS selector, its first match on screen; 'word:said' /
   *  'word:red': a word of the page; 'dock:top' / 'dock:page': no arrow), when(c) (c: the page's tipCtx), text (a
   *  string, {touch, keys} or {replay, report}; {mic} {next}: the bar's icons), use (TIP_USES), prio (1 first), basic
   *  (the first steps), live (may show while the microphone is on or a search runs), max, minDay, chain (shown one after
   *  the other, 2 s apart), rv (Review only), kind (that platform only), box (the bubble keeps off it too)}. */
  const TIPS = [
    // Recite, Blind with nothing shown (the owner's examples, one after the other: the text mode, the microphone, ◂)
    {id: 'blind.mode', anchor: '#mode', when: (c) => c.idle && c.blindEmpty, use: ['mode'], prio: 1, basic: true, chain: 'blind',
      text: "Blind shows nothing until you recite. To see the Qur'an, switch to Shown here."},
    {id: 'blind.mic', anchor: '#start', when: (c) => c.idle && c.blindEmpty && c.startOk, use: ['mic'], prio: 1, basic: true,
      chain: 'blind', text: 'If you can speak, tap here and start reciting from anywhere.'},
    {id: 'blind.next', anchor: '#nextWord', when: (c) => c.idle && c.blindEmpty, use: ['next'], prio: 1, basic: true, chain: 'blind',
      text: "If you can't speak, recite in your heart and show it word by word with this button."},
    {id: 'blind.sheet', anchor: '#starterHint', when: (c) => c.starter && !c.live, use: ['next'], prio: 2,
      text: "The end of the page before, to start you off. Press {next} again for this page's first word."},
    // Recite, Hidden and Shown
    {id: 'hide.blocks', anchor: '#nextWord', when: (c) => c.idle && c.mode === 'hide', use: ['next', 'dbl'], prio: 1, basic: true,
      text: 'Grey blocks hide the words. {next} shows the next one; double tap a block to peek.'},
    {id: 'show.mic', anchor: '#start', when: (c) => c.idle && c.mode === 'show' && !c.done && c.startOk, use: ['mic'], prio: 1,
      basic: true, text: 'Tap here and recite from anywhere: Meddeb finds your place and follows you.'},
    {id: 'show.modes', anchor: '#mode', when: (c) => c.idle && c.mode === 'show' && c.n >= 2, use: ['mode'], prio: 3, minDay: 1,
      text: 'Know this page well? Hidden or Blind test your memory.'},
    // the microphone
    {id: 'mic.model', anchor: '#dlBar', when: (c) => c.dl, prio: 1, live: true, max: 1,
      text: 'The speech model downloads once. This bar shows how far it is.'},
    {id: 'mic.places', anchor: '#searchPanel button.place', box: '#searchPanel', when: (c) => c.srch && c.places >= 2,
      use: ['place'], prio: 1, live: true, text: 'These places sound alike. Tap yours, or keep reciting until one is left.'},
    {id: 'mic.notFound', anchor: '#surah', when: (c) => c.idle && c.notFound, use: ['surah', 'page'], prio: 2,
      text: 'Not found? Pick the surah here, then tap {mic} again.'},
    {id: 'mic.dbl', anchor: 'word:said', when: (c) => c.live && !c.card && c.said >= 5, use: ['dbl'], prio: 1, live: true,
      text: 'Double tap a word to mark it as a mistake; double tap again to undo.'},
    {id: 'mic.warn', anchor: '#warn', when: (c) => c.live && c.warnLong, prio: 2, live: true, max: 3,
      text: 'What I hear does not match this page. Recite on, or turn to your page.'},
    {id: 'mic.lag', anchor: '#lag', when: (c) => c.live && c.lag >= 1, prio: 3, live: true, max: 3,
      text: 'Orange: slow down a little. Red: wait, Meddeb is catching up.'},
    {id: 'mic.hint', anchor: '#nextWord', when: (c) => c.live && c.mode !== 'show' && c.hinted >= 1, prio: 3, live: true, max: 2,
      text: 'With the microphone on, a word shown with {next} counts as a hint, in brown.'},
    {id: 'mic.stop', anchor: '#start', when: (c) => c.live && c.said >= 30, use: ['micOff'], prio: 3, live: true,
      text: 'Tap here to switch the microphone off. Your reading stays open and saves itself.'},
    {id: 'voice', anchor: '#start', when: (c) => c.live && c.voice && c.said >= 10 && (c.u.mic || 0) >= 2, use: ['voice'],
      prio: 3, live: true, minDay: 1, text: 'Stuck? Say «الكلمة التالية» for the next word. Help & tips lists the other phrases.'},
    // the words, ◂, after a session
    {id: 'heart.dbl', anchor: 'word:said', when: (c) => c.silent && c.said >= (c.card ? 1 : 3), use: ['dbl'], prio: 1,
      text: 'Got a word wrong in your heart? Double tap it to mark the mistake.'},
    {id: 'word.tap', anchor: 'word:red', when: (c) => (c.idle || c.silent) && c.red, use: ['tap'], prio: 1,
      text: 'Tap a red word: what Meddeb heard, your recording, and buttons to fix the verdict.'},
    {id: 'next.hold', anchor: '#nextWord', when: (c) => (c.idle || c.silent) && c.mode !== 'show' && (c.u.next || 0) >= 3,
      use: ['nextHold'], prio: 2, text: 'A long press shows the rest of the ayah.'},
    {id: 'pill', anchor: '#cMist', when: (c) => c.idle && c.done && c.mist >= 1, use: ['pill', 'pillHold'], prio: 2,
      text: 'Your mistakes. Tap: this page only. Long press: the summary and past sessions.'},
    {id: 'word.insert', anchor: 'word:said', when: (c) => c.idle && c.done && (c.u.dbl || 0) >= 1, use: ['insert'], prio: 3,
      minDay: 1, text: 'Said a word that is not written? Long press the word after it, or double tap the gap.'},
    {id: 'word.bolt', anchor: '#text .w > .ins', when: (c) => (c.idle || c.silent) && c.ins, use: ['bolt'], prio: 3,
      text: 'A red ⚡ marks a word you said that is not written. Tap it to hear it.'},
    {id: 'word.marker', anchor: '#text .ayah-end', when: (c) => c.idle && c.mode !== 'show', use: ['marker'], prio: 3, minDay: 2,
      text: "Tap an ayah's number: it underlines the words that tell the next ayah."},
    // the display, moving around, the menu
    {id: 'fit', anchor: '#fitBtn', when: (c) => c.idle, use: ['fit'], prio: 3, minDay: 1,
      text: 'Text too small or too big? This switches whole page, fit width and your own size.'},
    {id: 'pinch', anchor: 'dock:page', when: (c) => c.idle && c.fit === 'free', use: ['pinch'], prio: 2,
      text: {touch: 'Pinch with two fingers to resize the text.', keys: 'Ctrl + wheel resizes the text.'}},
    {id: 'swipe', anchor: 'dock:page', when: (c) => c.idle && c.touch && c.fit === 'page', use: ['page'], prio: 3, basic: true,
      minDay: 1, text: 'Swipe sideways to turn the page; swipe up for the next one.'},
    {id: 'surah', anchor: '#surah', when: (c) => c.idle, use: ['surah', 'page'], prio: 3, minDay: 2,
      text: 'Pick a surah here, or type a page number beside it.'},
    {id: 'keys', anchor: 'dock:top', when: (c) => c.idle && c.keys, use: ['key'], prio: 3, minDay: 1, max: 1,
      text: 'Keys: S microphone, N next word, H text mode, ← → pages. All in Help & tips.'},
    {id: 'menu', anchor: '#menuBtn', when: (c) => c.idle && c.n >= 1, use: ['menu'], prio: 2, basic: true,
      text: 'Progress, Review, Stats, Settings and Help & tips are in this menu.'},
    // Listen
    {id: 'listen.btn', anchor: '#listenBtn', when: (c) => c.idle && c.listenBtn && c.n >= 1, use: ['listen'], prio: 2,
      text: 'To learn a new page, listen first: a reciter plays it as often as you need.'},
    {id: 'listen.chips', anchor: '#lQuick button', when: (c) => c.panel && c.chips, use: ['chip', 'play'], prio: 1,
      text: 'One tap fills the range from your progress; then ▶ plays it.'},
    {id: 'listen.now', anchor: '#lNow', when: (c) => c.view === 'recite' && c.ls === 'playing' && !c.panel, use: ['lnow', 'lpause'],
      prio: 3, text: 'The page follows the reciter. Tap here to change what plays; ❚❚ pauses.'},
    // Review (the revision mode)
    {id: 'rev.btn', anchor: '#reviewBtn', when: (c) => c.idle && c.revBtn, use: ['revBtn'], prio: 1, rv: true,
      text: 'Words you often miss became cards. Tap: the first card. Long press: the list.'},
    {id: 'rev.start', anchor: '#revList button[data-start]', when: (c) => c.view === 'review' && c.cards > 0, use: ['revStart'],
      prio: 1, rv: true, text: "Start opens the card's page in Blind: recite on from where the grey lines end."},
    {id: 'card.next', anchor: '#nextWord', when: (c) => c.card === 'running' && !c.cardMic && c.said === 0, use: ['cardNext'],
      prio: 1, rv: true, text: 'Recite the card in your heart, and press here to check each next word.'},
    {id: 'card.mic', anchor: '#start', when: (c) => c.card === 'running' && !c.cardMic && (c.sh['card.next'] || 0) >= 1,
      use: ['cardMic'], prio: 2, rv: true, text: 'Prefer to recite aloud? Tap the microphone.'},
    {id: 'card.result', anchor: '#revStrip [data-rv=help]', when: (c) => c.card === 'result', use: ['revHelp', 'revMain'], prio: 1,
      rv: true, text: '? explains what went wrong and how to fix it. Next card goes on.'},
    {id: 'card.more', anchor: '#revStrip [data-rv=more]', when: (c) => c.card === 'running' && (c.u.revStart || 0) >= 3,
      use: ['revMore'], prio: 3, rv: true, text: '⋯ buries this card until tomorrow, goes back a card, or opens the list.'},
    // Progress, Stats, Settings, the platforms
    {id: 'prog.head', anchor: '#progHead', when: (c) => c.view === 'progress' && !c.progFresh, use: ['progLink'], prio: 2,
      text: 'Your daily tasks: the oldest page, the weakest page and the next to learn. Tap one.'},
    {id: 'prog.sort', anchor: '#progTable th button[data-col]', when: (c) => c.view === 'progress' && !c.progFresh
      && (c.sh['prog.head'] || 0) >= 1, use: ['progSort'], prio: 3, minDay: 1, text: 'Tap a column title to sort your pages.'},
    {id: 'stats.window', anchor: '#statsPaceWindow', when: (c) => c.view === 'stats', use: ['statsWin', 'statsChart'], prio: 3,
      text: "Pace and finish date use this period. Tap the chart for one day's numbers."},
    {id: 'settings.tips', anchor: '#tipsOn', when: (c) => c.view === 'settings', use: ['tipsToggle'], prio: 3, max: 1,
      text: 'Tips like this one are turned off here.'},
    {id: 'feedback', anchor: '#menuBtn', when: (c) => c.idle && c.n >= 2, use: ['report'], prio: 3, minDay: 3, max: 1,
      text: 'Something wrong? ☰ › Send feedback prepares a short report for you to send.'},
    {id: 'shake', anchor: 'dock:top', when: (c) => c.idle && c.shake && c.n >= 3, prio: 3, kind: 'android', max: 1,
      text: {replay: 'Shake the phone three times: the reciter plays the ayah you are on.',
        report: 'Shake the phone three times: Send feedback opens.'}},
    {id: 'car', anchor: '#menuBtn', when: (c) => c.idle && c.n >= 3, prio: 3, kind: 'android', minDay: 3, max: 1,
      text: 'Meddeb also works in the car with Android Auto: ☰ › Help & tips explains how.'},
    {id: 'web.app', anchor: '#menuBtn', when: (c) => c.idle && c.n >= 2, prio: 3, kind: 'web', minDay: 3, max: 1,
      text: 'Meddeb is also an Android app: ☰ › Download Android app.'},
    {id: 'tour.offer', anchor: '#menuBtn', when: (c) => c.idle && c.tour === 'offered', use: ['tourStart'], prio: 1, max: 1,
      text: 'New: a short tour of Meddeb in ☰ › Help & tips.'},
  ];

  /** The local day number of a time (tzMin: Date's getTimezoneOffset(), minutes west of UTC). */
  function localDay(ms, tzMin) { return Math.floor((ms - (+tzMin || 0) * 60000) / 86400000); }

  const tipInt = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? clamp(n, lo, hi) : lo; };
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  /** settings.tips -> the tips' state: none (or not an object) on a fresh profile = the tour due; on a profile that had
   *  settings already = a veteran (no tour but its offer); v 1 cleaned (counters as integers in range, an unknown tour
   *  -> done, ids not in TIPS kept for another version of the app); a newer format: as it is, read only (no tip, no
   *  tour, nothing written). */
  function tipsMigrate(raw, o) {
    o = o || {};
    const today = +o.today || 0, fresh = !!o.fresh;
    const base = {v: 1, on: true, tour: fresh ? 'due' : 'offered', vet: !fresh, first: today, day: [today, 0], n: 0, s: {}, u: {}};
    if (!isObj(raw)) return base;
    if (Number(raw.v) > 1) return Object.assign({}, raw, {readOnly: true});
    if (Number(raw.v) !== 1) return base;
    const s = {}, u = {};
    if (isObj(raw.s)) for (const [id, e] of Object.entries(raw.s)) {
      if (Array.isArray(e)) s[id] = [tipInt(e[0], 0, 99), tipInt(e[1], 0, Number.MAX_SAFE_INTEGER), Number(e[2]) ? 1 : 0];
    }
    if (isObj(raw.u)) for (const [k, v] of Object.entries(raw.u)) u[k] = tipInt(v, 0, 3);
    const first = Number.isInteger(raw.first) && raw.first >= 0 ? raw.first : today;   // kept (review c1: tipDue clamps)
    const day = Array.isArray(raw.day) && raw.day.length === 2
      ? [tipInt(raw.day[0], 0, Number.MAX_SAFE_INTEGER), tipInt(raw.day[1], 0, 99)] : [today, 0];
    return {v: 1, on: typeof raw.on === 'boolean' ? raw.on : true, tour: TOUR_STATES.includes(raw.tour) ? raw.tour : 'done',
      vet: raw.vet === true, first, day, n: tipInt(raw.n, 0, 9), s, u};
  }
  /** Help & tips › Show the tips again: every tip new again (the tour's state kept). */
  function tipsReset(st, today) {
    return Object.assign({}, st, {on: true, vet: false, first: today, day: [today, 0], s: {}, u: {}});
  }
  /** The uses that count for a tip: the sum of its keys', at most 3. */
  function tipUses(st, tip) {
    const u = (st && st.u) || {};
    return Math.min(3, (tip.use || []).reduce((a, k) => a + (+u[k] || 0), 0));
  }
  function tipShows(st) {
    const out = {};
    for (const [id, e] of Object.entries((st && st.s) || {})) out[id] = e[0];
    return out;
  }
  const withUses = (st, c) => (c.u && c.sh ? c : Object.assign({}, c, {u: c.u || (st && st.u) || {}, sh: c.sh || tipShows(st)}));
  /** Is this tip due, the page load's own budget aside? Its shows by the uses of its control (5, 3, 1, never; on a
   *  profile with history 2, a basic tip 1), 6 h apart doubling with each show and use, from its first day, after day
   *  30 only a tip never shown, after day 90 none; then its situation (when). */
  function tipDue(st, tip, c, nowMin) {
    if (!st || !st.on || st.readOnly || !tip) return false;
    c = withUses(st, c || {});
    if ((tip.rv && !c.rv) || (tip.kind && tip.kind !== c.kind)) return false;
    const [s, last, retired] = (st.s && st.s[tip.id]) || [0, 0, 0];
    if (retired) return false;
    const u = tipUses(st, tip);
    let cap = Math.min(tip.max || TIP_CAP[0], TIP_CAP[u]);
    if (st.vet) cap = Math.min(cap, tip.basic ? TIP_VET_BASIC_CAP : TIP_VET_CAP);
    if (s >= cap) return false;
    // review c1: a show stamped by a clock that was ahead (a future minute) blocks nothing; a first day after today (a
    // clock set back since) is day 0: a wrong clock never ends the tips for good
    if (s > 0 && last <= nowMin && nowMin - last < TIP_GAP_MIN * 2 ** (s - 1 + u)) return false;
    const d = Math.max(0, c.today - st.first);
    if (d < (tip.minDay || 0) || d > TIP_LAST_DAY || (d > TIP_NEW_ONLY_DAY && s > 0)) return false;
    return !!tip.when(c);
  }
  /** v0.32 (the web app's check): ms until the cooldown after the last tip ends, so that a tip that fell due meanwhile
   *  (Blind chosen 30 s after a tip) shows then without waiting for another event; null when no tip ended yet or the
   *  cooldown is over. */
  function tipWakeMs(run, nowMs) {
    if (!run || !run.lastEnd) return null;
    const left = run.lastEnd + TIP_COOL_MS - nowMs;
    return left > 0 ? left : null;
  }
  /** The tip to show now, or null. run: the page load's {off, n, seen, lastEnd, chain, liveN, quietUntil, showing}.
   *  One at a time, each once per page load; while the microphone is on (or a search runs) only live tips, 2 a session,
   *  not in its first 10 s; else none under a toast; a quiet time after the start and after the tour; the next tip of a
   *  chain just closed within 2 s (no budget, no cooldown: one explanation in three bubbles); else 3 per page load, 6 a
   *  day (on a profile with history 2), 45 s after the last; the lowest prio, then the catalogue's order. */
  function tipPick(st, c, run, nowMs) {
    if (!st || !run || run.off || c.blocked || !st.on || st.readOnly || run.showing) return null;
    c = withUses(st, c);
    const nowMin = Math.floor(nowMs / 60000);
    let list = TIPS.filter(t => !(run.seen && run.seen[t.id]) && tipDue(st, t, c, nowMin));
    if (c.live || c.srch) {
      list = list.filter(t => t.live);
      if ((run.liveN || 0) >= TIP_LIVE_MAX || (c.live && (c.sessSec || 0) < TIP_LIVE_WAIT_S)) return null;
    } else if (c.toast) return null;                          // a toast is up: wait
    if (nowMs < (run.quietUntil || 0)) return null;
    if (run.chain && nowMs - (run.lastEnd || 0) <= TIP_CHAIN_MS) {
      const nx = list.find(t => t.chain === run.chain);
      if (nx) return nx.id;                                   // the chain goes on
    }
    const today = st.day && st.day[0] === c.today ? st.day[1] : 0;
    if (today >= (st.vet ? TIP_DAY_MAX_VET : TIP_DAY_MAX) || (run.n || 0) >= TIP_RUN_MAX) return null;
    if (nowMs - (run.lastEnd || 0) < TIP_COOL_MS) return null;
    list.sort((a, b) => a.prio - b.prio || TIPS.indexOf(a) - TIPS.indexOf(b));
    return list.length ? list[0].id : null;
  }
  /** A tip stayed on screen 1.5 s: one show more (its time in minutes), one more today unless chained. */
  function tipShown(st, id, nowMs, today, chained) {
    const s = Object.assign({}, st.s), [n, , r] = s[id] || [0, 0, 0];
    s[id] = [Math.min(99, n + 1), Math.floor(nowMs / 60000), r];
    const day = chained ? st.day : [today, (st.day && st.day[0] === today ? st.day[1] : 0) + 1];
    return Object.assign({}, st, {s, day});
  }
  /** A control used (key: TIP_USES) -> {st, changed} (at 3 nothing more is written). */
  function tipUsed(st, key) {
    const n = +((st.u || {})[key]) || 0;
    if (n >= 3) return {st, changed: false};
    return {st: Object.assign({}, st, {u: Object.assign({}, st.u, {[key]: n + 1})}), changed: true};
  }
  /** A tip closed: ✕ retires it, No more tips turns them all off; a tap, a timeout or a use change nothing more. */
  function tipClosed(st, id, how) {
    if (how === 'never') return Object.assign({}, st, {on: false});
    if (how !== 'x') return st;
    const s = Object.assign({}, st.s), [n, last] = s[id] || [0, 0];
    s[id] = [n, last, 1];
    return Object.assign({}, st, {s});
  }
  /** A recitation saved (no card, no car): the sessions counter, at most 9. */
  function tipSession(st) { return Object.assign({}, st, {n: Math.min(9, (+st.n || 0) + 1)}); }
  /** How long a tip stays: 7 s while the microphone is on, else its reading time within 7-14 s. */
  function tipMs(text, live) { return live ? 7000 : clamp(3000 + 60 * String(text || '').length, 7000, 14000); }
  /** A tip's text in this situation: its touch or keys variant, the shake's action; Review named only where it exists. */
  function tipText(tip, c) {
    const t = tip.text;
    c = c || {};
    let s = typeof t === 'string' ? t : 'touch' in t ? (c.touch ? t.touch : t.keys) : (c.shakeReport ? t.report : t.replay);
    if (!c.rv) s = s.replace('Review, ', '');
    return s;
  }
  /** The bubble's HTML: iconHtml's (escaped, {mic} {next} drawn), a phrase to say kept right to left («…»). */
  function tipHtml(text, icons) {
    return iconHtml(text, icons).replace(/«([^»]*)»/g, '«<bdi dir="rtl" lang="ar">$1</bdi>»');
  }
  const rectsMeet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  /** Where the bubble goes: a = its anchor's rect {left, top, right, bottom} (cx: where the arrow points, else its
   *  centre), size = {w, h}, avoid = the rects it keeps off (the bars, a toast, the line being recited); pref 'dock':
   *  under the rect, no arrow. Above an anchor in the lower half of the screen, below one in the upper half, else the
   *  other side; never over the anchor (6 px around it), never off screen -> {x, y, side, ax, w}, or null (it waits). */
  function tipPlace(a, size, vw, vh, avoid, pref) {
    if (!a || !size) return null;
    const w = Math.min(+size.w || 0, vw - 16), h = +size.h || 0, cx = a.cx != null ? a.cx : (a.left + a.right) / 2;
    const x = clamp(cx - w / 2, 8, Math.max(8, vw - w - 8));
    const near = {left: a.left - 6, top: a.top - 6, right: a.right + 6, bottom: a.bottom + 6};
    const sides = pref === 'dock' ? ['dock'] : (a.top + a.bottom) / 2 > vh / 2 ? ['above', 'below'] : ['below', 'above'];
    for (const side of sides) {
      const y = side === 'above' ? a.top - 10 - h : a.bottom + 10;
      if (y < 8 || y + h > vh - 8) continue;
      const box = {left: x, top: y, right: x + w, bottom: y + h};
      if (side !== 'dock' && rectsMeet(box, near)) continue;
      if ((avoid || []).some(r => r && rectsMeet(box, r))) continue;
      return {x, y, side, ax: clamp(cx - x, 14, Math.max(14, w - 14)), w};
    }
    return null;
  }

  /** The tour's steps on this platform: Review where it exists (rv), the car on Android. */
  function tourSteps(o) {
    o = o || {};
    return ['welcome', 'size', 'practise', 'aloud', 'heart', 'mark', 'listen'].concat(o.rv ? ['review'] : [],
      o.kind === 'android' ? ['car'] : [], ['ready']);
  }
  /** Next / Back / Skip on step i of n -> {i, close, result: 'done' after the last step, 'skipped'}. */
  function tourNext(i, action, n) {
    if (action === 'skip') return {i, close: true, result: 'skipped'};
    if (action === 'back') return i > 0 ? {i: i - 1, close: false, result: null} : {i, close: true, result: 'skipped'};
    return i + 1 < n ? {i: i + 1, close: false, result: null} : {i, close: true, result: 'done'};
  }
  /** The tour's card above a spotlight in the lower half of the screen, else below it (none: below). */
  function tourCardSide(rect, vh) { return rect && (rect.top + rect.bottom) / 2 > vh / 2 ? 'top' : 'bottom'; }
  /** Buttons and labels: 1, 1.15 or 1.3 (anything else: 1). */
  function uiScale(x) { return +x === 1.15 || +x === 1.3 ? +x : 1; }
  /** The tour's A− / A+: 2 px a step, whole px, from this page's Fit page size to FONT_MAX. */
  function ownSizeStep(px, dir, min) {
    return clamp(Math.round((+px || 0) + 2 * Math.sign(+dir || 0)), Math.ceil((+min || 9) - 1e-9), FONT_MAX);
  }
  const TOUR_TEXT = {
    welcome: ['Welcome to Meddeb', "Meddeb listens while you recite the Qur'an from memory and marks the words you miss. Your "
      + 'voice and your progress stay on this device. These {n} short steps show what you can do, on the real buttons.'],
    size: ['A comfortable size', "This is your real page. Choose how the Qur'an and the buttons read best. Later: the display "
      + 'button at the top, or Settings › Display.'],
    practise: ['How do you want to practise?', 'Pick what suits you today. The selector at the top changes it at any time.'],
    aloud: ['Recite aloud from memory', 'Press {mic} and recite from anywhere. Meddeb finds your place, turns to its page and '
      + 'follows you; a missed word turns red. Press again to switch the microphone off: your reading saves itself.'],
    heart: ['Recite in your heart', "Can't recite aloud, in a library or next to someone asleep? Recite in your heart and "
      + 'press {next} to show each next word. A long press shows the rest of the ayah.'],
    mark: ['Mark a mistake yourself', 'Double tap a word you got wrong: it turns red. Double tap again to undo. One tap shows '
      + 'what Meddeb heard and plays your recording.'],
    listen: ['Listen to memorise', '{speaker} plays a reciter over the range you choose, as often as you need, and the page '
      + 'follows. One tap on Weak page, Learn page or Oldest page fills the range.'],
    review: ['Review the words you miss', 'A word you miss twice in its last five readings becomes a card. On the days cards '
      + 'are due, {cards} appears next to the microphone: recite the card in your heart, from where the grey lines end.'],
    car: ['In the car', 'With Android Auto, Meddeb plays your listening and lets you recite hands-free; the voice commands '
      + 'work there too.'],
    ready: ['Ready', '☰ holds Progress (your daily tasks), Stats, Settings and Help & tips; this tour stays in Help & tips. '
      + 'The first times you meet a button, a short tip explains it. Press {mic} and recite Al-Fatiha, or wherever you are.'],
  };
  const TOUR_MODEL_LINE = {android: 'The first press downloads the speech model once (about 130 MB).',
    web: 'The first press downloads the speech model once.', http: 'The first press loads the speech model.'};
  /** The practise step's cards: [mode, label]. */
  const TOUR_MODES = [['show', 'Read along, Meddeb checks me'], ['hide', 'Revise, peeking when I am stuck'],
    ['blind', 'Test my memory: nothing shows until I recite']];
  /** A step's {title, body} (body: icon tokens for iconHtml): o = {n (the number of steps), kind, rv, mode}. */
  function tourText(id, o) {
    o = o || {};
    const t = TOUR_TEXT[id];
    if (!t) return null;
    let body = t[1].replace('{n}', String(o.n || tourSteps(o).length));
    if (id === 'aloud') body += ' ' + (TOUR_MODEL_LINE[o.kind] || TOUR_MODEL_LINE.http);
    if (id === 'heart' && o.mode === 'show') body += ' ({next} appears in Hidden and Blind.)';
    if (id === 'mark' && o.rv) body = body.replace('it turns red.', 'it turns red and comes back in Review.');
    return {title: t[0], body};
  }

  const api = {isMistake, sessionRemoveAction, lastOutcome, removeLabel, stateAfterMark, historyAfterMark, markWhen, swipePage,
    pullUp, starterHintAvailable, firstPressPreview, starterHintLines, cueStarterHint,
    bookScroll, bookWindow, bookPageAt, bookSpeed, BOOK_AHEAD, BOOK_AHEAD_MAX, BOOK_STEP, BOOK_KEEP, BOOK_MAX,
    PULL_NEXT_PX, pullNext, swipeVertical, pressOnScrollbar, turnLanding, nextStrip, holdStep, holdToast,
    reviewOn, reviewCounters, reviewCardView, reviewCueKeys, reviewTargetLast, reviewNextState, reviewResultView,
    reviewAutoFinish, reviewAgainText, reviewResultText, reviewFlipText, reviewRegradeNeeded, skipMark, ayahLink, ayahLinkText,
    reviewSpanText, reviewTodayText, REVIEW_DAILY, reviewDaily, reviewNextCardOf, reviewWaitText, cardStopAction, silentReveal, revealToGroup, revealOutside, revealFloor, surahPickWins, hintsRead, hiddenCorrectRefused, sessionReadIt, modeMsg,
    DOUBLE_TAP_MS, POP_DELAY_MS, wordTapStep, contextMistake, doubleTapStep, labelState, historyState, aiNature, plainState,
    settledState,
    startAyah, searchStart, foundText, MIC_TITLE, MIC_OFF_TITLE, SEARCH_OFF_TITLE, micButton, keysLikely, shortcutKey,
    dropKeyHints, iconTokens, iconHtml, micPressAction, searchPlacesView, searchGivesUp, groupDoneText, cardPassText, cardsPassText,
    RECORDINGS_KEEP, recordingsKeepDays, reviewJoinChain,
    DEFAULT_SORT, normalizeSortState, nextSortState, sortProgressRows, progressSurahLabels, progressGaps, learnedPie, daysAgoText,
    statusLabel, summaryVerdict, shownHeard, readingText, insLines, insView, gapAt, wordAt, DRAG_FLICK_MS, DRAG_CLICK_MS, DRAG_MIN_PX, dragInsertAt, shouldFollowCursor, isOutsideTap,
    mergeIndexMap,
    LISTEN_DEFAULT, RECITER_IDS, reciterOptions, clampListenForm, listenBound, listenBounds, listenKeepBounds, listenParams, playsText, listenFormFromTarget, nowPlayingText, linkLicenceFiles, centreLines,
    listenOptionsOn, listenPlayOptions, mulberry32, passShape, marginSteps, passClips, fadeVolume, migrateListenForm,
    mixIndex, passClip, passPlan, clipSrc,
    listenEstimate, formatDuration, listenDurationText,
    modelStep, modelDownloadView, toastMs, readingMs, statsSeriesSince, statsWindowSeries, statsWindowSlope, reviewRowView, snapRepeat, bookMaxW, BOOK_LINE_EM, LINE_EM, reviewSegment, reviewHelpBlocks, adoptsCarSession, startAfterModel, startPlan, wordVisible, modeChangeEffect, levelClass, newLearnedLine, toFixLine, statsTodayLines,
    progressChecks, learnLockReason, progressFresh, progressLines, progressGuide,
    COMPUTE_RETRY_MS, transientError, computeQuietly, computeErrorNote, dayText, averageWindowText, slopeText, finishText, PACE_WINDOWS, normalizePaceWindow, detectionLines,
    paceWindowText, paceLines, averageLines, STATS_LINES, STATS_CHART, statsChartSvg,
    statsPointAt, statsPointText, LISTEN_ON, barMode, modeStopsListen,
    listenRow, listenFollow, speakerButton, reviewButtonView, playingHas,
    listenFormFromPage, listenPreviewTarget, followRangeEnd, inListenRange, listenPanelClose, quarterMark, shakeAction, playsOptions, listenShortcuts, listenRecent, listenRangeName, listenLengthText, listenChipText,
    quickChips, quickChipView,
    versionsText, FITS, FONT_MAX, normalizeFit, nextFit, fitInfo, fitFont, textWidthCap, pinchFont, voiceAction, cueSteps,
    revealedRange, revealIndices, revealScroll, joinsPrevious, writtenGroups, writtenText, groupView,
    confirming, unsaidMistake, placeholderKind, ayahMarkerShown, ayahMarkerText, sessionOutcome, wordState, sessionRevealMsg, barSignals,
    defaultOwnSize, pinchStep, WHEEL_GAP_MS, wheelStep, wheelPixels, sizeToast, CLICK_PEAK,
    LONG_PRESS_MS, LONG_PRESS_SLOP, pressStep, summaryNav, summaryHead, reportToast,
    formatBytes, STORAGE_MAIN, STORAGE_OTHER, storageView, storageConfirmText, storageDoneText,
    EXPORT_KINDS, exportChoices, sharedCopyLine, SHARED_COPY_RECHECK_MS, androidAutoView, AUTO_RECHECK_MS,
    updateView, updateToast, updateConfirm, autoUpdateAfter,
    THRESHOLD_CURVE, THRESHOLD_MIN, THRESHOLD_MAX, thresholdPR, clampThreshold, thresholdLabel,
    TIP_CAP, TIP_VET_CAP, TIP_VET_BASIC_CAP, TIP_GAP_MIN, TIP_RUN_MAX, TIP_DAY_MAX, TIP_DAY_MAX_VET, TIP_COOL_MS, TIP_CHAIN_MS,
    TIP_LIVE_MAX, TIP_LIVE_WAIT_S, TIP_SHOWN_MS, TIP_GRACE_MS, TIP_USES, TIPS, localDay, tipsMigrate, tipsReset, tipUses, tipDue,
    tipPick, tipWakeMs, tipShown, tipUsed, tipClosed, tipSession, tipMs, tipText, tipHtml, tipPlace, tourSteps, tourNext, tourCardSide,
    uiScale, ownSizeStep, TOUR_MODES, tourText};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MeddebLogic = api;
})(typeof window !== 'undefined' ? window : this);
