// Ensamblador de exámenes y banco completo - Psicología del Trabajo y las Organizaciones (UMU)

window.PSICO_EXAMS = {
  ...(window.PSICO_WUOLAH_TEST || {})
};

window.PSICO_BANK = (() => {
  const bank = [];
  let seq = 1;
  const order = ["wuolah-31"];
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
