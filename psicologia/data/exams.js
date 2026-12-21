// Ensamblador de exámenes y banco completo - Psicología del Trabajo y las Organizaciones (UMU)
// Combina Test Wuolah (30) + PTO 1.0 (40) + PTO 2.0 (50) + PTO 3.0 (59) + PTO 4.0 (27) + Tema 1 y 2 (15) + Tema 3 (6) + Tema 4 (10) = 237 preguntas.

window.PSICO_EXAMS = {
  ...(window.PSICO_WUOLAH_TEST || {}),
  ...(window.PSICO_PTO_1 || {}),
  ...(window.PSICO_PTO_2 || {}),
  ...(window.PSICO_PTO_3 || {}),
  ...(window.PSICO_PTO_4 || {}),
  ...(window.PSICO_TEMA_1_2 || {}),
  ...(window.PSICO_TEMA_3 || {}),
  ...(window.PSICO_TEMA_4 || {})
};

window.PSICO_BANK = (() => {
  const bank = [];
  let seq = 1;
  const order = ["wuolah-31", "pto-1", "pto-2", "pto-3", "pto-4", "tema-1-2", "tema-3", "tema-4"];
  for (const examId of order) {
    const exam = window.PSICO_EXAMS[examId];
    if (!exam || !Array.isArray(exam.questions)) continue;
    for (const q of exam.questions) {
      bank.push({
        ...q,
        bankNumber: seq++,
        number: bank.length + 1,
        sourceExamId: examId,
        sourceLabel: exam.shortTitle,
      });
    }
  }
  return bank;
})();
