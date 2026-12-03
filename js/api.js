(function () {
  "use strict";

  const apiBase = new URL("api/", document.baseURI);
  let csrfToken = null;
  let csrfRequest = null;

  function ensureLoadingScreen() {
    let screen = document.getElementById("cashyRouteLoader");
    if (screen) return screen;

    screen = document.createElement("div");
    screen.id = "cashyRouteLoader";
    screen.className = "cashy-route-loader";
    screen.hidden = true;
    screen.setAttribute("role", "status");
    screen.setAttribute("aria-live", "polite");

    const card = document.createElement("div");
    card.className = "cashy-route-loader__card";
    const spinner = document.createElement("span");
    spinner.className = "cashy-route-loader__spinner";
    spinner.setAttribute("aria-hidden", "true");
    const title = document.createElement("strong");
    title.className = "cashy-route-loader__title";
    const description = document.createElement("p");
    description.className = "cashy-route-loader__description";
    card.append(spinner, title, description);
    screen.append(card);
    document.body.append(screen);
    return screen;
  }

  function showLoadingScreen(title, description) {
    const screen = ensureLoadingScreen();
    screen.querySelector(".cashy-route-loader__title").textContent = title || "Abrindo o Cashy";
    screen.querySelector(".cashy-route-loader__description").textContent = description || "Preparando sua página...";
    screen.hidden = false;
    document.documentElement.classList.add("cashy-auth-pending");
  }

  function hideLoadingScreen() {
    const screen = document.getElementById("cashyRouteLoader");
    if (screen) screen.hidden = true;
    document.documentElement.classList.remove("cashy-auth-pending");
  }

  async function readJson(response) {
    let data;
    try { data = await response.json(); }
    catch (_) { throw new Error("O servidor não retornou uma resposta válida. Abra o Cashy pelo servidor PHP."); }
    if (!response.ok || data.ok === false) {
      const error = new Error(data.message || "Não foi possível concluir esta operação.");
      error.code = data.error || "request_failed";
      error.status = response.status;
      if (response.status === 419) { csrfToken = null; csrfRequest = null; }
      throw error;
    }
    if (data.csrf_token) csrfToken = data.csrf_token;
    return data;
  }

  async function getCsrfToken() {
    if (csrfToken) return csrfToken;
    if (!csrfRequest) {
      csrfRequest = fetch(new URL("auth.php?action=csrf", apiBase), {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
        cache: "no-store"
      }).then(readJson).then((data) => data.csrf_token).catch((error) => {
        csrfRequest = null;
        throw error;
      });
    }
    return csrfRequest;
  }

  async function request(endpoint, options) {
    const settings = options || {};
    const method = String(settings.method || "GET").toUpperCase();
    const headers = { Accept: "application/json" };
    const init = { method, credentials: "same-origin", cache: "no-store", headers };
    if (settings.body !== undefined) {
      headers["Content-Type"] = "application/json";
      headers["X-CSRF-Token"] = await getCsrfToken();
      init.body = JSON.stringify(settings.body);
    }
    const response = await fetch(new URL(endpoint, apiBase), init);
    return readJson(response);
  }

  window.CashyAPI = {
    ui: { showLoadingScreen, hideLoadingScreen },
    auth: {
      me: () => request("auth.php?action=me"),
      register: (data) => request("auth.php", { method: "POST", body: Object.assign({ action: "register" }, data) }),
      login: (data) => request("auth.php", { method: "POST", body: Object.assign({ action: "login" }, data) }),
      demo: () => request("demo.php", { method: "POST", body: { action: "enter" } }),
      logout: () => request("auth.php", { method: "POST", body: { action: "logout" } })
    },
    transactions: {
      list: async () => (await request("transactions.php")).items,
      create: async (item) => (await request("transactions.php", { method: "POST", body: Object.assign({ action: "create" }, item) })).item,
      update: async (item) => (await request("transactions.php", { method: "POST", body: Object.assign({ action: "update" }, item) })).item,
      remove: (id) => request("transactions.php", { method: "POST", body: { action: "delete", id } })
    },
    goals: {
      list: async () => (await request("goals.php")).items,
      create: async (item) => (await request("goals.php", { method: "POST", body: Object.assign({ action: "create" }, item) })).item,
      update: async (item) => (await request("goals.php", { method: "POST", body: Object.assign({ action: "update" }, item) })).item,
      remove: (id) => request("goals.php", { method: "POST", body: { action: "delete", id } })
    },
    education: {
      get: () => request("education.php"),
      open: (courseId) => request("education.php", { method: "POST", body: { action: "open", course_id: courseId } }),
      complete: (courseId) => request("education.php", { method: "POST", body: { action: "complete", course_id: courseId } }),
      saveTopic: (courseId, topicIndex) => request("education.php", { method: "POST", body: { action: "topic", course_id: courseId, topic_index: topicIndex } }),
      saveQuiz: (courseId, answers, score, total) => request("education.php", { method: "POST", body: { action: "quiz", course_id: courseId, answers, score, total } }),
      saveChecklist: (items) => request("education.php", { method: "POST", body: { action: "checklist", items } })
    },
    profile: {
      get: async () => (await request("profile.php")).profile,
      update: (data) => request("profile.php", { method: "POST", body: Object.assign({ action: "update" }, data) }),
      changePassword: (currentPassword, newPassword) => request("profile.php", { method: "POST", body: { action: "password", current_password: currentPassword, new_password: newPassword } })
    },
    chat: {
      send: (messages) => request("chat.php", { method: "POST", body: { messages } })
    },
    account: {
      remove: (password) => request("account.php", { method: "POST", body: { action: "delete", password } })
    }
  };

  const protectedPages = new Set([
    "biblioteca.html", "calculadoras.html", "curso.html", "dashboard.html",
    "diagnostico.html", "educacao.html", "empresas.html", "metas.html", "movimentacoes.html",
    "perfil.html", "planejamento.html", "praticar.html", "relatorios.html",
    "reserva.html", "simulador.html"
  ]);
  const currentPage = (location.pathname.split("/").pop() || "").toLowerCase();
  if (protectedPages.has(currentPage)) {
    showLoadingScreen("Confirmando seu acesso", "Carregando sua área pessoal...");
    const loginUrl = new URL("login.html", document.baseURI);
    loginUrl.searchParams.set("destino", location.pathname + location.search + location.hash);
    loginUrl.searchParams.set("aviso", "login");
    window.CashyAPI.auth.me().then((result) => {
      if (result && result.authenticated) {
        hideLoadingScreen();
        window.dispatchEvent(new CustomEvent("cashy:auth-state", { detail: { authenticated: true, user: result.user } }));
        return;
      }
      location.replace(loginUrl.href);
    }).catch(() => {
      loginUrl.searchParams.set("aviso", "sessao");
      location.replace(loginUrl.href);
    });
  }
})();
