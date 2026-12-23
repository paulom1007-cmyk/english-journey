const state = {
  data: null,
  units: [],
  grammar: [],
  writingRules: [],
  levelTest: [],
  story: [],
  selectedChapterId: 'ch1',
  levelDraft: {},
  view: 'today',
  selectedUnitId: null,
  unitFilter: { accent: 'ALL', cefr: 'ALL' },
  grammarQuery: '',
  reviewRevealed: false,
  mediaRecorder: null,
  recordedChunks: [],
  recordedUrl: null
};

const todayKey = () => new Date().toISOString().slice(0, 10);

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function save() {
  state.data.days[todayKey()] = 1;
  await window.journeyAPI.saveState(state.data);
  updateBadges();
}

function getDueCards() {
  const today = todayKey();
  const due = [];

  for (const [id, item] of Object.entries(state.data.mistakes || {})) {
    const dueDate = item.dueDate || today;
    if (dueDate <= today) {
      due.push({ key: 'mistake:' + id, type: 'Error Bank', ...item });
    }
  }

  for (const card of state.data.customCards || []) {
    const dueDate = card.dueDate || today;
    if (dueDate <= today) {
      due.push({ key: 'custom:' + card.id, type: card.source || 'Personal Card', ...card });
    }
  }

  return due.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
}

function updateBadges() {
  const doneCount = Object.keys(state.data.completedUnits || {}).length;
  document.getElementById('nav-level-pill').textContent = state.data.level || 'A1';
  document.getElementById('nav-units-pill').textContent = `${doneCount}/${state.units.length}`;
  document.getElementById('nav-review-pill').textContent = String(getDueCards().length);
}

function setView(view, unitId = null) {
  state.view = view;
  if (unitId) state.selectedUnitId = unitId;
  state.reviewRevealed = false;
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  render();
}

function nextRecommendedUnit() {
  const lvl = state.data.level || 'A1';
  return (
    state.units.find((u) => u.cefr === lvl && !state.data.completedUnits[u.id]) ||
    state.units.find((u) => !state.data.completedUnits[u.id]) ||
    state.units[0]
  );
}

function render() {
  const main = document.getElementById('main');
  if (state.view === 'today') return renderToday(main);
  if (state.view === 'units') return state.selectedUnitId ? renderUnitDetail(main) : renderUnits(main);
  if (state.view === 'story') return renderStory(main);
  if (state.view === 'review') return renderReview(main);
  if (state.view === 'level') return renderLevelTest(main);
  if (state.view === 'grammar') return renderGrammar(main);
  if (state.view === 'writing') return renderWriting(main);
  if (state.view === 'speaking') return renderSpeaking(main);
  if (state.view === 'progress') return renderProgress(main);
}

function renderToday(main) {
  const due = getDueCards();
  const nextUnit = nextRecommendedUnit();
  const doneCount = Object.keys(state.data.completedUnits || {}).length;
  const streak = Object.keys(state.data.days || {}).length;
  const today = todayKey();
  const checks = state.data.dailyChecklist[today] || {};
  const hasLevelTest = (state.data.levelHistory || []).length > 0;

  const tasks = [
    { id: 'review', label: `Smart Review (${due.length} due cards · ~5 min)` },
    { id: 'unit', label: `Unit ${nextUnit.code}: ${nextUnit.title} (${nextUnit.cefr} · ${nextUnit.accent} · ~10 min)` },
    { id: 'speaking', label: 'Speaking Lab or Story Club shadowing (~5 min)' },
    { id: 'writing', label: 'Writing Lab: write 3–4 sentences & check offline (~5 min)' }
  ];

  main.innerHTML = `
    <h2>Today's Study Plan</h2>
    <p class="subtitle">100% offline routine · Track: <strong>${esc(state.data.level || 'A1')}</strong> · UK, US, and Indian English audio + FSRS 6.</p>

    ${!hasLevelTest ? `
      <div class="card" style="background:var(--primary-soft);border-color:#c6cff0;">
        <div class="between">
          <div>
            <strong style="color:var(--primary);">New here? Find your starting track (A1, A2, or B1)</strong>
            <div style="font-size:13px;color:var(--muted);">Take the 5-minute offline Level Test to tailor your Learning Path.</div>
          </div>
          <button class="btn primary" id="cta-level-test">Take Level Test</button>
        </div>
      </div>
    ` : ''}

    <div class="grid-3">
      <div class="card">
        <div class="stat-label">Units Completed</div>
        <div class="stat-value">${doneCount} / ${state.units.length}</div>
      </div>
      <div class="card">
        <div class="stat-label">Due for Review</div>
        <div class="stat-value">${due.length}</div>
      </div>
      <div class="card">
        <div class="stat-label">Study Days</div>
        <div class="stat-value">${streak}</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h3>Recommended Next Unit</h3>
        <div class="row" style="margin-bottom:8px;">
          <span class="badge">${esc(nextUnit.cefr)}</span>
          <span class="badge ${esc(nextUnit.accent.toLowerCase())}">${esc(nextUnit.accent)}</span>
        </div>
        <p style="margin:6px 0 4px;font-weight:600;">Unit ${esc(nextUnit.code)} · ${esc(nextUnit.title)}</p>
        <p class="subtitle" style="margin-bottom:14px;">${esc(nextUnit.topic)}</p>
        <div class="row">
          <button class="btn primary" id="open-next-unit">Start Unit ${esc(nextUnit.code)}</button>
          <button class="btn" id="open-due-review">Smart Review (${due.length})</button>
        </div>
      </div>

      <div class="card">
        <h3>Daily Checklist (${esc(today)})</h3>
        ${tasks.map((t) => `
          <label class="checklist-item">
            <input type="checkbox" data-check="${esc(t.id)}" ${checks[t.id] ? 'checked' : ''} />
            <span>${esc(t.label)}</span>
          </label>
        `).join('')}
      </div>
    </div>
  `;

  const cta = document.getElementById('cta-level-test');
  if (cta) cta.onclick = () => setView('level');
  document.getElementById('open-next-unit').onclick = () => setView('units', nextUnit.id);
  document.getElementById('open-due-review').onclick = () => setView('review');
  main.querySelectorAll('input[data-check]').forEach((cb) => {
    cb.onchange = async () => {
      state.data.dailyChecklist[today] = { ...(state.data.dailyChecklist[today] || {}), [cb.dataset.check]: cb.checked };
      await save();
    };
  });
}

