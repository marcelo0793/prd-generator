(() => {
  "use strict";

  const form = document.getElementById("login-form");
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  const button = document.getElementById("login-btn");
  const error = document.getElementById("login-error");

  const showError = (message) => {
    error.textContent = message;
    error.hidden = !message;
  };

  username.focus();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!username.value.trim() || !password.value) {
      showError("Completá el usuario y la contraseña.");
      return;
    }

    showError("");
    button.disabled = true;
    button.classList.add("is-loading");

    try {
      const res = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: username.value.trim(), password: password.value }),
      });
      if (res.ok) {
        window.location.replace("/");
        return;
      }
      let message = "No se pudo iniciar sesión. Volvé a intentar.";
      try {
        const body = await res.json();
        if (body?.error) message = body.error;
      } catch {
        /* sin cuerpo JSON */
      }
      showError(message);
      password.value = "";
      password.focus();
    } catch {
      showError("No se pudo conectar con el servidor. Revisá tu conexión.");
    } finally {
      button.disabled = false;
      button.classList.remove("is-loading");
    }
  });
})();
