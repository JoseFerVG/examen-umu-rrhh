(() => {
  const EXAMS = window.UMU_EXAMS;
  const STORAGE_MISTAKES = "umu_rrhh_mistakes_v1";
  const STORAGE_STUDENT = "umu_rrhh_student_v1";

  const state = {
    activeTab: "enero-2025", // 'enero-2025' | 'junio-2024' | 'todos' | 'falladas'
    mode: "estudio", // 'estudio' | 'examen'
    answers: {}, // key: `${examId}::${number}` -> 'a'|'b'|'c'|'d'
    submitted: false,
    mistakes: loadMistakes(),
  };

  // DOM refs
  const questionsListEl = document.getElementById("questions-list");
  const sheetSubtitleEl = document.getElementById("sheet-subtitle");
  const sheetTipoEl = document.getElementById("sheet-tipo");
  const modeHintEl = document.getElementById("mode-hint");
  const statAnsweredEl = document.getElementById("stat-answered");
  const statCorrectEl = document.getElementById("stat-correct");
  const statWrongEl = document.getElementById("stat-wrong");
  const statScoreEl = document.getElementById("stat-score");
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
  const studentDniEl = document.getElementById("student-dni");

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
      // ignore storage quota errors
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
      if (data.name) studentNameEl.value = data.name;
      if (data.dni) studentDniEl.value = data.dni;
    } catch {
      // ignore
    }
  }

  function saveStudentInfo() {
    try {
      localStorage.setItem(
        STORAGE_STUDENT,
        JSON.stringify({
          name: studentNameEl.value,
          dni: studentDniEl.value,
        })
      );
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

    // 'falladas'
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
      const exam = EXAMS[state.activeTab];
      sheetSubtitleEl.textContent = exam.title;
      sheetTipoEl.textContent = exam.tipo;
    } else if (state.activeTab === "todos") {
      sheetSubtitleEl.textContent = "Recopilación completa (Enero 2025 + Junio 2024)";
      sheetTipoEl.textContent = "40 PREG.";
    } else {
      sheetSubtitleEl.textContent = "Repaso de preguntas falladas";
      sheetTipoEl.textContent = "REPASO";
    }

    modeHintEl.textContent =
      state.mode === "estudio"
        ? "Modo Estudio · Corrección inmediata"
        : "Modo Examen · Corrige al entregar";
  }

  function render() {
    updateHeaderMetadata();
    updateMistakesBadge();

    const questions = getActiveQuestions();
    questionsListEl.innerHTML = "";

    if (questions.length === 0 && state.activeTab === "falladas") {
      questionsListEl.innerHTML = `
        <div class="empty-state">
          <h3>¡No tienes preguntas falladas pendientes!</h3>
          <p>Has resuelto o limpiado todos los fallos acumulados. Puedes volver a cualquiera de las convocatorias oficiales.</p>
          <button class="btn-primary" id="btn-back-enero">Ir al examen de Enero 2025</button>
        </div>
      `;
      const backBtn = document.getElementById("btn-back-enero");
      if (backBtn) {
        backBtn.addEventListener("click", () => switchTab("enero-2025"));
      }
      examSubmitBarEl.hidden = true;
      summaryCardEl.hidden = true;
      updateStats(questions);
      return;
    }

    const showExamTag = state.activeTab === "todos" || state.activeTab === "falladas";
    const isGradedView = state.mode === "estudio" || state.submitted;

    questions.forEach((q, index) => {
      const selected = state.answers[q.key];
      const isAnswered = Boolean(selected);
      const showFeedback =
        (state.mode === "estudio" && isAnswered) ||
        (state.mode === "examen" && state.submitted);

      const block = document.createElement("div");
      block.className = "question-block";
      block.dataset.key = q.key;

      if (showExamTag) {
        const tag = document.createElement("span");
        tag.className = "question-meta-tag";
        tag.textContent = `${q.examShort} · Pregunta ${q.number}`;
        block.appendChild(tag);
      }

      const stem = document.createElement("p");
      stem.className = "question-stem";
      const displayNum = state.activeTab === "todos" || state.activeTab === "falladas" ? index + 1 : q.number;
      stem.innerHTML = `<span class="question-num">${displayNum}.</span>${escapeHtml(q.text)}`;
      block.appendChild(stem);

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "options-list";

      ["a", "b", "c", "d"].forEach((letter) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-btn";

        const isSelected = selected === letter;
        const isCorrectOption = q.correct === letter;

        if (showFeedback) {
          btn.disabled = true;
          if (isCorrectOption) {
            btn.classList.add("correct");
          } else if (isSelected && !isCorrectOption) {
            btn.classList.add("wrong");
          }
        } else {
          if (isSelected) {
            btn.classList.add("selected");
          }
        }

        let statusText = "";
        if (showFeedback) {
          if (isCorrectOption) {
            statusText = "✓ Correcta";
          } else if (isSelected) {
            statusText = "✕ Tu respuesta";
          }
        }

        btn.innerHTML = `
          <span class="option-letter">${letter})</span>
          <span class="option-text">${escapeHtml(q.options[letter])}</span>
          ${statusText ? `<span class="option-status">${statusText}</span>` : ""}
        `;

        if (!showFeedback) {
          btn.addEventListener("click", () => handleSelectOption(q, letter));
        }

        optionsWrap.appendChild(btn);
      });

      block.appendChild(optionsWrap);

      if (showFeedback) {
        const feedback = buildFeedbackBox(q, selected);
        block.appendChild(feedback);
      }

      questionsListEl.appendChild(block);
    });

    // Barra de entrega en modo examen
    if (state.mode === "examen" && !state.submitted && questions.length > 0) {
      examSubmitBarEl.hidden = false;
    } else {
      examSubmitBarEl.hidden = true;
    }

    updateStats(questions);
    updateSummary(questions, isGradedView);
  }

  function buildFeedbackBox(q, selected) {
    const box = document.createElement("div");
    const isCorrect = selected === q.correct;
    const isBlank = !selected;

    box.className = `feedback-box ${isCorrect ? "is-correct" : "is-wrong"}`;

    if (isCorrect) {
      box.innerHTML = `
        <div class="feedback-title">✓ ¡Correcto! Has marcado la ${q.correct})</div>
        <div class="feedback-reasoning">
          <span class="feedback-reasoning-label">Cómo se razona:</span>
          ${q.reasoning}
        </div>
      `;
    } else if (isBlank) {
      box.innerHTML = `
        <div class="feedback-title">⚪ Sin responder · La correcta es la ${q.correct})</div>
        <div class="feedback-reasoning">
          <span class="feedback-reasoning-label">Cómo se razona la buena (${q.correct}):</span>
          ${q.reasoning}
        </div>
      `;
    } else {
      const whySelectedWrong =
        (q.whyWrong && q.whyWrong[selected]) ||
        `La opción ${selected}) no se corresponde con el criterio correcto del temario.`;

      box.innerHTML = `
        <div class="feedback-title">✕ Has fallado (marcaste ${selected}) · La correcta es la ${q.correct})</div>
        <div class="feedback-why-wrong">
          <strong>Por qué falla la ${selected}):</strong> ${whySelectedWrong}
        </div>
        <div class="feedback-reasoning">
          <span class="feedback-reasoning-label">Cómo se razona la buena (${q.correct}):</span>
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
        removeMistake(q.key);
      } else {
        addMistake(q.key);
      }
    }

    render();
  }

  function updateStats(questions) {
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

    statAnsweredEl.innerHTML = `Respondidas: <strong>${answered} / ${total}</strong>`;
    progressFillEl.style.width = total > 0 ? `${Math.round((answered / total) * 100)}%` : "0%";

    if (showGrades) {
      statCorrectEl.innerHTML = `Aciertos: <strong>${correct}</strong>`;
      statWrongEl.innerHTML = `Fallos: <strong>${wrong}</strong>`;

      if (total > 0 && (state.submitted || answered > 0)) {
        const base = state.submitted ? total : answered;
        const grade = ((correct / base) * 10).toFixed(2).replace(".", ",");
        statScoreEl.innerHTML = `Nota: <strong>${grade} / 10</strong>`;
      } else {
        statScoreEl.innerHTML = `Nota: <strong>—</strong>`;
      }
    } else {
      statCorrectEl.innerHTML = `Aciertos: <strong>—</strong>`;
      statWrongEl.innerHTML = `Fallos: <strong>—</strong>`;
      statScoreEl.innerHTML = `Nota: <strong>Al entregar</strong>`;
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

    if (gradeNum >= 9) {
      summaryTitleEl.textContent = "¡Sobresaliente! Lo llevas clavado";
    } else if (gradeNum >= 7) {
      summaryTitleEl.textContent = "¡Muy bien! Notable sólido";
    } else if (gradeNum >= 5) {
      summaryTitleEl.textContent = "¡Aprobado! Repasa los fallos para subir nota";
    } else {
      summaryTitleEl.textContent = "Toca repasar los razonamientos de los fallos";
    }

    summaryDetailEl.textContent = `Has acertado ${correct} de ${total} preguntas (${wrong} fallos${blank > 0 ? `, ${blank} sin responder` : ""}).`;
    btnReviewMistakesEl.hidden = state.mistakes.length === 0 || state.activeTab === "falladas";
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    state.submitted = false;

    document.querySelectorAll(".tab-btn").forEach((btn) => {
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

    document.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === mode);
    });

    render();
  }

  function resetCurrentExam() {
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      delete state.answers[q.key];
    });
    state.submitted = false;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitExam() {
    const questions = getActiveQuestions();
    questions.forEach((q) => {
      const sel = state.answers[q.key];
      if (sel && sel !== q.correct) {
        addMistake(q.key);
      } else if (sel && sel === q.correct) {
        removeMistake(q.key);
      }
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

  // Event listeners
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.exam));
  });

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchMode(btn.dataset.mode));
  });

  document.getElementById("btn-reset").addEventListener("click", resetCurrentExam);
  btnRetryExamEl.addEventListener("click", resetCurrentExam);
  btnSubmitExamEl.addEventListener("click", submitExam);
  btnReviewMistakesEl.addEventListener("click", () => switchTab("falladas"));

  studentNameEl.addEventListener("input", saveStudentInfo);
  studentDniEl.addEventListener("input", saveStudentInfo);

  // Init
  loadStudentInfo();
  render();
})();
