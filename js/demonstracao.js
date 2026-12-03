(() => {
  "use strict";

  const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const percent = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
  const categories = [
    { name: "Moradia", previous: 1400, current: 1400, description: "Aluguel" },
    { name: "Mercado", previous: 720, current: 780, description: "Compras do mês" },
    { name: "Transporte", previous: 330, current: 330, description: "Passagens e deslocamentos" },
    { name: "Alimentação", previous: 300, current: 420, description: "Refeições fora" },
    { name: "Contas", previous: 300, current: 310, description: "Água, luz e internet" },
    { name: "Estudos", previous: 160, current: 160, description: "Curso e materiais" },
    { name: "Lazer", previous: 240, current: 270, description: "Passeios" },
  ];
  const initialGoal = { name: "Reserva de emergência", target: 3000, saved: 600 };
  const state = { step: 0, maxStep: 0, extraExpense: 0, expenseAdded: false, goal: null };

  const panels = [...document.querySelectorAll("[data-demo-panel]")];
  const stepButtons = [...document.querySelectorAll("[data-demo-step]")];
  const nextButton = document.getElementById("demoNext");
  const backButton = document.getElementById("demoBack");
  const status = document.getElementById("demoStepStatus");
  const progress = document.querySelector(".demo-progress");
  const form = document.getElementById("demoGoalForm");
  const goalName = document.getElementById("demoGoalName");
  const goalTarget = document.getElementById("demoGoalTarget");
  const contribution = document.getElementById("monthlyContribution");

  function currentTotal() {
    return categories.reduce((total, category) => total + category.current, 0) + state.extraExpense;
  }

  function availableBalance() {
    return 4500 - currentTotal();
  }

  function setProgress(element, value) {
    const bounded = Math.max(0, Math.min(100, value));
    element.style.width = `${bounded}%`;
    element.parentElement.setAttribute("aria-valuenow", String(Math.round(bounded)));
  }

  function renderMetrics() {
    const expenses = currentTotal();
    document.getElementById("demoExpenses").textContent = money.format(expenses);
    document.getElementById("demoBalance").textContent = money.format(4500 - expenses);

    const table = document.getElementById("demoTransactions");
    const existingRow = document.getElementById("demoAddedExpense");
    if (state.expenseAdded && !existingRow) {
      const row = document.createElement("tr");
      row.id = "demoAddedExpense";
      row.className = "demo-added-row";
      ["Outros", "Gasto registrado na demonstração", money.format(state.extraExpense)].forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      });
      table.append(row);
    } else if (!state.expenseAdded && existingRow) {
      existingRow.remove();
    }
  }

  function renderComparison() {
    const oldTotal = categories.reduce((total, category) => total + category.previous, 0);
    const newTotal = currentTotal();
    const difference = newTotal - oldTotal;
    const change = oldTotal ? (difference / oldTotal) * 100 : 0;
    document.getElementById("previousTotal").textContent = money.format(oldTotal);
    document.getElementById("currentTotal").textContent = money.format(newTotal);

    const pill = document.getElementById("expenseChange");
    pill.classList.toggle("is-down", difference < 0);
    pill.textContent = difference === 0 ? "Sem alteração" : `${difference > 0 ? "+" : "−"}${percent.format(Math.abs(change))}%`;

    const list = document.getElementById("categoryComparison");
    list.replaceChildren();
    let largestIncrease = null;
    categories.forEach((category) => {
      const current = category.current;
      const delta = current - category.previous;
      if (!largestIncrease || delta > largestIncrease.delta) largestIncrease = { name: category.name, delta };
      const row = document.createElement("article");
      row.className = "demo-category-row";
      const name = document.createElement("strong");
      name.textContent = category.name;
      const amounts = document.createElement("span");
      amounts.textContent = `${money.format(category.previous)} → ${money.format(current)}`;
      const deltaLabel = document.createElement("span");
      deltaLabel.className = `demo-delta${delta > 0 ? " is-up" : ""}`;
      deltaLabel.textContent = delta > 0 ? `+${money.format(delta)}` : delta < 0 ? `−${money.format(Math.abs(delta))}` : "Sem mudança";
      row.append(name, amounts, deltaLabel);
      list.append(row);
    });
    if (state.expenseAdded) {
      const row = document.createElement("article");
      row.className = "demo-category-row";
      const name = document.createElement("strong");
      name.textContent = "Outros · novo gasto";
      const amounts = document.createElement("span");
      amounts.textContent = `R$ 0,00 → ${money.format(state.extraExpense)}`;
      const deltaLabel = document.createElement("span");
      deltaLabel.className = "demo-delta is-up";
      deltaLabel.textContent = `+${money.format(state.extraExpense)}`;
      row.append(name, amounts, deltaLabel);
      list.append(row);
    }
    const insight = document.getElementById("comparisonInsight");
    if (difference > 0 && largestIncrease && largestIncrease.delta > 0) {
      insight.textContent = `As despesas subiram ${money.format(difference)} (${percent.format(change)}%). A maior variação foi em ${largestIncrease.name.toLocaleLowerCase("pt-BR")}: +${money.format(largestIncrease.delta)}.`;
    } else if (difference < 0) {
      insight.textContent = `As despesas caíram ${money.format(Math.abs(difference))} em relação ao mês anterior.`;
    } else {
      insight.textContent = "As despesas totais ficaram no mesmo nível do mês anterior.";
    }
  }

  function renderGoalPreview() {
    const targetValue = state.goal ? state.goal.target : Number(goalTarget.value) || initialGoal.target;
    const saved = state.goal ? state.goal.saved : initialGoal.saved;
    const nameValue = state.goal ? state.goal.name : goalName.value.trim() || initialGoal.name;
    const progressValue = targetValue > 0 ? Math.min(100, (saved / targetValue) * 100) : 0;
    document.getElementById("goalPreviewName").textContent = nameValue;
    document.getElementById("goalSaved").textContent = money.format(saved);
    document.getElementById("goalTargetPreview").textContent = money.format(targetValue);
    document.getElementById("goalProgressText").textContent = saved >= targetValue ? "Meta já alcançada" : `${percent.format(progressValue)}% concluído`;
    setProgress(document.getElementById("goalProgressFill"), progressValue);
  }

  function renderPlanner() {
    if (!state.goal) return;
    const available = Math.max(0, availableBalance());
    const maximum = Math.floor(available / 10) * 10;
    contribution.max = String(maximum);
    if (Number(contribution.value) > maximum) contribution.value = String(maximum);
    const monthly = Number(contribution.value);
    const afterSaving = availableBalance() - monthly;
    const amountAfterSixMonths = Math.min(state.goal.target, state.goal.saved + monthly * 6);
    const progressAfterSixMonths = state.goal.target ? (amountAfterSixMonths / state.goal.target) * 100 : 100;
    const remaining = Math.max(0, state.goal.target - state.goal.saved);
    const months = remaining === 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : null;

    document.getElementById("monthlyContributionValue").textContent = money.format(monthly);
    document.getElementById("availableLimit").textContent = `Saldo disponível: ${money.format(available)}`;
    document.getElementById("remainingBalance").textContent = money.format(afterSaving);
    document.getElementById("sixMonthProgress").textContent = money.format(amountAfterSixMonths);
    setProgress(document.getElementById("sixMonthProgressFill"), progressAfterSixMonths);
    document.getElementById("monthsToGoal").textContent = months === null ? "Defina um valor mensal" : months === 0 ? "Meta alcançada" : `${months} ${months === 1 ? "mês" : "meses"}`;
    document.getElementById("planNote").textContent = available <= 0
      ? "Neste exemplo, não há saldo livre depois das despesas. Ajuste o orçamento antes de definir um valor para a meta."
      : "Estimativa simples com o saldo e a contribuição informados, sem considerar rendimentos ou mudanças futuras.";
  }

  function renderStep(focusHeading = false) {
    panels.forEach((panel, index) => { panel.hidden = index !== state.step; });
    stepButtons.forEach((button, index) => {
      if (index === state.step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      button.classList.toggle("is-complete", index < state.step || index < state.maxStep);
      button.disabled = index > state.maxStep;
    });
    const percentage = ((state.step + 1) / panels.length) * 100;
    setProgress(document.getElementById("demoProgressBar"), percentage);
    progress.setAttribute("aria-valuenow", String(Math.round(percentage)));
    status.textContent = `Etapa ${state.step + 1} de ${panels.length}`;
    backButton.disabled = state.step === 0;
    nextButton.hidden = state.step === panels.length - 1;
    if (state.step === 3) renderPlanner();
    if (focusHeading) panels[state.step].querySelector("h3")?.focus();
  }

  function resetDemo() {
    state.step = 0;
    state.maxStep = 0;
    state.extraExpense = 0;
    state.expenseAdded = false;
    state.goal = null;
    form.reset();
    goalName.value = initialGoal.name;
    goalTarget.value = String(initialGoal.target);
    form.querySelectorAll("input").forEach((input) => { input.disabled = false; });
    const goalButton = form.querySelector("button[type='submit']");
    goalButton.disabled = false;
    goalButton.textContent = "Criar meta fictícia";
    document.getElementById("goalActionStatus").textContent = "No exemplo, Marina já separou R$ 600 para começar.";
    document.getElementById("expenseActionStatus").textContent = "Experimente registrar uma despesa fictícia para continuar.";
    const expenseButton = document.getElementById("addDemoExpense");
    expenseButton.disabled = false;
    expenseButton.textContent = "＋ Registrar gasto de R$ 80";
    contribution.value = "300";
    renderMetrics();
    renderComparison();
    renderGoalPreview();
    renderStep(true);
  }

  document.getElementById("addDemoExpense").addEventListener("click", (event) => {
    state.extraExpense = 80;
    state.expenseAdded = true;
    state.maxStep = Math.max(state.maxStep, 1);
    event.currentTarget.disabled = true;
    event.currentTarget.textContent = "Gasto registrado nesta demonstração ✓";
    document.getElementById("expenseActionStatus").textContent = "Pronto. O valor foi adicionado só a este exemplo.";
    renderMetrics();
    renderComparison();
    renderStep();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const target = Number(goalTarget.value);
    const name = goalName.value.trim();
    if (!name || !Number.isFinite(target) || target <= 0) return;
    state.goal = { name, target, saved: initialGoal.saved };
    state.maxStep = Math.max(state.maxStep, 3);
    document.getElementById("goalActionStatus").textContent = "Meta criada para esta demonstração. Seus registros reais continuam intactos.";
    form.querySelectorAll("input").forEach((input) => { input.disabled = true; });
    const button = form.querySelector("button[type='submit']");
    button.disabled = true;
    button.textContent = "Meta criada ✓";
    renderGoalPreview();
    renderStep();
  });

  [goalName, goalTarget].forEach((input) => input.addEventListener("input", renderGoalPreview));
  contribution.addEventListener("input", renderPlanner);
  nextButton.addEventListener("click", () => {
    if (state.step === 0 && !state.expenseAdded) {
      document.getElementById("expenseActionStatus").textContent = "Registre o gasto fictício para continuar a jornada.";
      document.getElementById("addDemoExpense").focus();
      return;
    }
    if (state.step === 2 && !state.goal) {
      document.getElementById("goalActionStatus").textContent = "Crie a meta fictícia para ver o efeito dela no planejamento.";
      form.querySelector("button[type='submit']").focus();
      return;
    }
    state.maxStep = Math.max(state.maxStep, state.step + 1);
    state.step = Math.min(state.step + 1, panels.length - 1);
    renderStep(true);
  });
  backButton.addEventListener("click", () => {
    state.step = Math.max(0, state.step - 1);
    renderStep(true);
  });
  stepButtons.forEach((button) => button.addEventListener("click", () => {
    const destination = Number(button.dataset.demoStep);
    if (destination <= state.maxStep) {
      state.step = destination;
      renderStep(true);
    }
  }));
  document.getElementById("demoReset").addEventListener("click", resetDemo);

  renderMetrics();
  renderComparison();
  renderGoalPreview();
  renderStep();
})();