function renderUnits(main) {
  const { accent, cefr } = state.unitFilter;
  const filtered = state.units.filter((u) =>
    (accent === 'ALL' || u.accent === accent) &&
    (cefr === 'ALL' || u.cefr === cefr)
  );

  const countBy = (lvl) => {
    const all = state.units.filter((u) => u.cefr === lvl);
    const done = all.filter((u) => state.data.completedUnits[u.id]).length;
    return `${done}/${all.length}`;
  };

  main.innerHTML = `
    <div class="between" style="margin-bottom:14px;">
      <div>
        <h2>Learning Path (45 Original Units · A1 → B1)</h2>
        <p class="subtitle" style="margin-bottom:0;">British (UK), American (US), and Indian (IN) audio tracks organized from Beginner (A1) to Intermediate (B1).</p>
      </div>
      <div class="row">
        <select id="filter-cefr" style="width:auto;">
          <option value="ALL" ${cefr === 'ALL' ? 'selected' : ''}>All Levels (A1–B1)</option>
          <option value="A1" ${cefr === 'A1' ? 'selected' : ''}>A1 Beginner (${countBy('A1')})</option>
          <option value="A2" ${cefr === 'A2' ? 'selected' : ''}>A2 Pre-Intermediate (${countBy('A2')})</option>
          <option value="B1" ${cefr === 'B1' ? 'selected' : ''}>B1 Intermediate (${countBy('B1')})</option>
        </select>
        <select id="filter-accent" style="width:auto;">
          <option value="ALL" ${accent === 'ALL' ? 'selected' : ''}>All Accents</option>
          <option value="UK" ${accent === 'UK' ? 'selected' : ''}>British (UK)</option>
          <option value="US" ${accent === 'US' ? 'selected' : ''}>American (US)</option>
          <option value="IN" ${accent === 'IN' ? 'selected' : ''}>Indian (IN)</option>
        </select>
      </div>
    </div>

    <div class="grid-3">
      ${filtered.map((u) => {
        const isDone = Boolean(state.data.completedUnits[u.id]);
        return `
          <div class="unit-card" data-unit="${esc(u.id)}">
            <div class="between">
              <div class="row" style="gap:6px;">
                <span class="badge">${esc(u.cefr)}</span>
                <span class="badge ${esc(u.accent.toLowerCase())}">${esc(u.accent)}</span>
              </div>
              ${isDone ? '<span class="badge done">Completed</span>' : ''}
            </div>
            <strong>Unit ${esc(u.code)} · ${esc(u.title)}</strong>
            <span style="font-size:12px;color:var(--muted);">${esc(u.topic)}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('filter-cefr').onchange = (e) => { state.unitFilter.cefr = e.target.value; render(); };
  document.getElementById('filter-accent').onchange = (e) => { state.unitFilter.accent = e.target.value; render(); };
  main.querySelectorAll('.unit-card').forEach((card) => {
    card.onclick = () => { state.selectedUnitId = card.dataset.unit; render(); };
  });
}

