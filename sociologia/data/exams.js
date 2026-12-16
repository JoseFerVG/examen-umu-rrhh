// Ensamblador de exámenes y banco completo - Sociología del Trabajo (UMU)
// Combina el examen oficial (40) + 4 simulacros (130) = 170 preguntas en total.

window.SOCIO_EXAMS = {
  ...(window.SOCIO_OFFICIAL_EXAM || {}),
  ...(window.SOCIO_SIMULACROS_1_2 || {}),
  ...(window.SOCIO_SIMULACROS_3_4 || {})
};

window.SOCIO_BANK = (() => {
  const bank = [];
  let seq = 1;
  const order = ["enero-2024", "simulacro-1", "simulacro-2", "simulacro-3", "simulacro-4"];
  for (const examId of order) {
    const exam = window.SOCIO_EXAMS[examId];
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
