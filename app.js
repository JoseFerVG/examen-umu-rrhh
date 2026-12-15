(() => {
  const EXAMS = window.UMU_EXAMS;
  const STORAGE_MISTAKES = "umu_rrhh_mistakes_v1";
  const STORAGE_STUDENT = "umu_rrhh_student_v1";

  const state = {
    activeTab: "enero-2025", // 'enero-2025' | 'junio-2024' | 'todos' | 'falladas'
    mode: "estudio", // 'estudio' | 'examen'
    view: "tarjeta", // 'tarjeta' | 'lista'
    currentIndex: 0,
    answers: {}, // key: `${examId}::${number}` -> 'a'|'b'|'c'|'d'
    submitted: false,
    streak: 0,
    mistakes: loadMistakes(),
  };

  // DOM refs
  const questionsListEl = document.getElementById("questions-list");
  const questionDotsEl = document.getElementById("question-dots");
  const cardNavEl = document.getElementById("card-nav");
  const cardCounterEl = document.getElementById("card-counter");
  const btnPrevEl = document.getElementById("btn-prev");
  const btnNextEl = document.getElementById("btn-next");
  const sheetSubtitleEl = document.getElementById("sheet-subtitle");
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

  function loadMistakes() {
    try {
      const raw = localStorage.getItem(STORAGE_MISTAKES);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveMistakes() {
    try {
      localStorage.setItem(STORAGE_MISTAKES, JSON.stringify(state.mistakes));
    } catch {
      // ignore
    }
    updateMistakesBadge();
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
    try {
      const raw = localStorage.getItem(STORAGE_STUDENT);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.name) {
        studentNameEl.value = data.name;
        updateAvatar(data.name);
      }
    } catch {
      // ignore
    }
  }

  function updateAvatar(name) {
    const clean = (name || "").trim();
    avatarEl.textContent = clean ? clean[0].toUpperCase() : "R";
  }

  function saveStudentInfo() {
    updateAvatar(studentNameEl.value);
    try {
      localStorage.setItem(STORAGE_STUDENT, JSON.stringify({ name: studentNameEl.value }));
    } catch {
      // ignore
    }
  }

  function qKey(examId, number) {
    return `${examId}::${number}`;
  }

  function getActiveQuestions() {
    if (state.activeTab === "enero-2025" || state.activeTab === "junio-2024") {
      const exam = EXAMS[state.activeTab];
      return exam.questions.map((q) => ({
        ...q,
        examId: exam.id,
        examShort: exam.shortTitle,
        key: qKey(exam.id, q.number),
      }));
    }

    if (state.activeTab === "todos") {
      const all = [];
      ["enero-2025", "junio-2024"].forEach((id) => {
        const exam = EXAMS[id];
        exam.questions.forEach((q) => {
          all.push({
            ...q,
            examId: exam.id,
            examShort: exam.shortTitle,
            key: qKey(exam.id, q.number),
          });
        });
      });
      return all;
    }

    const list = [];
    ["enero-2025", "junio-2024"].forEach((id) => {
      const exam = EXAMS[id];
      exam.questions.forEach((q) => {
        const key = qKey(exam.id, q.number);
        if (state.mistakes.includes(key)) {
          list.push({
            ...q,
            examId: exam.id,
            examShort: exam.shortTitle,
            key,
          });
        }
      });
    });
    return list;
  }

  function updateHeaderMetadata() {
    if (state.activeTab === "enero-2025" || state.activeTab === "junio-2024") {
      sheetSubtitleEl.textContent = EXAMS[state.activeTab].title;
    } else if (state.activeTab === "todos") {
      sheetSubtitleEl.textContent = "Recopilación completa (Enero 2025 + Junio 2024)";
    } else {
      sheetSubtitleEl.textContent = "Repaso de preguntas falladas";
    }
  }

  function renderDots(questions) {
    if (state.view !== "tarjeta" || questions.length === 0) {
      questionDotsEl.innerHTML = "";
      questionDotsEl.hidden = true;
      return;
    }

    questionDotsEl.hidden = false;
    questionDotsEl.innerHTML = "";
    const showGrades = state.mode === "estudio" || state.submitted;

    questions.forEach((q, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nb-dot-btn";
      btn.textContent = String(idx + 1);

      if (idx === state.currentIndex) btn.classList.add("is-current");

      const sel = state.answers[q.key];
      if (sel) {
        if (showGrades) {
          btn.classList.add(sel === q.correct ? "is-ok" : "is-bad");
        } else {
          btn.classList.add("is-selected");
        }
      }

      btn.addEventListener("click", () => {
        state.currentIndex = idx;
        render();
      });

      questionDotsEl.appendChild(btn);
    });
  }

  function render() {
    updateHeaderMetadata();
    updateMistakesBadge();

    const questions = getActiveQuestions();
    if (state.currentIndex >= questions.length) {
      state.currentIndex = Math.max(0, questions.length - 1);
    }

    questionsListEl.innerHTML = "";

    if (questions.length === 0 && state.activeTab === "falladas") {
      questionDotsEl.hidden = true;
      cardNavEl.hidden = true;
      examSubmitBarEl.hidden = true;
      summaryCardEl.hidden = true;
      questionsListEl.innerHTML = `
        <div class="nb-empty-state">
          <h3>¡No tienes preguntas falladas pendientes!</h3>
          <p>Has resuelto o limpiado todos los fallos acumulados. Vuelve a cualquiera de los exámenes oficiales.</p>
          <button class="nb-btn-primary" id="btn-back-enero">Ir al examen de Enero 2025</button>
        </div>
      `;
      const backBtn = document.getElementById("btn-back-enero");
      if (backBtn) backBtn.addEventListener("click", () => switchTab("enero-2025"));
      updateCoach(questions);
      return;
    }

    renderDots(questions);

    const isGradedView = state.mode === "estudio" || state.submitted;
    const toRender =
      state.view === "tarjeta"
        ? [{ q: questions[state.currentIndex], idx: state.currentIndex }]
        : questions.map((q, idx) => ({ q, idx }));

    toRender.forEach(({ q, idx }) => {
      const selected = state.answers[q.key];
      const isAnswered = Boolean(selected);
      const showFeedback =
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

      ["a", "b", "c", "d"].forEach((letter) => {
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

        if (!showFeedback) {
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

    // Botón entregar en modo examen
    examSubmitBarEl.hidden = !(state.mode === "examen" && !state.submitted && questions.length > 0);

    updateCoach(questions);
    updateSummary(questions, isGradedView);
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

    render();
  }

  function updateCoach(questions) {
    const total = questions.length;
    let answered = 0;
    let correct = 0;
    let wrong = 0;

    const showGrades = state.mode === "estudio" || state.submitted;

    questions.forEach((q) => {
      const sel = state.answers[q.key];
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
          ? "Modo Examen activo: responde todas las preguntas y pulsa 'Entregar' para ver tu nota y los fallos."
          : `Llevas ${answered} de ${total} respondidas. ¡Sigue así y dale a entregar cuando acabes!`;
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

    const base = state.submitted ? total : answered;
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

  function updateSummary(questions, isGradedView) {
    const total = questions.length;
    if (total === 0) {
      summaryCardEl.hidden = true;
      return;
    }

    const allAnswered = questions.every((q) => Boolean(state.answers[q.key]));
    const shouldShow =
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
      const sel = state.answers[q.key];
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
    btnReviewMistakesEl.hidden = state.mistakes.length === 0 || state.activeTab === "falladas";
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    state.submitted = false;
    state.currentIndex = 0;

    document.querySelectorAll(".nb-source-card").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.exam === tabId);
    });

    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    state.answers = {};
    state.submitted = false;
    state.streak = 0;
    state.currentIndex = 0;

    document.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    render();
  }

  function switchView(view) {
    if (state.view === view) return;
    state.view = view;

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });

    render();
  }

  function resetCurrentExam() {
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      delete state.answers[q.key];
    });
    state.submitted = false;
    state.streak = 0;
    state.currentIndex = 0;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitExam() {
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      const sel = state.answers[q.key];
      if (sel && sel !== q.correct) addMistake(q.key);
      else if (sel && sel === q.correct) removeMistake(q.key);
    });
    state.submitted = true;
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
      render();
    }
  });

  btnNextEl.addEventListener("click", () => {
    const total = getActiveQuestions().length;
    if (state.currentIndex < total - 1) {
      state.currentIndex += 1;
      render();
    }
  });

  document.getElementById("btn-reset").addEventListener("click", resetCurrentExam);
  btnRetryExamEl.addEventListener("click", resetCurrentExam);
  btnSubmitExamEl.addEventListener("click", submitExam);
  btnReviewMistakesEl.addEventListener("click", () => switchTab("falladas"));
  studentNameEl.addEventListener("input", saveStudentInfo);

  // Init
  loadStudentInfo();
  render();
})();