function renderLevelTest(main) {
  const history = state.data.levelHistory || [];
  const answered = Object.keys(state.levelDraft).length;

  main.innerHTML = `
    <div class="between" style="margin-bottom:14px;">
      <div>
        <h2>Offline Level Test (A1 → B1)</h2>
        <p class="subtitle" style="margin-bottom:0;">15 progressive questions to place you in the right track (A1 Beginner, A2 Pre-Intermediate, or B1 Intermediate).</p>
      </div>
      <span class="badge">Current Track: ${esc(state.data.level || 'A1')}</span>
    </div>

    ${history.length ? `
      <div class="card">
        <h3>Previous Results</h3>
        <div class="row">
          ${history.slice(-4).reverse().map((h) => `<span class="badge">${esc(h.date)}: ${esc(h.level)} (${esc(h.score)}/15)</span>`).join('')}
        </div>
      </div>
    ` : ''}

    <div class="card">
      ${state.levelTest.map((q, idx) => `
        <div style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid var(--border);">
          <div style="font-weight:600;margin-bottom:8px;">${idx + 1}. <span class="badge">${esc(q.cefr)}</span> ${esc(q.prompt)}</div>
          <div class="row">
            ${q.options.map((opt, oi) => `
              <button class="btn ${state.levelDraft[q.id] === oi ? 'primary' : ''}" data-q="${esc(q.id)}" data-o="${oi}">${esc(opt)}</button>
            `).join('')}
          </div>
        </div>
      `).join('')}
      <div class="between">
        <span style="font-size:13px;color:var(--muted);">Answered: ${answered} / ${state.levelTest.length}</span>
        <button class="btn primary" id="finish-level-test">Finish &amp; Set My Track</button>
      </div>
      <div id="level-fb"></div>
    </div>
  `;

  main.querySelectorAll('button[data-q]').forEach((btn) => {
    btn.onclick = () => {
      state.levelDraft[btn.dataset.q] = Number(btn.dataset.o);
      renderLevelTest(main);
    };
  });

  document.getElementById('finish-level-test').onclick = async () => {
    let a1 = 0, a2 = 0, b1 = 0;
    for (const q of state.levelTest) {
      if (state.levelDraft[q.id] === q.answer) {
        if (q.cefr === 'A1') a1++;
        else if (q.cefr === 'A2') a2++;
        else b1++;
      }
    }
    const score = a1 + a2 + b1;
    let level = 'A1';
    if (a1 >= 4 && a2 >= 4) level = 'B1';
    else if (a1 >= 4) level = 'A2';

    state.data.level = level;
    state.data.levelHistory = [...(state.data.levelHistory || []), { date: todayKey(), level, score }];
    state.unitFilter.cefr = level;
    await save();
    document.getElementById('level-fb').innerHTML = `
      <div class="feedback ok">
        <strong>Placement complete: ${esc(level)}</strong> (Score: ${score}/15 · A1: ${a1}/5, A2: ${a2}/5, B1: ${b1}/5).
        Your <strong>Today</strong> plan and <strong>Learning Path</strong> are now tailored to <strong>${esc(level)}</strong>!
      </div>
    `;
  };
}

