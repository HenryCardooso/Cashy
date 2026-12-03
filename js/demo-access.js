(() => {
  "use strict";

  const buttons = [...document.querySelectorAll("[data-demo-account-button]")];
  if (!buttons.length || !window.CashyAPI) return;

  buttons.forEach((button) => {
    button.addEventListener("click", async () => {
      const card = button.closest(".demo-account-card");
      const status = card?.querySelector("[data-demo-account-status]");
      const originalLabel = button.innerHTML;
      button.disabled = true;
      if (status) {
        status.dataset.state = "";
        status.textContent = "Preparando os registros fictícios...";
      }

      try {
        const session = await CashyAPI.auth.me();
        if (session.authenticated && !session.demo_account) {
          const confirmed = window.confirm("A sessão deste navegador será trocada pela conta de apresentação. Seus registros reais continuam na sua conta e não serão alterados. Deseja continuar?");
          if (!confirmed) {
            if (status) status.textContent = "Acesso cancelado. Sua conta atual continua conectada.";
            return;
          }
        }
        await CashyAPI.auth.demo();
        if (status) status.textContent = "Conta pronta. Abrindo o painel...";
        CashyAPI.ui.showLoadingScreen("Demonstração pronta", "Carregando o painel com os registros de apresentação...");
        window.location.assign("dashboard.html");
      } catch (error) {
        if (status) {
          status.dataset.state = "error";
          status.textContent = error.message || "Não foi possível preparar a conta de apresentação.";
        }
      } finally {
        button.disabled = false;
        button.innerHTML = originalLabel;
      }
    });
  });
})();
