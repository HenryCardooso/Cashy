(async function () {
  "use strict";

  const lessons = window.CASHY_CURSOS || [];
  let educationState = { completed: [], checklist: [], states: {}, activity: [], xp: 0, streak: 0, weekly_topics: 0 };
  let progressError = "";
  try {
    const session = await CashyAPI.auth.me();
    if (!session.authenticated) {
      location.replace("login.html?aviso=login");
      return;
    }
    try { educationState = await CashyAPI.education.get(); }
    catch (error) { progressError = error.message || "Não foi possível carregar seu progresso."; }
  } catch (error) {
    document.getElementById("progressNote").textContent = error.message || "Não foi possível carregar seu progresso. Confira a conexão e tente novamente.";
    return;
  }
  educationState.states ||= {};
  educationState.activity ||= [];

  const accountLink = document.getElementById("contaLink");
  accountLink.href = "dashboard.html";
  accountLink.textContent = "Minha conta";
  document.getElementById("progressNote").textContent = progressError || "Seu progresso fica salvo no banco de dados da sua conta.";

  function readProgress() {
    return Array.isArray(educationState.completed) ? educationState.completed.filter((id) => lessons.some((lesson) => lesson.id === id)) : [];
  }
  async function saveProgress(completed) {
    const current = new Set(readProgress());
    for (const id of completed) {
      if (!current.has(id)) await CashyAPI.education.complete(id);
    }
    educationState.completed = [...new Set([...current, ...completed])];
    return true;
  }
  function updateProgress() {
    const completed = readProgress();
    const percent = Math.round((completed.length / lessons.length) * 100);
    document.getElementById("progressCount").textContent = completed.length + " de " + lessons.length + " cursos concluídos";
    document.getElementById("progressPercent").textContent = percent + "%";
    document.getElementById("progressBar").style.width = percent + "%";
    document.querySelector('.progress-track[role="progressbar"]').setAttribute("aria-valuenow", String(percent));
    document.querySelectorAll(".lesson-card").forEach((card) => {
      const done = completed.includes(card.dataset.lessonId);
      card.classList.toggle("completed", done);
      let badge = card.querySelector(".completion-note");
      if (done && !badge) { badge = document.createElement("span"); badge.className = "completion-note"; badge.setAttribute("role", "status"); badge.textContent = "Curso concluído"; card.querySelector(".lesson-content").append(badge); }
      if (!done && badge) badge.remove();
      const state = educationState.states?.[card.dataset.lessonId];
      const detail = card.querySelector(".lesson-stage-progress");
      if (detail) detail.textContent = done ? "Curso concluído" : state ? (state.completed_topics || []).length + " de " + (lessons.find((lesson) => lesson.id === card.dataset.lessonId)?.topics.length || 0) + " etapas concluídas" : "Ainda não iniciado";
    });
    renderLearningRewards(completed);
    renderNextCourse(completed);
  }
  function renderNextCourse(completed) {
    const card = document.getElementById("nextCourse");
    const title = document.getElementById("nextCourseTitle");
    const description = document.getElementById("nextCourseDescription");
    const action = document.getElementById("nextCourseAction");
    if (!card || !title || !description || !action) return;

    const done = new Set(completed);
    const active = lessons
      .filter((lesson) => !done.has(lesson.id) && educationState.states?.[lesson.id])
      .sort((a, b) => String(educationState.states[b.id].last_accessed_at || "").localeCompare(String(educationState.states[a.id].last_accessed_at || "")))[0];
    const next = active || lessons.find((lesson) => !done.has(lesson.id));
    if (!next) {
      card.href = "#trilha";
      title.textContent = "Trilha concluída";
      description.textContent = "Você completou os cursos. Escolha uma aula para rever os conceitos.";
      action.textContent = "Rever cursos →";
      return;
    }

    const isActive = Boolean(educationState.states?.[next.id]);
    card.href = "curso.html?id=" + encodeURIComponent(next.id);
    title.textContent = next.title;
    description.textContent = isActive ? "Você já começou este curso. Retome sua próxima etapa." : next.description;
    action.textContent = isActive ? "Retomar curso →" : "Começar curso →";
  }
  function renderLearningRewards(completed) {
    const topicCount = Object.values(educationState.states || {}).reduce((total, state) => total + (state.completed_topics || []).length, 0);
    const xp = Number(educationState.xp) || 0;
    const levels = [[0, "Aprendiz"], [50, "Explorador"], [150, "Organizador"], [300, "Planejador"], [600, "Conhecedor"]];
    document.getElementById("educationXp").textContent = xp + " XP";
    document.getElementById("educationLevel").textContent = [...levels].reverse().find(([minimum]) => xp >= minimum)?.[1] || "Aprendiz";
    document.getElementById("educationStreak").textContent = (Number(educationState.streak) || 0) + " " + ((Number(educationState.streak) || 0) === 1 ? "dia" : "dias");
    const weekly = Number(educationState.weekly_topics) || 0;
    document.getElementById("weeklyChallengeProgress").textContent = Math.min(weekly, 3) + " de 3 etapas concluídas";
    document.getElementById("weeklyChallengeBar").style.width = Math.min(100, weekly / 3 * 100) + "%";
    document.querySelector(".weekly-challenge [role=progressbar]").setAttribute("aria-valuenow", String(Math.min(weekly, 3)));
    const badgeData = [
      [topicCount >= 1, "Primeira etapa", "Conclua uma etapa de aula"],
      [topicCount >= 5, "Curioso", "Estude cinco etapas"],
      [completed.length >= 1, "Curso concluído", "Finalize seu primeiro curso"],
      [(Number(educationState.streak) || 0) >= 3, "Ritmo constante", "Estude em três dias seguidos"]
    ];
    const badges = document.getElementById("educationBadges");
    badges.replaceChildren(...badgeData.map(([earned, title, description]) => { const item = document.createElement("span"); item.className = "education-badge" + (earned ? " earned" : ""); item.textContent = (earned ? "✦ " : "○ ") + title; item.title = description; return item; }));
  }
  const grid = document.getElementById("lessonGrid");
  lessons.forEach((lesson, index) => {
    const card = document.createElement("article"); card.className = "lesson-card"; card.dataset.lessonId = lesson.id; card.dataset.level = lesson.level.split("/")[1].trim();
    const art = document.createElement("div"); art.className = "lesson-art";
    const icon = document.createElement("span"); icon.textContent = ["◉", "⌁", "⌕", "◎"][index % 4]; art.append(icon);
    const content = document.createElement("div"); content.className = "lesson-content";
    const level = document.createElement("span"); level.className = "lesson-level"; level.textContent = lesson.level;
    const title = document.createElement("h3"); title.textContent = lesson.title;
    const description = document.createElement("p"); description.textContent = lesson.description;
    const stage = document.createElement("small"); stage.className = "lesson-stage-progress";
    if (index > 0) { const prerequisite = document.createElement("p"); prerequisite.className = "course-prerequisite"; prerequisite.textContent = "Sequência sugerida: estude antes “" + lessons[index - 1].title + "”."; content.append(level, title, description, prerequisite); }
    else content.append(level, title, description);
    content.append(stage);
    const meta = document.createElement("div"); meta.className = "lesson-meta";
    const reading = document.createElement("span"); reading.textContent = "Aula · leitura e quiz";
    const button = document.createElement("a"); button.className = "course-link"; button.textContent = educationState.states?.[lesson.id] ? "Continuar curso →" : "Abrir curso →"; button.href = "curso.html?id=" + encodeURIComponent(lesson.id);
    meta.append(reading, button); content.append(meta); card.append(art, content); grid.append(card);
  });
  updateProgress();
  document.getElementById("levelFilter").addEventListener("change", (event) => {
    const selected = event.target.value;
    document.querySelectorAll(".lesson-card").forEach((card) => { card.hidden = selected !== "todos" && card.dataset.level !== selected; });
  });

})();