function renderUnitDetail(main) {
  const u = state.units.find((x) => x.id === state.selectedUnitId);
  if (!u) { state.selectedUnitId = null; return renderUnits(main); }

  const savedListen = state.data.listeningAnswers[u.id];
  const savedFill = state.data.fillAnswers[u.id] || '';
  const isDone = Boolean(state.data.completedUnits[u.id]);

  main.innerHTML = `
    <div class="between" style="margin-bottom:16px;">
      <button class="btn" id="back-units">← All ${state.units.length} Units</button>
      <div class="row">
        <span class="badge">${esc(u.cefr)}</span>
        <span class="badge ${esc(u.accent.toLowerCase())}">${esc(u.accent)} Accent</span>
        ${isDone ? '<span class="badge done">Completed</span>' : ''}
      </div>
    </div>

    <h2>Unit ${esc(u.code)} · ${esc(u.title)}</h2>
    <p class="subtitle">${esc(u.topic)}</p>

    <div class="card">
      <h3>1. Listening Audio</h3>
      <div class="audio-box">
        <audio id="unit-audio" controls src="../${esc(u.audioFile)}"></audio>
        <div class="between">
          <div class="row">
            <span style="font-size:12px;color:var(--muted);">Speed:</span>
            ${[0.75, 0.9, 1.0, 1.2].map((r) => `<button class="btn small speed-btn" data-rate="${r}">${r}x</button>`).join('')}
          </div>
          <button class="btn small" id="toggle-transcript">Show Transcript</button>
        </div>
        <div class="transcript" id="transcript-box" style="display:none;">${esc(u.script)}</div>
      </div>

      <p style="margin:16px 0 10px;font-weight:600;">${esc(u.listeningQuestion)}</p>
      <div id="listen-options">
        ${u.listeningOptions.map((opt, idx) => {
          let cls = 'option-btn';
          if (savedListen !== undefined) {
            if (idx === u.listeningAnswer) cls += ' correct';
            else if (idx === savedListen) cls += ' wrong';
          }
          return `<button class="${cls}" data-opt="${idx}">${esc(opt)}</button>`;
        }).join('')}
      </div>
      <div id="listen-fb"></div>
    </div>

    <div class="card">
      <h3>2. Complete the Sentence</h3>
      <p style="font-size:15px;margin-bottom:10px;">${esc(u.fillPrompt)}</p>
      <div class="row" style="margin-bottom:10px;">
        <input class="input" id="fill-input" style="flex:1;" placeholder="Type your answer..." value="${esc(savedFill)}" />
        <button class="btn primary" id="check-fill">Check</button>
      </div>
      <div class="row" style="margin-bottom:8px;">
        <span style="font-size:12px;color:var(--muted);">Quick choices:</span>
        ${u.fillChoices.map((ch) => `<button class="btn small choice-chip">${esc(ch)}</button>`).join('')}
      </div>
      <div id="fill-fb"></div>
      <div class="feedback info" style="margin-top:12px;">
        <strong>Grammar Focus:</strong> ${esc(u.grammarRule)}
      </div>
    </div>

    <div class="card">
      <h3>3. Oral Practice (Self-Assessment)</h3>
      <p style="margin:0 0 6px;"><strong>Prompt:</strong> ${esc(u.speakingPrompt)}</p>
      <p class="subtitle" style="margin-bottom:12px;">Starter: <em>${esc(u.speakingStarter)}</em></p>
      <div class="row">
        <button class="btn" id="rec-btn">Record Voice</button>
        <button class="btn ok" id="mark-complete">${isDone ? 'Completed ✓' : 'Mark Unit Complete'}</button>
      </div>
      <div id="rec-area" style="margin-top:10px;"></div>
    </div>
  `;

  document.getElementById('back-units').onclick = () => { state.selectedUnitId = null; render(); };

  const audio = document.getElementById('unit-audio');
  main.querySelectorAll('.speed-btn').forEach((b) => {
    b.onclick = () => { audio.playbackRate = Number(b.dataset.rate); };
  });

  const tBox = document.getElementById('transcript-box');
  document.getElementById('toggle-transcript').onclick = (e) => {
    const hidden = tBox.style.display === 'none';
    tBox.style.display = hidden ? 'block' : 'none';
    e.target.textContent = hidden ? 'Hide Transcript' : 'Show Transcript';
  };

  main.querySelectorAll('.option-btn').forEach((btn) => {
    btn.onclick = async () => {
      const idx = Number(btn.dataset.opt);
      state.data.listeningAnswers[u.id] = idx;
      if (idx !== u.listeningAnswer) {
        state.data.mistakes[`listen_${u.id}`] = {
          front: `[Listening · Unit ${u.code}] ${u.listeningQuestion}`,
          back: u.listeningOptions[u.listeningAnswer],
          note: u.script,
          dueDate: todayKey()
        };
      }
      await save();
      render();
    };
  });

  const fillInput = document.getElementById('fill-input');
  main.querySelectorAll('.choice-chip').forEach((chip) => {
    chip.onclick = () => { fillInput.value = chip.textContent; };
  });

  document.getElementById('check-fill').onclick = async () => {
    const val = fillInput.value.trim();
    state.data.fillAnswers[u.id] = val;
    const ok = val.toLowerCase() === u.fillAnswer.toLowerCase();
    const fb = document.getElementById('fill-fb');
    if (ok) {
      fb.innerHTML = `<div class="feedback ok">Correct! "${esc(u.fillAnswer)}"</div>`;
    } else {
      fb.innerHTML = `<div class="feedback err">Not quite. Expected: <strong>${esc(u.fillAnswer)}</strong>. Added to Smart Review.</div>`;
      state.data.mistakes[`fill_${u.id}`] = {
        front: `[Complete · Unit ${u.code}] ${u.fillPrompt}`,
        back: u.fillAnswer,
        note: u.grammarRule,
        dueDate: todayKey()
      };
    }
    await save();
  };

  document.getElementById('mark-complete').onclick = async () => {
    state.data.completedUnits[u.id] = todayKey();
    await save();
    render();
  };

  setupRecorderButton(document.getElementById('rec-btn'), document.getElementById('rec-area'));
}

function setupRecorderButton(btn, container) {
  let recording = false;
  btn.onclick = async () => {
    if (!recording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        state.recordedChunks = [];
        state.mediaRecorder = new MediaRecorder(stream);
        state.mediaRecorder.ondataavailable = (e) => { if (e.data.size) state.recordedChunks.push(e.data); };
        state.mediaRecorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(state.recordedChunks, { type: 'audio/webm' });
          if (state.recordedUrl) URL.revokeObjectURL(state.recordedUrl);
          state.recordedUrl = URL.createObjectURL(blob);
          container.innerHTML = `<audio controls src="${state.recordedUrl}"></audio>`;
        };
        state.mediaRecorder.start();
        recording = true;
        btn.textContent = 'Stop Recording';
        btn.classList.add('err');
      } catch (err) {
        container.innerHTML = `<div class="feedback err">Microphone unavailable: ${esc(err.message)}</div>`;
      }
    } else {
      state.mediaRecorder?.stop();
      recording = false;
      btn.textContent = 'Record Again';
      btn.classList.remove('err');
    }
  };
}

