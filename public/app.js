(() => {
  "use strict";

  const MAX_FILES = 5;
  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
  const ALLOWED_EXT = ["pdf", "docx", "csv"];

  const $ = (sel) => document.querySelector(sel);
  const form = $("#prd-form");
  const fields = $("#fields");
  const initiative = $("#initiative");
  const goal = $("#goal");
  const research = $("#research");
  const fileInput = $("#file-input");
  const dropzone = $("#dropzone");
  const fileList = $("#file-list");
  const fileError = $("#file-error");
  const generateBtn = $("#generate-btn");
  const generateLabel = $("#generate-label");
  const errorBox = $("#error-box");
  const errorMsg = $("#error-msg");
  const retryBtn = $("#retry-btn");
  const resultSection = $("#result-section");
  const result = $("#result");
  const progress = $("#progress");
  const status = $("#status");
  const statusText = $("#status-text");
  const copyButtons = document.querySelectorAll(".copy-btn");
  const toast = $("#toast");
  const placeholderHTML = result.innerHTML;

  /** Estado: se conserva entre intentos para poder reintentar sin volver a cargar nada. */
  const state = {
    files: [],
    markdown: "",
    generating: false,
    controller: null,
  };

  // ---------- Utilidades ----------
  const extOf = (name) => (name.split(".").pop() || "").toLowerCase();

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  };

  let toastTimer;
  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  function autogrow(el) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 480)}px`;
  }

  // ---------- Validación y botón ----------
  function canGenerate() {
    return initiative.value.trim() !== "" && goal.value.trim() !== "";
  }

  function updateButton() {
    generateBtn.disabled = state.generating || !canGenerate();
  }

  [initiative, goal, research].forEach((el) => {
    el.addEventListener("input", () => {
      updateButton();
      if (el.classList.contains("autogrow")) autogrow(el);
    });
  });

  // ---------- Adjuntos ----------
  function showFileError(message) {
    fileError.textContent = message;
    fileError.hidden = !message;
  }

  function addFiles(list) {
    const errors = [];
    for (const file of list) {
      const ext = extOf(file.name);
      if (!ALLOWED_EXT.includes(ext)) {
        errors.push(`«${file.name}» no es compatible (solo PDF, DOCX o CSV).`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`«${file.name}» supera los 10 MB.`);
        continue;
      }
      if (file.size === 0) {
        errors.push(`«${file.name}» está vacío.`);
        continue;
      }
      const duplicate = state.files.some(
        (f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified,
      );
      if (duplicate) continue;
      if (state.files.length >= MAX_FILES) {
        errors.push(`Podés adjuntar hasta ${MAX_FILES} archivos.`);
        break;
      }
      const total = state.files.reduce((s, f) => s + f.size, 0) + file.size;
      if (total > MAX_TOTAL_BYTES) {
        errors.push(`Los adjuntos no pueden sumar más de 20 MB; «${file.name}» no se agregó.`);
        continue;
      }
      state.files.push(file);
    }
    showFileError(errors.join(" "));
    renderFiles();
  }

  function removeFile(index) {
    state.files.splice(index, 1);
    showFileError("");
    renderFiles();
  }

  function renderFiles() {
    fileList.replaceChildren(
      ...state.files.map((file, index) => {
        const li = document.createElement("li");
        li.className = "file-item";

        const badge = document.createElement("span");
        badge.className = "file-badge";
        badge.textContent = extOf(file.name).toUpperCase();

        const info = document.createElement("span");
        info.className = "file-info";
        const name = document.createElement("span");
        name.className = "file-name";
        name.textContent = file.name;
        name.title = file.name;
        const size = document.createElement("span");
        size.className = "file-size";
        size.textContent = formatSize(file.size);
        info.append(name, size);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-button";
        remove.setAttribute("aria-label", `Quitar ${file.name}`);
        remove.disabled = state.generating;
        remove.innerHTML =
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
        remove.addEventListener("click", () => removeFile(index));

        li.append(badge, info, remove);
        return li;
      }),
    );
  }

  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = ""; // permite volver a elegir el mismo archivo después de quitarlo
  });

  ["dragenter", "dragover"].forEach((type) =>
    dropzone.addEventListener(type, (e) => {
      e.preventDefault();
      if (!state.generating) dropzone.classList.add("is-dragging");
    }),
  );
  ["dragleave", "dragend"].forEach((type) =>
    dropzone.addEventListener(type, () => dropzone.classList.remove("is-dragging")),
  );
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragging");
    if (!state.generating && e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files);
  });
  // Evita que soltar un archivo fuera de la zona abra el archivo en el navegador.
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => e.preventDefault());

  // ---------- Render del PRD ----------
  function wrapTables(root) {
    root.querySelectorAll("table").forEach((table) => {
      if (table.parentElement?.classList.contains("table-wrap")) return;
      const wrap = document.createElement("div");
      wrap.className = "table-wrap";
      table.replaceWith(wrap);
      wrap.append(table);
    });
  }

  function renderMarkdown() {
    const html = window.DOMPurify.sanitize(window.marked.parse(state.markdown, { gfm: true }));
    result.innerHTML = html;
    wrapTables(result);
  }

  let renderScheduled = false;
  function scheduleRender() {
    if (renderScheduled) return;
    renderScheduled = true;
    requestAnimationFrame(() => {
      renderScheduled = false;
      renderMarkdown();
    });
  }

  function setStatus(text, done = false) {
    statusText.textContent = text;
    status.classList.toggle("is-done", done);
  }

  // ---------- Estados de la UI ----------
  function setGenerating(on) {
    state.generating = on;
    fields.disabled = on;
    generateBtn.classList.toggle("is-loading", on);
    generateLabel.textContent = on ? "Generando PRD…" : state.markdown ? "Generar de nuevo" : "Generar PRD";
    progress.hidden = !on;
    result.classList.toggle("is-streaming", on);
    renderFiles();
    updateButton();
  }

  function showCopy(show) {
    copyButtons.forEach((btn) => (btn.hidden = !show));
  }

  function showError(message) {
    errorMsg.textContent = message;
    errorBox.hidden = false;
    resultSection.hidden = true;
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // ---------- Generación ----------
  async function generate() {
    if (state.generating || !canGenerate()) return;

    errorBox.hidden = true;
    state.markdown = "";
    showCopy(false);
    result.innerHTML = placeholderHTML;
    resultSection.hidden = false;
    setStatus("Preparando la información…");
    setGenerating(true);
    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });

    const data = new FormData();
    data.append("initiative", initiative.value.trim());
    data.append("goal", goal.value.trim());
    data.append("research", research.value.trim());
    state.files.forEach((file) => data.append("files", file, file.name));

    state.controller = new AbortController();
    let finished = false;
    let errorMessage = null;

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        body: data,
        signal: state.controller.signal,
        credentials: "same-origin",
      });

      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }

      if (!res.ok || !res.body) {
        let message = "El servidor respondió con un error. Volvé a intentar.";
        try {
          const body = await res.json();
          if (body?.error) message = body.error;
        } catch {
          /* respuesta no JSON (por ejemplo, un error del proxy) */
          if (res.status === 413) message = "Los archivos adjuntos son demasiado grandes.";
          if (res.status === 502 || res.status === 504) message = "El servidor tardó demasiado en responder. Volvé a intentar.";
        }
        throw new Error(message);
      }

      setStatus("Analizando la información…");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";

      const handleLine = (line) => {
        if (!line.trim()) return;
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          return;
        }
        switch (event.type) {
          case "status":
            if (event.stage === "thinking") setStatus("Analizando la información…");
            if (event.stage === "writing") setStatus("Redactando el PRD…");
            break;
          case "delta":
            state.markdown += event.text;
            scheduleRender();
            break;
          case "done":
            finished = true;
            break;
          case "error":
            errorMessage = event.message || "Ocurrió un error al generar el PRD.";
            break;
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        let newline;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          handleLine(buffer.slice(0, newline));
          buffer = buffer.slice(newline + 1);
        }
      }
      handleLine(buffer);

      if (errorMessage) throw new Error(errorMessage);
      if (!finished) {
        throw new Error("La conexión se interrumpió antes de terminar el PRD. Volvé a intentar.");
      }

      renderMarkdown();
      setStatus("Listo", true);
      showCopy(true);
    } catch (err) {
      if (err.name === "AbortError") return;
      const message =
        err instanceof TypeError
          ? "No se pudo conectar con el servidor. Revisá tu conexión y volvé a intentar."
          : err.message;
      state.markdown = "";
      showError(message);
    } finally {
      state.controller = null;
      setGenerating(false);
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    generate();
  });

  // Enter en el primer campo no debe enviar el formulario si falta el objetivo.
  initiative.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      goal.focus();
    }
  });

  retryBtn.addEventListener("click", generate);

  // ---------- Copiar ----------
  async function copyPRD() {
    const markdown = state.markdown;
    if (!markdown) return;
    const html = `<meta charset="utf-8">${result.innerHTML}`;
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([markdown], { type: "text/plain" }),
          }),
        ]);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      } else {
        throw new Error("Clipboard API no disponible");
      }
    } catch {
      // Último recurso (por ejemplo, si el sitio no está en HTTPS)
      const ta = document.createElement("textarea");
      ta.value = markdown;
      ta.setAttribute("readonly", "");
      ta.className = "visually-hidden";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (!ok) {
        showToast("No se pudo copiar. Seleccioná el texto manualmente.");
        return;
      }
    }

    copyButtons.forEach((btn) => {
      const label = btn.querySelector(".copy-label");
      label.textContent = "¡Copiado!";
      setTimeout(() => (label.textContent = "Copiar PRD"), 2000);
    });
    showToast("PRD copiado al portapapeles");
  }

  copyButtons.forEach((btn) => btn.addEventListener("click", copyPRD));

  // Avisar antes de cerrar la pestaña si hay una generación en curso.
  window.addEventListener("beforeunload", (e) => {
    if (state.generating) e.preventDefault();
  });

  updateButton();
})();
