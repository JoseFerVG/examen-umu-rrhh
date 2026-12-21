(() => {
  const EXAMS = window.PSICO_EXAMS;
  const BANK_PSICO = window.PSICO_BANK || [];

  const STORAGE_MISTAKES = "umu_psico_mistakes_v1";
  const STORAGE_STUDENT = "umu_psico_student_v1";
  const STORAGE_SESSION = "umu_psico_session_v1";
  const STORAGE_HISTORY = "umu_psico_history_v1";

  const defaultSession = {
    activeTab: "wuolah-31", // 'enero-2025' | 'junio-2024' | 'banco-179' | 'aleatorio-20' | 'falladas'
    mode: "estudio", // 'estudio' | 'examen'
    view: "tarjeta", // 'tarjeta' | 'lista'
    currentIndex: 0,
    answers: {},
    submitted: false,
    streak: 0,
    randomPool: [], // array of question numbers (1..179)
  };

  const state = {
    ...loadSession(),
    mistakes: loadMistakes(),
    history: loadHistory(),
    viewingHistoryId: null,
  };

  // DOM refs
  const questionsListEl = document.getElementById("questions-list");
  const navStripEl = document.getElementById("nav-strip");
  const navStripToolsEl = document.getElementById("nav-strip-tools");
  const btnToggleMapEl = document.getElementById("btn-toggle-map");
  const jumpInputEl = document.getElementById("jump-input");
  const questionDotsEl = document.getElementById("question-dots");
  const cardNavEl = document.getElementById("card-nav");
  const cardCounterEl = document.getElementById("card-counter");
  const btnPrevEl = document.getElementById("btn-prev");
  const btnNextEl = document.getElementById("btn-next");
  const sheetSubtitleEl = document.getElementById("sheet-subtitle");
  const studioPillEl = document.getElementById("studio-pill");
  const statAnsweredEl = document.getElementById("stat-answered");
  const statCorrectEl = document.getElementById("stat-correct");
  const statWrongEl = document.getElementById("stat-wrong");
  const statStreakEl = document.getElementById("stat-streak");
  const coachGradeEl = document.getElementById("coach-grade");
  const coachAccuracyPillEl = document.getElementById("coach-accuracy-pill");
  const coachMessageEl = document.getElementById("coach-message");
  const progressFillEl = document.getElementById("progress-fill");
  const examSubmitBarEl = document.getElementById("exam-submit-bar");
  const btnSubmitExamEl = document.getElementById("btn-submit-exam");
  const summaryCardEl = document.getElementById("summary-card");
  const summaryTitleEl = document.getElementById("summary-title");
  const summaryGradeEl = document.getElementById("summary-grade");
  const summaryDetailEl = document.getElementById("summary-detail");
  const btnReviewMistakesEl = document.getElementById("btn-review-mistakes");
  const btnRetryExamEl = document.getElementById("btn-retry-exam");
  const btnMistakesTabEl = document.getElementById("btn-mistakes");
  const mistakesCountEl = document.getElementById("mistakes-count");
  const studentNameEl = document.getElementById("student-name");
  const avatarEl = document.getElementById("nb-avatar");
  const btnNewRandomEl = document.getElementById("btn-new-random");
  const historyListEl = document.getElementById("history-list");
  const btnClearHistoryEl = document.getElementById("btn-clear-history");
  const historyBannerEl = document.getElementById("history-banner");
  const historyBannerInfoEl = document.getElementById("history-banner-info");
  const btnExitHistoryEl = document.getElementById("btn-exit-history");
  const savedPillEl = document.getElementById("saved-pill");

  function safeParse(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      flashSavedIndicator();
    } catch {
      // ignore storage quota errors
    }
  }

  let saveFlashTimer = null;
  function flashSavedIndicator() {
    if (!savedPillEl) return;
    savedPillEl.textContent = "✓ Guardado";
    clearTimeout(saveFlashTimer);
    saveFlashTimer = setTimeout(() => {
      savedPillEl.textContent = "✓ Guardado local";
    }, 900);
  }

  function loadSession() {
    const saved = safeParse(STORAGE_SESSION, null);
    if (!saved || typeof saved !== "object") return { ...defaultSession };
    const validTabs = ["wuolah-31", "pto-1", "pto-2", "pto-3", "pto-4", "tema-1-2", "tema-3", "tema-4", "banco-237", "aleatorio-40", "consejos", "falladas"];
    const mappedTab = (saved.activeTab === "banco-206" || saved.activeTab === "banco-231") ? "banco-237" : saved.activeTab;
    const activeTab = validTabs.includes(mappedTab) ? mappedTab : "wuolah-31";
    return {
      ...defaultSession,
      ...saved,
      activeTab,
      answers: saved.answers && typeof saved.answers === "object" ? saved.answers : {},
      randomPool: Array.isArray(saved.randomPool) ? saved.randomPool : [],
    };
  }

  function saveSession() {
    safeSet(STORAGE_SESSION, {
      activeTab: state.activeTab,
      mode: state.mode,
      view: state.view,
      currentIndex: state.currentIndex,
      answers: state.answers,
      submitted: state.submitted,
      streak: state.streak,
      randomPool: state.randomPool,
    });
  }

  function loadMistakes() {
    const arr = safeParse(STORAGE_MISTAKES, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveMistakes() {
    safeSet(STORAGE_MISTAKES, state.mistakes);
    updateMistakesBadge();
  }

  function loadHistory() {
    const arr = safeParse(STORAGE_HISTORY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function saveHistory() {
    safeSet(STORAGE_HISTORY, state.history);
    renderHistoryList();
  }

  function addMistake(key) {
    if (!state.mistakes.includes(key)) {
      state.mistakes.push(key);
      saveMistakes();
    }
  }

  function removeMistake(key) {
    const idx = state.mistakes.indexOf(key);
    if (idx !== -1) {
      state.mistakes.splice(idx, 1);
      saveMistakes();
    }
  }

  function updateMistakesBadge() {
    const count = state.mistakes.length;
    mistakesCountEl.textContent = String(count);
    btnMistakesTabEl.hidden = count === 0 && state.activeTab !== "falladas";
  }

  function loadStudentInfo() {
    const data = safeParse(STORAGE_STUDENT, {});
    if (data.name) {
      studentNameEl.value = data.name;
      updateAvatar(data.name);
    }
  }

  function updateAvatar(name) {
    const clean = (name || "").trim();
    avatarEl.textContent = clean ? clean[0].toUpperCase() : "R";
  }

  function saveStudentInfo() {
    updateAvatar(studentNameEl.value);
    safeSet(STORAGE_STUDENT, { name: studentNameEl.value });
  }

  function qKey(examId, number) {
    return `${examId}::${number}`;
  }

  function buildQuestionMap() {
    const map = {};
    Object.values(EXAMS).forEach((exam) => {
      if (!exam || !Array.isArray(exam.questions)) return;
      exam.questions.forEach((q) => {
        const key = qKey(exam.id, q.number);
        map[key] = { ...q, examId: exam.id, examShort: exam.shortTitle, key };
      });
    });
    BANK_PSICO.forEach((q) => {
      const key = qKey("banco-237", q.number);
      map[key] = { ...q, examId: "banco-237", examShort: "Banco 237", key };
      // Compatibilidad con claves antiguas del historial
      ["banco-231", "banco-206"].forEach((oldId) => {
        const legacyKey = qKey(oldId, q.number);
        if (!map[legacyKey]) {
          map[legacyKey] = { ...q, examId: "banco-237", examShort: "Banco 237", key: legacyKey };
        }
      });
    });
    return map;
  }

  function ensureRandomPool() {
    if (BANK_PSICO.length === 0) return [];
    if (state.randomPool.length === 40) return state.randomPool;
    return generateNewRandomPool();
  }

  function generateNewRandomPool() {
    const nums = BANK_PSICO.map((q) => q.number);
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }
    state.randomPool = nums.slice(0, Math.min(40, nums.length));
    saveSession();
    return state.randomPool;
  }

  function getActiveQuestions() {
    if (state.viewingHistoryId) {
      const item = state.history.find((h) => h.id === state.viewingHistoryId);
      if (item) {
        const map = buildQuestionMap();
        return (item.questionKeys || []).map((k) => map[k]).filter(Boolean);
      }
    }

    if (EXAMS[state.activeTab]) {
      const exam = EXAMS[state.activeTab];
      return exam.questions.map((q) => ({
        ...q,
        examId: exam.id,
        examShort: exam.shortTitle,
        key: qKey(exam.id, q.number),
      }));
    }

    if (state.activeTab === "banco-237") {
      return BANK_PSICO.map((q) => ({
        ...q,
        examId: "banco-237",
        examShort: "Banco 237",
        key: qKey("banco-237", q.number),
      }));
    }

    if (state.activeTab === "aleatorio-40") {
      const pool = ensureRandomPool();
      const byNum = new Map(BANK_PSICO.map((q) => [q.number, q]));
      return pool
        .map((n) => byNum.get(n))
        .filter(Boolean)
        .map((q) => ({
          ...q,
          examId: "aleatorio-40",
          examShort: `Banco #${q.number}`,
          key: qKey("banco-237", q.number),
        }));
    }

    if (state.activeTab === "consejos") {
      return [];
    }

    if (state.activeTab === "falladas") {
      const map = buildQuestionMap();
      return state.mistakes.map((k) => map[k]).filter(Boolean);
    }

    // Fallback seguro si llega un tabId desconocido
    state.activeTab = "wuolah-31";
    const exam = EXAMS["wuolah-31"];
    return exam.questions.map((q) => ({
      ...q,
      examId: exam.id,
      examShort: exam.shortTitle,
      key: qKey(exam.id, q.number),
    }));
  }

  function getActiveTitle(tabId = state.activeTab) {
    if (tabId === "wuolah-31") return EXAMS["wuolah-31"].title;
    if (EXAMS[tabId]) return EXAMS[tabId].title;
    if (tabId === "banco-237") return "Banco completo (237 preguntas)";
    if (tabId === "aleatorio-40") return "Test aleatorio (40 preguntas del banco)";
    if (tabId === "consejos") return "Consejos y claves de Psicología del Trabajo";
    return "Repaso de preguntas falladas";
  }

  function getShortTitle(tabId = state.activeTab) {
    if (tabId === "wuolah-31") return "Test Wuolah";
    if (EXAMS[tabId]) return EXAMS[tabId].shortTitle;
    if (tabId === "banco-237") return "Banco 237 preg.";
    if (tabId === "aleatorio-40") return "Test aleatorio (40)";
    if (tabId === "consejos") return "Consejos y Sesgos";
    return "Repaso falladas";
  }

  function syncToolbarState() {
    document.querySelectorAll(".nb-source-card").forEach((btn) => {
      const isActive = !state.viewingHistoryId && btn.dataset.exam === state.activeTab;
      btn.classList.toggle("active", isActive);
      if (isActive && window.innerWidth <= 920) {
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === state.view);
    });
    btnNewRandomEl.hidden = Boolean(state.viewingHistoryId) || state.activeTab !== "aleatorio-40";
  }

  function renderTipsSection() {
    questionsListEl.innerHTML = `
      <div class="nb-tips-grid">
        <article class="nb-tip-card is-wide">
          <span class="nb-tip-kicker">Resumen de Psicología del Trabajo y las Organizaciones · UMU</span>
          <h3>Claves y trampas habituales del test</h3>
          <p>En estas 30 preguntas (numeradas 1–31 en el documento de Wuolah) se repiten varios bloques conceptuales muy fáciles de confundir si no se distinguen bien:</p>
          <div class="nb-stat-pills">
            <span class="nb-stat-pill">3 opciones por pregunta (a / b / c)</span>
            <span class="nb-stat-pill">Pregunta 16: opción a) cortada en captura (correcta: c)</span>
            <span class="nb-stat-pill">Salto 29 → 31 en el documento original</span>
          </div>
          <ul style="margin-top:0.75rem;">
            <li><strong>Variable Independiente (VI) vs Dependiente (VD):</strong> la VI es la causa que manipulas/estudias (ej. temperatura) y la VD es el efecto que mides (ej. rendimiento laboral).</li>
            <li><strong>Áreas de la disciplina:</strong> <em>Psicología del Trabajo</em> (tareas, diseño, estrés, acoso); <em>de las Organizaciones</em> (clima, liderazgo, toma de decisiones); <em>de los RRHH</em> (selección, formación, salarios).</li>
            <li><strong>Motivación vs Aprendizaje vs Inteligencia:</strong> Maslow y Herzberg = <em>Motivación</em>; Pávlov (Reflexología), Skinner (Conductismo) y Bandura = <em>Aprendizaje</em>; Gardner (Inteligencias Múltiples) y Goleman (Inteligencia Emocional) = <em>Inteligencia</em>.</li>
          </ul>
        </article>

        <article class="nb-tip-card">
          <span class="nb-tip-kicker">Motivación, Personalidad y Grupos</span>
          <h3>Esquema rápido para no dudar</h3>
          <ul>
            <li><strong>Maslow:</strong> 1. Fisiológicas → 2. Seguridad → 3. Sociales → 4. Estima → 5. Autorrealización.</li>
            <li><strong>Herzberg:</strong> <em>Higiénicos</em> (salario, horario, condiciones; evitan insatisfacción) vs <em>Motivantes</em> (logro, reconocimiento, el trabajo en sí).</li>
            <li><strong>Cattell:</strong> 16 rasgos de personalidad (16PF). <strong>Locus de control externo:</strong> culpar a factores externos/ambientales.</li>
            <li><strong>Influencia social:</strong> <em>Normativa</em> (necesidad de agradar/aceptación) vs <em>Informativa</em> (buscar información correcta).</li>
            <li><strong>Grupos por autonomía:</strong> dirigidos, semiautónomos y autónomos (no confundir con formales/informales o permanentes/temporales).</li>
          </ul>
        </article>

        <article class="nb-tip-card">
          <span class="nb-tip-kicker">Estrés, Karasek, Mobbing y Burnout</span>
          <h3>Bloque de Riesgos Psicosociales</h3>
          <ul>
            <li><strong>Modelo de Karasek:</strong> 2×2 = 4 situaciones. <em>Alta tensión</em> = <strong>altas demandas + poco control</strong>.</li>
            <li><strong>Moderador del estrés:</strong> variable que influye en la intensidad/dirección de los efectos del estrés.</li>
            <li><strong>Mobbing:</strong> conductas <em>hostiles y repetitivas</em> de forma sistemática.</li>
            <li><strong>Burnout (Maslach y Jackson):</strong> 1) <em>Agotamiento emocional</em> (no poder más, no querer ir a trabajar), 2) <em>Despersonalización</em> (lenguaje deshumanizado/despectivo), 3) <em>Baja realización personal</em>.</li>
          </ul>
        </article>
      </div>
    `;
  }

  function renderDots(questions, currentAnswers, showGrades) {
    if (state.view !== "tarjeta" || questions.length === 0) {
      questionDotsEl.innerHTML = "";
      navStripEl.hidden = true;
      return;
    }

    navStripEl.hidden = false;
    navStripToolsEl.hidden = questions.length <= 22;
    if (questions.length <= 22) {
      navStripEl.classList.remove("is-expanded");
      btnToggleMapEl.textContent = "Mapa ▾";
    }
    jumpInputEl.max = String(questions.length);

    questionDotsEl.innerHTML = "";
    let currentBtn = null;

    questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nb-dot-btn";
      btn.textContent = String(idx + 1);

      if (idx === state.currentIndex) {
        btn.classList.add("is-current");
        currentBtn = btn;
      }

      const sel = currentAnswers[q.key];
      if (sel) {
        if (showGrades) {
          btn.classList.add(sel === q.correct ? "is-ok" : "is-bad");
        } else {
          btn.classList.add("is-selected");
        }
      }

      btn.addEventListener("click", () => {
        state.currentIndex = idx;
        saveSession();
        render();
      });

      questionDotsEl.appendChild(btn);
    });

    if (currentBtn && !navStripEl.classList.contains("is-expanded")) {
      requestAnimationFrame(() => {
        currentBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      });
    }
  }

  function renderHistoryList() {
    if (state.history.length === 0) {
      btnClearHistoryEl.hidden = true;
      historyListEl.innerHTML = `<p class="nb-history-empty">Aún no has enviado ningún examen. Cuando entregues uno, quedará guardado aquí.</p>`;
      return;
    }

    btnClearHistoryEl.hidden = false;
    historyListEl.innerHTML = "";

    state.history.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `nb-history-item ${state.viewingHistoryId === item.id ? "is-active" : ""}`;
      const isPass = item.gradeNum >= 5;
      btn.innerHTML = `
        <div class="nb-history-meta">
          <span class="nb-history-title">${escapeHtml(item.title)}</span>
          <span class="nb-history-date">${escapeHtml(item.dateStr)} · ${item.correct}/${item.total} aciertos</span>
        </div>
        <span class="nb-history-grade ${isPass ? "is-pass" : "is-fail"}">${escapeHtml(item.grade)}</span>
      `;
      btn.addEventListener("click", () => openHistoryAttempt(item.id));
      historyListEl.appendChild(btn);
    });
  }

  function openHistoryAttempt(id) {
    const item = state.history.find((h) => h.id === id);
    if (!item) return;
    state.viewingHistoryId = id;
    state.currentIndex = 0;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function exitHistoryAttempt() {
    state.viewingHistoryId = null;
    state.currentIndex = 0;
    render();
  }

  function render() {
    syncToolbarState();
    updateMistakesBadge();
    renderHistoryList();

    const historyItem = state.viewingHistoryId
      ? state.history.find((h) => h.id === state.viewingHistoryId)
      : null;

    if (historyItem) {
      historyBannerEl.hidden = false;
      historyBannerInfoEl.textContent = `${historyItem.title} (${historyItem.dateStr}) · Nota: ${historyItem.grade} / 10`;
      studioPillEl.textContent = "Historial guardado";
      sheetSubtitleEl.textContent = historyItem.title;
    } else {
      historyBannerEl.hidden = true;
      studioPillEl.textContent = "Cuestionario";
      sheetSubtitleEl.textContent = getActiveTitle();
    }

    if (state.activeTab === "consejos" && !historyItem) {
      studioPillEl.textContent = "Guía de estudio";
      navStripEl.hidden = true;
      cardNavEl.hidden = true;
      examSubmitBarEl.hidden = true;
      summaryCardEl.hidden = true;
      renderTipsSection();
      return;
    }

    const questions = getActiveQuestions();
    if (state.currentIndex >= questions.length) {
      state.currentIndex = Math.max(0, questions.length - 1);
    }

    const activeAnswers = historyItem ? historyItem.answers || {} : state.answers;
    const isGradedView = Boolean(historyItem) || state.mode === "estudio" || state.submitted;

    questionsListEl.innerHTML = "";

    if (questions.length === 0 && state.activeTab === "falladas" && !historyItem) {
      navStripEl.hidden = true;
      cardNavEl.hidden = true;
      examSubmitBarEl.hidden = true;
      summaryCardEl.hidden = true;
      questionsListEl.innerHTML = `
        <div class="nb-empty-state">
          <h3>¡No tienes preguntas falladas pendientes!</h3>
          <p>Has resuelto o limpiado todos los fallos acumulados. Vuelve a cualquiera de los exámenes o al banco de 179 preguntas.</p>
          <button class="nb-btn-primary" id="btn-back-enero">Ir al examen de Enero 2025</button>
        </div>
      `;
      const backBtn = document.getElementById("btn-back-enero");
      if (backBtn) backBtn.addEventListener("click", () => switchTab("wuolah-31"));
      updateCoach(questions, activeAnswers, isGradedView);
      return;
    }

    renderDots(questions, activeAnswers, isGradedView);

    const toRender =
      state.view === "tarjeta"
        ? [{ q: questions[state.currentIndex], idx: state.currentIndex }]
        : questions.map((q, idx) => ({ q, idx }));

    toRender.forEach(({ q, idx }) => {
      const selected = activeAnswers[q.key];
      const isAnswered = Boolean(selected);
      const showFeedback =
        Boolean(historyItem) ||
        (state.mode === "estudio" && isAnswered) ||
        (state.mode === "examen" && state.submitted);

      const card = document.createElement("article");
      card.className = "nb-q-card";

      const meta = document.createElement("span");
      meta.className = "nb-q-meta";
      meta.textContent = `${q.examShort} · Pregunta ${q.number}`;
      card.appendChild(meta);

      const stem = document.createElement("p");
      stem.className = "nb-q-stem";
      stem.textContent = `${idx + 1}. ${q.text}`;
      card.appendChild(stem);

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "nb-options";

      Object.keys(q.options).forEach((letter) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "nb-option";

        const isSelected = selected === letter;
        const isCorrectOption = q.correct === letter;

        if (showFeedback) {
          btn.disabled = true;
          if (isCorrectOption) btn.classList.add("correct");
          else if (isSelected) btn.classList.add("wrong");
        } else if (isSelected) {
          btn.classList.add("selected");
        }

        let tag = "";
        if (showFeedback) {
          if (isCorrectOption) tag = "✓ Correcta";
          else if (isSelected) tag = "✕ Tu respuesta";
        }

        btn.innerHTML = `
          <span class="nb-opt-letter">${letter}</span>
          <span>${escapeHtml(q.options[letter])}</span>
          ${tag ? `<span class="nb-opt-tag">${tag}</span>` : ""}
        `;

        if (!showFeedback && !historyItem) {
          btn.addEventListener("click", () => handleSelectOption(q, letter));
        }

        optionsWrap.appendChild(btn);
      });

      card.appendChild(optionsWrap);

      if (showFeedback) {
        card.appendChild(buildFeedbackBox(q, selected));
      }

      questionsListEl.appendChild(card);
    });

    // Navegación tarjeta
    if (state.view === "tarjeta" && questions.length > 0) {
      cardNavEl.hidden = false;
      cardCounterEl.textContent = `Pregunta ${state.currentIndex + 1} de ${questions.length}`;
      btnPrevEl.disabled = state.currentIndex === 0;
      btnNextEl.disabled = state.currentIndex === questions.length - 1;
    } else {
      cardNavEl.hidden = true;
    }

    // Barra de entrega/guardado en historial
    if (historyItem || questions.length === 0) {
      examSubmitBarEl.hidden = true;
    } else if (state.mode === "examen" && !state.submitted) {
      examSubmitBarEl.hidden = false;
      document.getElementById("submit-note").textContent =
        "Cuando termines de responder, pulsa para corregir todo el examen y guardarlo en tu historial.";
      btnSubmitExamEl.textContent = "Entregar y guardar en historial";
    } else if (state.mode === "estudio") {
      const anyAnswered = questions.some((q) => Boolean(activeAnswers[q.key]));
      examSubmitBarEl.hidden = !anyAnswered;
      document.getElementById("submit-note").textContent =
        "¿Quieres guardar tu resultado actual en el historial para consultarlo luego?";
      btnSubmitExamEl.textContent = "Guardar resultado en historial";
    } else {
      examSubmitBarEl.hidden = true;
    }

    updateCoach(questions, activeAnswers, isGradedView);
    updateSummary(questions, activeAnswers, isGradedView, Boolean(historyItem));
  }

  function buildFeedbackBox(q, selected) {
    const box = document.createElement("div");
    const isCorrect = selected === q.correct;
    const isBlank = !selected;

    box.className = `nb-feedback ${isCorrect ? "is-ok" : "is-bad"}`;

    if (isCorrect) {
      box.innerHTML = `
        <div class="nb-fb-head">✓ ¡Correcto! Has marcado la ${q.correct.toUpperCase()}</div>
        <div class="nb-fb-reasoning">
          <span class="nb-fb-reasoning-lbl">Cómo se razona:</span>
          ${q.reasoning}
        </div>
      `;
    } else if (isBlank) {
      box.innerHTML = `
        <div class="nb-fb-head">⚪ Sin responder · La correcta es la ${q.correct.toUpperCase()}</div>
        <div class="nb-fb-reasoning">
          <span class="nb-fb-reasoning-lbl">Cómo se razona la buena (${q.correct.toUpperCase()}):</span>
          ${q.reasoning}
        </div>
      `;
    } else {
      const whySelectedWrong =
        (q.whyWrong && q.whyWrong[selected]) ||
        `La opción ${selected}) no se corresponde con el criterio correcto del temario.`;

      box.innerHTML = `
        <div class="nb-fb-head">✕ Has fallado (marcaste ${selected.toUpperCase()}) · La buena es la ${q.correct.toUpperCase()}</div>
        <div class="nb-fb-wrong-why">
          <strong>Por qué falla la ${selected.toUpperCase()}:</strong> ${whySelectedWrong}
        </div>
        <div class="nb-fb-reasoning">
          <span class="nb-fb-reasoning-lbl">Cómo se razona la buena (${q.correct.toUpperCase()}):</span>
          ${q.reasoning}
        </div>
      `;
    }

    return box;
  }

  function handleSelectOption(q, letter) {
    state.answers[q.key] = letter;

    if (state.mode === "estudio") {
      if (letter === q.correct) {
        state.streak += 1;
        removeMistake(q.key);
      } else {
        state.streak = 0;
        addMistake(q.key);
      }
    }

    saveSession();
    render();
  }

  function updateCoach(questions, activeAnswers, showGrades) {
    const total = questions.length;
    let answered = 0;
    let correct = 0;
    let wrong = 0;

    questions.forEach((q) => {
      const sel = activeAnswers[q.key];
      if (sel) {
        answered += 1;
        if (showGrades) {
          if (sel === q.correct) correct += 1;
          else wrong += 1;
        }
      }
    });

    statAnsweredEl.textContent = `${answered}/${total}`;
    progressFillEl.style.width = total > 0 ? `${Math.round((answered / total) * 100)}%` : "0%";
    statStreakEl.textContent = String(state.streak);

    coachMessageEl.classList.remove("is-great", "is-warn");

    if (!showGrades) {
      statCorrectEl.textContent = "—";
      statWrongEl.textContent = "—";
      coachGradeEl.textContent = "—";
      coachAccuracyPillEl.textContent = "Modo examen";
      coachMessageEl.textContent =
        answered === 0
          ? "Modo Examen activo: responde todas las preguntas y pulsa 'Entregar' para ver tu nota y guardarlo en el historial."
          : `Llevas ${answered} de ${total} respondidas. Tu progreso se guarda automáticamente aunque cierres la página.`;
      return;
    }

    statCorrectEl.textContent = String(correct);
    statWrongEl.textContent = String(wrong);

    if (answered === 0) {
      coachGradeEl.textContent = "—";
      coachAccuracyPillEl.textContent = "0% acierto";
      coachMessageEl.textContent =
        "Elige una respuesta para empezar. Si fallas alguna, te explico por qué falla y cómo razonar la buena.";
      return;
    }

    const base = state.submitted || state.viewingHistoryId ? total : answered;
    const pct = Math.round((correct / base) * 100);
    const grade = ((correct / base) * 10).toFixed(2).replace(".", ",");
    const namePrefix = studentNameEl.value.trim() ? `${studentNameEl.value.trim().split(" ")[0]}, ` : "";

    coachGradeEl.textContent = `${grade} / 10`;
    coachAccuracyPillEl.textContent = `${pct}% acierto`;

    if (pct >= 85) {
      coachMessageEl.classList.add("is-great");
      coachMessageEl.textContent = `${namePrefix}¡vas de lujo! Llevas un ${pct}% de aciertos${state.streak >= 3 ? ` y una racha de ${state.streak} seguidas` : ""}. Nivel de sobresaliente.`;
    } else if (pct >= 65) {
      coachMessageEl.classList.add("is-great");
      coachMessageEl.textContent = `${namePrefix}vas muy bien (${pct}% de acierto). Tienes el examen aprobado con margen; revisa las explicaciones de los fallos para afinar.`;
    } else if (pct >= 50) {
      coachMessageEl.classList.add("is-warn");
      coachMessageEl.textContent = `${namePrefix}vas raspando el aprobado (${pct}%). Fíjate bien en los razonamientos de las que fallas y luego usa 'Repasar falladas'.`;
    } else {
      coachMessageEl.classList.add("is-warn");
      coachMessageEl.textContent = `${namePrefix}de momento vas al ${pct}%, pero es normal al principio: lee despacio por qué falla cada opción y vuelve a intentarlo.`;
    }
  }

  function updateSummary(questions, activeAnswers, isGradedView, isHistory) {
    const total = questions.length;
    if (total === 0) {
      summaryCardEl.hidden = true;
      return;
    }

    const allAnswered = questions.every((q) => Boolean(activeAnswers[q.key]));
    const shouldShow =
      isHistory ||
      (state.mode === "examen" && state.submitted) ||
      (state.mode === "estudio" && allAnswered);

    if (!shouldShow || !isGradedView) {
      summaryCardEl.hidden = true;
      return;
    }

    let correct = 0;
    let wrong = 0;
    let blank = 0;

    questions.forEach((q) => {
      const sel = activeAnswers[q.key];
      if (!sel) blank += 1;
      else if (sel === q.correct) correct += 1;
      else wrong += 1;
    });

    const gradeNum = (correct / total) * 10;
    const gradeStr = gradeNum.toFixed(2).replace(".", ",");

    summaryCardEl.hidden = false;
    summaryGradeEl.textContent = `${gradeStr} / 10`;

    if (gradeNum >= 9) summaryTitleEl.textContent = "¡Sobresaliente! Lo llevas clavado";
    else if (gradeNum >= 7) summaryTitleEl.textContent = "¡Muy bien! Notable sólido";
    else if (gradeNum >= 5) summaryTitleEl.textContent = "¡Aprobado! Repasa los fallos para subir nota";
    else summaryTitleEl.textContent = "Toca repasar los razonamientos de los fallos";

    summaryDetailEl.textContent = `Has acertado ${correct} de ${total} preguntas (${wrong} fallos${blank > 0 ? `, ${blank} sin responder` : ""}).`;
    btnReviewMistakesEl.hidden = isHistory || state.mistakes.length === 0 || state.activeTab === "falladas";
    btnRetryExamEl.hidden = isHistory;
  }

  function recordHistoryAttempt(questions) {
    const total = questions.length;
    if (total === 0) return;

    let correct = 0;
    let wrong = 0;
    let blank = 0;
    const answersSnapshot = {};
    const questionKeys = [];

    questions.forEach((q) => {
      questionKeys.push(q.key);
      const sel = state.answers[q.key];
      if (sel) {
        answersSnapshot[q.key] = sel;
        if (sel === q.correct) correct += 1;
        else wrong += 1;
      } else {
        blank += 1;
      }
    });

    const gradeNum = (correct / total) * 10;
    const grade = gradeNum.toFixed(2).replace(".", ",");
    const now = new Date();
    const dateStr = now.toLocaleString("es-ES", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });

    const entry = {
      id: `h_${Date.now()}`,
      tabId: state.activeTab,
      title: getShortTitle(),
      dateStr,
      total,
      correct,
      wrong,
      blank,
      grade,
      gradeNum,
      questionKeys,
      answers: answersSnapshot,
    };

    state.history.unshift(entry);
    if (state.history.length > 30) state.history = state.history.slice(0, 30);
    saveHistory();
  }

  function switchTab(tabId) {
    state.viewingHistoryId = null;
    state.activeTab = tabId;
    state.submitted = false;
    state.currentIndex = 0;
    saveSession();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchMode(mode) {
    if (state.mode === mode && !state.viewingHistoryId) return;
    state.viewingHistoryId = null;
    state.mode = mode;
    state.submitted = false;
    state.streak = 0;
    state.currentIndex = 0;
    saveSession();
    render();
  }

  function switchView(view) {
    if (state.view === view) return;
    state.view = view;
    saveSession();
    render();
  }

  function resetCurrentExam() {
    state.viewingHistoryId = null;
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      delete state.answers[q.key];
    });
    state.submitted = false;
    state.streak = 0;
    state.currentIndex = 0;
    saveSession();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startNewRandomTest() {
    state.viewingHistoryId = null;
    const oldPool = state.randomPool.slice();
    oldPool.forEach((num) => {
      delete state.answers[qKey("wuolah-31", num)];
    });
    generateNewRandomPool();
    state.submitted = false;
    state.streak = 0;
    state.currentIndex = 0;
    saveSession();
    render();
  }

  function submitExam() {
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      const sel = state.answers[q.key];
      if (sel && sel !== q.correct) addMistake(q.key);
      else if (sel && sel === q.correct) removeMistake(q.key);
    });
    state.submitted = true;
    recordHistoryAttempt(questions);
    saveSession();
    render();
    summaryCardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Events
  document.querySelectorAll(".nb-source-card").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.exam));
  });

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.mode));
  });

  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  btnPrevEl.addEventListener("click", () => {
    if (state.currentIndex > 0) {
      state.currentIndex -= 1;
      saveSession();
      render();
    }
  });

  btnNextEl.addEventListener("click", () => {
    const total = getActiveQuestions().length;
    if (state.currentIndex < total - 1) {
      state.currentIndex += 1;
      saveSession();
      render();
    }
  });

  document.getElementById("btn-reset").addEventListener("click", resetCurrentExam);
  btnRetryExamEl.addEventListener("click", resetCurrentExam);
  btnSubmitExamEl.addEventListener("click", submitExam);
  btnReviewMistakesEl.addEventListener("click", () => switchTab("falladas"));
  btnNewRandomEl.addEventListener("click", startNewRandomTest);
  btnExitHistoryEl.addEventListener("click", exitHistoryAttempt);
  btnClearHistoryEl.addEventListener("click", () => {
    state.history = [];
    if (state.viewingHistoryId) state.viewingHistoryId = null;
    saveHistory();
    render();
  });
  btnToggleMapEl.addEventListener("click", () => {
    const expanded = navStripEl.classList.toggle("is-expanded");
    btnToggleMapEl.textContent = expanded ? "Cerrar ▴" : "Mapa ▾";
  });

  jumpInputEl.addEventListener("change", () => {
    const total = getActiveQuestions().length;
    const val = parseInt(jumpInputEl.value, 10);
    if (!Number.isNaN(val) && val >= 1 && val <= total) {
      state.currentIndex = val - 1;
      jumpInputEl.value = "";
      saveSession();
      render();
    }
  });

  studentNameEl.addEventListener("input", saveStudentInfo);

  // Init
  loadStudentInfo();
  render();
})();