function renderReview(main) {
  const due = getDueCards();
  const current = due[0];

  main.innerHTML = `
    <div class="between" style="margin-bottom:14px;">
      <div>
        <h2>Smart Review (FSRS 6)</h2>
        <p class="subtitle" style="margin-bottom:0;">Adaptive spaced repetition for your Error Bank and personal flashcards.</p>
      </div>
      <span class="badge">${due.length} due today</span>
    </div>

    ${current ? `
      <div class="card">
        <span class="badge">${esc(current.type)}</span>
        <h3 style="margin-top:12px;">${esc(current.front)}</h3>
        ${state.reviewRevealed ? `
          <div class="feedback ok" style="margin:14px 0;">
            <strong>Answer:</strong> ${esc(current.back)}
            ${current.note ? `<div style="margin-top:6px;color:var(--ink);">${esc(current.note)}</div>` : ''}
          </div>
          <div class="row">
            <button class="btn err" data-grade="0">Again</button>
            <button class="btn warn" data-grade="1">Hard</button>
            <button class="btn primary" data-grade="2">Good</button>
            <button class="btn ok" data-grade="3">Easy</button>
          </div>
        ` : `
          <button class="btn primary" id="reveal-btn" style="margin-top:12px;">Show Answer</button>
        `}
      </div>
    ` : `
      <div class="card">
        <h3>All caught up!</h3>
        <p class="subtitle" style="margin-bottom:0;">No cards due right now. Complete units or add personal vocabulary cards below.</p>
      </div>
    `}

    <div class="card">
      <h3>Add Personal Flashcard</h3>
      <div class="grid-2">
        <input class="input" id="card-front" placeholder="Front (word, expression, or prompt)" />
        <input class="input" id="card-back" placeholder="Back (meaning or answer)" />
      </div>
      <input class="input" id="card-note" placeholder="Optional example sentence" style="margin-top:10px;" />
      <button class="btn primary" id="add-card-btn" style="margin-top:10px;">Save Card to FSRS</button>
    </div>
  `;

  const rev = document.getElementById('reveal-btn');
  if (rev) rev.onclick = () => { state.reviewRevealed = true; render(); };

  main.querySelectorAll('button[data-grade]').forEach((btn) => {
    btn.onclick = async () => {
      const grade = Number(btn.dataset.grade);
      const prevFsrs = state.data.fsrsCards[current.key] || null;
      const { card, dueDate } = await window.journeyAPI.fsrsRate(prevFsrs, grade);
      state.data.fsrsCards[current.key] = card;

      if (current.key.startsWith('mistake:')) {
        const id = current.key.slice('mistake:'.length);
        state.data.mistakes[id].dueDate = dueDate;
      } else if (current.key.startsWith('custom:')) {
        const id = current.key.slice('custom:'.length);
        const found = state.data.customCards.find((c) => c.id === id);
        if (found) found.dueDate = dueDate;
      }
      state.reviewRevealed = false;
      await save();
      render();
    };
  });

  document.getElementById('add-card-btn').onclick = async () => {
    const front = document.getElementById('card-front').value.trim();
    const back = document.getElementById('card-back').value.trim();
    const note = document.getElementById('card-note').value.trim();
    if (!front || !back) return;
    state.data.customCards.push({
      id: 'c_' + Date.now(),
      front,
      back,
      note,
      source: 'Personal Card',
      dueDate: todayKey()
    });
    await save();
    render();
  };
}

