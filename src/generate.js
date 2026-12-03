import Anthropic from "@anthropic-ai/sdk";
import { filesToContentBlocks, UserFacingError } from "./files.js";
import { SYSTEM_PROMPT, buildUserContent } from "./prompt.js";

const MODEL = "claude-opus-5-5";
const MAX_TOKENS = 32000;
const MAX_FIELD_CHARS = 20_000;
const KEEPALIVE_MS = 15_000;

/** Traduce errores del SDK a mensajes claros en español. */
function describeApiError(err) {
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
    return "La API key de Anthropic no es válida o no tiene permisos. Revisá la variable ANTHROPIC_API_KEY en Easypanel.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Se alcanzó el límite de uso de la API de Anthropic. Esperá un momento y volvé a intentar.";
  }
  if (err instanceof Anthropic.BadRequestError) {
    const detail = String(err.message || "");
    if (/credit balance/i.test(detail)) {
      return "La cuenta de Anthropic no tiene saldo suficiente. Cargá créditos en la consola de Anthropic y volvé a intentar.";
    }
    if (/too long|too large|prompt is too long|exceed/i.test(detail)) {
      return "Las respuestas y los adjuntos son demasiado extensos para procesarlos juntos. Quitá o resumí algún archivo y volvé a intentar.";
    }
    return "Anthropic rechazó el pedido. Revisá que los archivos adjuntos sean válidos y volvé a intentar.";
  }
  if (err instanceof Anthropic.InternalServerError) {
    return "El servicio de Anthropic está saturado o con problemas en este momento. Volvé a intentar en unos minutos.";
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return "No se pudo conectar con Anthropic. Revisá la conexión del servidor y volvé a intentar.";
  }
  if (err instanceof Anthropic.APIError) {
    return `Ocurrió un error inesperado en la API de Anthropic (código ${err.status ?? "desconocido"}). Volvé a intentar.`;
  }
  return "Ocurrió un error inesperado al generar el PRD. Volvé a intentar.";
}

function readField(body, name, { required }) {
  const value = typeof body?.[name] === "string" ? body[name].trim() : "";
  if (required && !value) {
    throw new UserFacingError("Completá las dos preguntas obligatorias antes de generar el PRD.");
  }
  if (value.length > MAX_FIELD_CHARS) {
    throw new UserFacingError(
      `Una de las respuestas supera los ${MAX_FIELD_CHARS.toLocaleString("es-AR")} caracteres. Acortala o adjuntala como archivo.`,
    );
  }
  return value;
}

export function createGenerateHandler({ apiKey, effort }) {
  const client = new Anthropic({ apiKey, timeout: 15 * 60 * 1000 });

  return async function generate(req, res) {
    // 1) Validación previa: si falla, respondemos JSON con el error (todavía no hay stream).
    let content;
    try {
      const answers = {
        initiative: readField(req.body, "initiative", { required: true }),
        goal: readField(req.body, "goal", { required: true }),
        research: readField(req.body, "research", { required: false }),
      };
      const fileBlocks = await filesToContentBlocks(req.files);
      const fileNames = (req.files ?? []).map((file) => file.originalname);
      content = buildUserContent(answers, fileBlocks, fileNames);
    } catch (err) {
      if (err instanceof UserFacingError) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error("[generate] Error preparando el pedido:", err);
      return res.status(500).json({ error: "No se pudieron procesar los datos del formulario." });
    }

    // 2) Respuesta en streaming (NDJSON): una línea JSON por evento.
    res.status(200);
    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const send = (event) => {
      if (!res.writableEnded) res.write(JSON.stringify(event) + "\n");
    };

    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      thinking: { type: "adaptive" },
      output_config: { effort },
      // Si un clasificador de seguridad rechaza el pedido, la API lo reintenta con un modelo alternativo.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
    });

    // Si la persona cierra la pestaña, cortamos para no seguir gastando tokens.
    res.on("close", () => {
      if (!res.writableFinished) stream.abort();
    });

    // Mantiene viva la conexión mientras el modelo piensa (proxies con timeout por inactividad).
    const keepalive = setInterval(() => send({ type: "ping" }), KEEPALIVE_MS);

    const startedAt = Date.now();
    try {
      let wroteText = false;
      for await (const event of stream) {
        if (event.type === "content_block_start" && event.content_block.type === "thinking" && !wroteText) {
          send({ type: "status", stage: "thinking" });
        } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          if (!wroteText) {
            wroteText = true;
            send({ type: "status", stage: "writing" });
          }
          send({ type: "delta", text: event.delta.text });
        }
      }

      const message = await stream.finalMessage();
      const u = message.usage;
      console.log(
        `[generate] ${message.model} stop=${message.stop_reason} ${((Date.now() - startedAt) / 1000).toFixed(1)}s ` +
          `in=${u.input_tokens} cache_read=${u.cache_read_input_tokens ?? 0} cache_write=${u.cache_creation_input_tokens ?? 0} out=${u.output_tokens}`,
      );

      if (message.stop_reason === "refusal") {
        send({
          type: "error",
          message:
            "El modelo no pudo completar este PRD por sus políticas de seguridad. Revisá el contenido de las respuestas o los adjuntos y volvé a intentar.",
        });
      } else if (message.stop_reason === "max_tokens") {
        send({
          type: "error",
          message:
            "El PRD quedó incompleto porque superó la extensión máxima. Probá con respuestas o adjuntos más acotados y volvé a intentar.",
        });
      } else {
        send({ type: "done" });
      }
    } catch (err) {
      if (err instanceof Anthropic.APIUserAbortError || res.destroyed) {
        console.log("[generate] Generación cancelada por el cliente.");
      } else {
        console.error("[generate] Error de la API:", err?.status ?? "", err?.message ?? err);
        send({ type: "error", message: describeApiError(err) });
      }
    } finally {
      clearInterval(keepalive);
      res.end();
    }
  };
}