function renderStory(main) {
  const ch = state.story.find((c) => c.id === state.selectedChapterId) || state.story[0];
  let highlighted = esc(ch.text);
  ch.glossary.forEach((g, idx) => {
    const safeTerm = esc(g.term);
    const rx = new RegExp(`(${safeTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
    highlighted = highlighted.replace(
      rx,
      `<mark class="story-mark" data-g="${idx}" style="background:var(--primary-soft);color:var(--primary);padding:1px 5px;border-radius:5px;cursor:pointer;font-weight:600;">$1</mark>`
    );
  });

  const storyAnswers = state.data.storyAnswers || {};

  main.innerHTML = `
    <div class="between" style="margin-bottom:14px;">
      <div>
        <h2>Story · The Conversation Club</h2>
        <p class="subtitle" style="margin-bottom:0;">4 interactive chapters. Click highlighted phrases to explore meaning and save them to Smart Review.</p>
      </div>
      <div class="row">
        ${state.story.map((c) => `<button class="btn ${c.id === ch.id ? 'primary' : ''}" data-ch="${esc(c.id)}">Ch ${c.number}</button>`).join('')}
      </div>
    </div>

    <div class="card">
      <h3>Chapter ${ch.number} · ${esc(ch.title)}</h3>
      <div class="audio-box" style="margin-bottom:14px;">
        <audio id="story-audio" controls src="../${esc(ch.audioFile)}"></audio>
        <div class="row">
          <span style="font-size:12px;color:var(--muted);">Speed:</span>
          ${[0.75, 0.9, 1.0, 1.15].map((r) => `<button class="btn small story-rate" data-rate="${r}">${r}x</button>`).join('')}
        </div>
      </div>
      <p style="font-size:16px;line-height:1.75;margin:0 0 12px;">${highlighted}</p>
      <div id="story-glossary-box"></div>
    </div>

    <div class="card">
      <h3>Chapter Comprehension</h3>
      ${ch.questions.map((q, qi) => {
        const key = `${ch.id}_${qi}`;
        const saved = storyAnswers[key];
        return `
          <div style="margin-bottom:14px;">
            <p style="font-weight:600;margin:0 0 8px;">${qi + 1}. ${esc(q.prompt)}</p>
            ${q.options.map((opt, oi) => {
              let cls = 'option-btn story-opt';
              if (saved !== undefined) {
                if (oi === q.answer) cls += ' correct';
                else if (oi === saved) cls += ' wrong';
              }
              return `<button class="${cls}" data-qi="${qi}" data-oi="${oi}">${esc(opt)}</button>`;
            }).join('')}
          </div>
        `;
      }).join('')}
    </div>

    <div class="card">
      <h3>Speaking / Reflection</h3>
      <p style="margin:0 0 10px;">${esc(ch.prompt)}</p>
      <button class="btn primary" id="story-rec-btn">Record Your Answer</button>
      <div id="story-rec-area" style="margin-top:10px;"></div>
    </div>
  `;

  main.querySelectorAll('button[data-ch]').forEach((b) => {
    b.onclick = () => { state.selectedChapterId = b.dataset.ch; render(); };
  });

  const audio = document.getElementById('story-audio');
  main.querySelectorAll('.story-rate').forEach((b) => {
    b.onclick = () => { audio.playbackRate = Number(b.dataset.rate); };
  });

  main.querySelectorAll('.story-mark').forEach((el) => {
    el.onclick = () => {
      const g = ch.glossary[Number(el.dataset.g)];
      const box = document.getElementById('story-glossary-box');
      box.innerHTML = `
        <div class="feedback info">
          <div><strong>${esc(g.term)}</strong> — ${esc(g.meaning)}</div>
          <div style="margin:4px 0 8px;"><em>"${esc(g.example)}"</em></div>
          <button class="btn small primary" id="save-story-phrase">Save to Smart Review</button>
        </div>
      `;
      document.getElementById('save-story-phrase').onclick = async (e) => {
        state.data.customCards.push({
          id: `story_${ch.id}_${Date.now()}`,
          front: `[Story Ch ${ch.number}] ${g.term}`,
          back: g.meaning,
          note: g.example,
          source: 'Story Club',
          dueDate: todayKey()
        });
        await save();
        e.target.textContent = 'Saved ✓';
        e.target.disabled = true;
      };
    };
  });

  main.querySelectorAll('.story-opt').forEach((btn) => {
    btn.onclick = async () => {
      const qi = Number(btn.dataset.qi);
      const oi = Number(btn.dataset.oi);
      const q = ch.questions[qi];
      state.data.storyAnswers = { ...(state.data.storyAnswers || {}), [`${ch.id}_${qi}`]: oi };
      if (oi !== q.answer) {
        state.data.mistakes[`story_${ch.id}_${qi}`] = {
          front: `[Story Ch ${ch.number}] ${q.prompt}`,
          back: q.options[q.answer],
          note: ch.title,
          dueDate: todayKey()
        };
      }
      await save();
      render();
    };
  });

  setupRecorderButton(document.getElementById('story-rec-btn'), document.getElementById('story-rec-area'));
}

function renderGrammar(main) {
  main.innerHTML = `
    <h2>Grammar Guide</h2>
    <p class="subtitle">16 offline reference cards linked directly to the Learning Path units.</p>
    <input class="input" id="grammar-search" placeholder="Search topic (e.g., do, would, passive, for/since, phrasal)..." value="${esc(state.grammarQuery)}" style="margin-bottom:16px;" />
    <div id="grammar-list"></div>
  `;

  const renderList = () => {
    const q = state.grammarQuery.trim().toLowerCase();
    const items = state.grammar.filter((g) =>
      !q ||
      g.title.toLowerCase().includes(q) ||
      g.summary.toLowerCase().includes(q) ||
      g.tags.some((t) => t.toLowerCase().includes(q))
    );
    const list = document.getElementById('grammar-list');
    list.innerHTML = items.length ? items.map((g) => `
      <div class="card">
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.summary)}</p>
        <ul>${g.examples.map((ex) => `<li><em>${esc(ex)}</em></li>`).join('')}</ul>
        <div class="feedback info" style="margin-bottom:10px;"><strong>Watch out:</strong> ${esc(g.watchOut)}</div>
        <div class="row">
          ${g.unitIds.map((uid) => {
            const u = state.units.find((x) => x.id === uid);
            return u ? `<button class="btn small jump-unit" data-unit="${esc(uid)}">Practice Unit ${esc(u.code)}</button>` : '';
          }).join('')}
        </div>
      </div>
    `).join('') : '<div class="card"><p class="subtitle" style="margin:0;">No grammar cards match your search.</p></div>';

    list.querySelectorAll('.jump-unit').forEach((btn) => {
      btn.onclick = () => setView('units', btn.dataset.unit);
    });
  };

  renderList();
  document.getElementById('grammar-search').oninput = (e) => {
    state.grammarQuery = e.target.value;
    renderList();
  };
}

function renderWriting(main) {
  const draft = state.data.writingDrafts.main || '';
  main.innerHTML = `
    <h2>Writing Lab</h2>
    <p class="subtitle">Write short paragraphs offline, check against targeted grammar rules, and save fixes to Smart Review.</p>

    <div class="card">
      <textarea id="writing-text" placeholder="Write 3–5 sentences in English (e.g., about your week, a past trip, or an imaginary plan)...">${esc(draft)}</textarea>
      <div class="row" style="margin-top:12px;">
        <button class="btn primary" id="check-writing">Check Offline</button>
        <button class="btn" id="save-draft">Save Draft</button>
      </div>
      <div id="writing-results" style="margin-top:14px;"></div>
    </div>
  `;

  const area = document.getElementById('writing-text');
  document.getElementById('save-draft').onclick = async () => {
    state.data.writingDrafts.main = area.value;
    await save();
    document.getElementById('writing-results').innerHTML = '<div class="feedback ok">Draft saved locally.</div>';
  };

  document.getElementById('check-writing').onclick = async () => {
    const text = area.value;
    state.data.writingDrafts.main = text;
    await save();
    const matches = [];
    for (const rule of state.writingRules) {
      const rx = new RegExp(rule.pattern, 'i');
      const m = text.match(rx);
      if (m) {
        const found = m[0];
        const suggested = found.replace(rx, rule.fix);
        matches.push({ found, fix: suggested, rule: rule.rule, exercise: rule.exercise });
      }
    }
    const res = document.getElementById('writing-results');
    if (!matches.length) {
      res.innerHTML = '<div class="feedback ok">No targeted rule issues detected! Read it aloud to check flow and punctuation.</div>';
      return;
    }
    res.innerHTML = matches.map((m, idx) => `
      <div class="card" style="margin-bottom:10px;background:var(--warn-bg);border-color:#f3d2a2;">
        <div><strong>Found:</strong> "${esc(m.found)}" → <strong>Suggested:</strong> "${esc(m.fix)}"</div>
        <div style="font-size:13px;margin:4px 0 8px;">${esc(m.rule)}</div>
        <button class="btn small primary add-writing-card" data-idx="${idx}">Add to Smart Review</button>
      </div>
    `).join('');

    res.querySelectorAll('.add-writing-card').forEach((btn) => {
      btn.onclick = async () => {
        const m = matches[Number(btn.dataset.idx)];
        state.data.customCards.push({
          id: 'w_' + Date.now() + '_' + btn.dataset.idx,
          front: m.exercise,
          back: m.fix,
          note: m.rule,
          source: 'Writing Lab',
          dueDate: todayKey()
        });
        await save();
        btn.textContent = 'Added ✓';
        btn.disabled = true;
      };
    });
  };
}

function renderSpeaking(main) {
  const u = state.units.find((x) => x.id === (state.selectedUnitId || state.units[0].id)) || state.units[0];
  main.innerHTML = `
    <h2>Speaking Lab</h2>
    <p class="subtitle">Shadow UK, US, and Indian tracks at your own pace, record locally, and self-assess.</p>

    <div class="card">
      <label style="font-size:13px;font-weight:600;display:block;margin-bottom:6px;">Choose an audio track:</label>
      <select id="speaking-select">
        ${state.units.map((x) => `<option value="${esc(x.id)}" ${x.id === u.id ? 'selected' : ''}>${esc(x.cefr)} · Unit ${esc(x.code)} (${esc(x.accent)}) · ${esc(x.title)}</option>`).join('')}
      </select>

      <div class="audio-box" style="margin-top:14px;">
        <audio id="speak-audio" controls src="../${esc(u.audioFile)}"></audio>
        <div class="row">
          <span style="font-size:12px;color:var(--muted);">Speed:</span>
          ${[0.75, 0.85, 1.0, 1.15].map((r) => `<button class="btn small spk-rate" data-rate="${r}">${r}x</button>`).join('')}
        </div>
        <div class="transcript">${esc(u.script)}</div>
      </div>

      <p style="margin:14px 0 8px;"><strong>Speaking Challenge:</strong> ${esc(u.speakingPrompt)}</p>
      <div class="row">
        <button class="btn primary" id="spk-rec-btn">Record Your Voice</button>
      </div>
      <div id="spk-rec-area" style="margin-top:10px;"></div>
    </div>
  `;

  document.getElementById('speaking-select').onchange = (e) => {
    state.selectedUnitId = e.target.value;
    render();
  };
  const audio = document.getElementById('speak-audio');
  main.querySelectorAll('.spk-rate').forEach((b) => {
    b.onclick = () => { audio.playbackRate = Number(b.dataset.rate); };
  });
  setupRecorderButton(document.getElementById('spk-rec-btn'), document.getElementById('spk-rec-area'));
}

async function renderProgress(main) {
  const info = await window.journeyAPI.appInfo();
  const doneCount = Object.keys(state.data.completedUnits || {}).length;
  const totalCards = Object.keys(state.data.mistakes || {}).length + (state.data.customCards || []).length;

  main.innerHTML = `
    <h2>Progress &amp; Local Backup</h2>
    <p class="subtitle">All study data stays on your computer. Export JSON backups anytime to move between Windows and macOS.</p>

    <div class="grid-3">
      <div class="card">
        <div class="stat-label">Completed Units</div>
        <div class="stat-value">${doneCount} / ${state.units.length}</div>
      </div>
      <div class="card">
        <div class="stat-label">FSRS Cards</div>
        <div class="stat-value">${totalCards}</div>
      </div>
      <div class="card">
        <div class="stat-label">Study Days</div>
        <div class="stat-value">${Object.keys(state.data.days || {}).length}</div>
      </div>
    </div>

    <div class="card">
      <h3>Backup &amp; Restore</h3>
      <div class="row">
        <button class="btn primary" id="export-btn">Export Progress JSON</button>
        <button class="btn" id="import-btn">Import Progress JSON</button>
      </div>
      <div id="backup-fb" style="margin-top:10px;"></div>
    </div>

    <div class="card">
      <h3>App Info</h3>
      <p style="font-size:13px;margin:4px 0;"><strong>Version:</strong> ${esc(info.version)}</p>
      <p style="font-size:13px;margin:4px 0;"><strong>Platform:</strong> ${esc(info.platform)}</p>
      <p style="font-size:13px;margin:4px 0;word-break:break-all;"><strong>Local data file:</strong> <code>${esc(info.dataPath)}</code></p>
    </div>
  `;

  document.getElementById('export-btn').onclick = async () => {
    const res = await window.journeyAPI.exportProgress(state.data);
    if (res.ok) document.getElementById('backup-fb').innerHTML = `<div class="feedback ok">Backup saved to ${esc(res.filePath)}</div>`;
  };

  document.getElementById('import-btn').onclick = async () => {
    const res = await window.journeyAPI.importProgress();
    if (res.ok) {
      state.data = res.state;
      updateBadges();
      document.getElementById('backup-fb').innerHTML = '<div class="feedback ok">Backup restored successfully!</div>';
      renderProgress(main);
    } else if (!res.canceled) {
      document.getElementById('backup-fb').innerHTML = `<div class="feedback err">Import failed: ${esc(res.error)}</div>`;
    }
  };
}

async function init() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.onclick = () => {
      state.selectedUnitId = null;
      setView(btn.dataset.view);
    };
  });

  const [data, a1Units, packUnits, grammar, writingRules, levelTest, story] = await Promise.all([
    window.journeyAPI.loadState(),
    window.journeyAPI.loadContent('a1_units.json'),
    window.journeyAPI.loadContent('practice_pack.json'),
    window.journeyAPI.loadContent('grammar_guide.json'),
    window.journeyAPI.loadContent('writing_rules.json'),
    window.journeyAPI.loadContent('level_test.json'),
    window.journeyAPI.loadContent('story_club.json')
  ]);

  const normalizedPack = packUnits.map((u) => ({
    ...u,
    cefr: u.cefr || (u.level === 'Pre-Intermediate' ? 'A2' : 'B1')
  }));

  state.data = data;
  state.units = [...a1Units, ...normalizedPack];
  state.grammar = grammar;
  state.writingRules = writingRules;
  state.levelTest = levelTest;
  state.story = story;
  updateBadges();
  render();
}

init();
