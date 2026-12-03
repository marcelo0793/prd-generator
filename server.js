import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { createAuth } from "./src/auth.js";
import { upload, describeUploadError } from "./src/files.js";
import { createGenerateHandler } from "./src/generate.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(here, "public");

// ---------- Configuración desde variables de entorno ----------
const REQUIRED_ENV = ["ANTHROPIC_API_KEY", "APP_USER", "APP_PASSWORD"];
const missing = REQUIRED_ENV.filter((name) => !process.env[name]?.trim());
if (missing.length) {
  console.error(`Faltan variables de entorno obligatorias: ${missing.join(", ")}`);
  console.error("Configuralas en Easypanel (App → Environment) o en el archivo .env para desarrollo local.");
  process.exit(1);
}

const VALID_EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const effort = (process.env.PRD_EFFORT || "medium").trim().toLowerCase();
if (!VALID_EFFORTS.includes(effort)) {
  console.error(`PRD_EFFORT inválido: "${effort}". Valores posibles: ${VALID_EFFORTS.join(", ")}`);
  process.exit(1);
}

let sessionSecret = process.env.SESSION_SECRET?.trim();
if (!sessionSecret) {
  sessionSecret = crypto.randomBytes(32).toString("hex");
  console.warn("SESSION_SECRET no está definida: se generó una temporal. Las sesiones se cerrarán al reiniciar el contenedor.");
}

const PORT = Number(process.env.PORT) || 3000;

// ---------- App ----------
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // Easypanel (Traefik) termina HTTPS adelante del contenedor

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
  next();
});

const auth = createAuth({
  user: process.env.APP_USER.trim(),
  password: process.env.APP_PASSWORD,
  secret: sessionSecret,
});

// Rutas públicas
app.get("/healthz", (_req, res) => res.json({ ok: true }));
app.get("/styles.css", (_req, res) => res.sendFile(path.join(publicDir, "styles.css")));
app.get("/login.js", (_req, res) => res.sendFile(path.join(publicDir, "login.js")));
app.get("/login", (req, res) => {
  if (auth.isAuthenticated(req)) return res.redirect("/");
  res.sendFile(path.join(publicDir, "login.html"));
});
app.post("/login", express.json({ limit: "10kb" }), auth.login);
app.post("/logout", auth.logout);

// A partir de acá, todo requiere sesión
app.use(auth.requireAuth);

const generate = createGenerateHandler({ apiKey: process.env.ANTHROPIC_API_KEY.trim(), effort });
app.post(
  "/api/generate",
  (req, res, next) => {
    upload.array("files")(req, res, (err) => {
      if (!err) return next();
      const userErr = describeUploadError(err);
      if (userErr) return res.status(userErr.status).json({ error: userErr.message });
      next(err);
    });
  },
  generate,
);

// Librerías del navegador servidas desde node_modules (sin CDN externo)
app.get("/vendor/marked.js", (_req, res) =>
  res.sendFile(path.join(here, "node_modules/marked/lib/marked.umd.js")),
);
app.get("/vendor/purify.js", (_req, res) =>
  res.sendFile(path.join(here, "node_modules/dompurify/dist/purify.min.js")),
);

app.use(express.static(publicDir, { index: "index.html" }));

app.use((err, _req, res, _next) => {
  console.error("[server] Error no controlado:", err);
  if (res.headersSent) return res.end();
  res.status(500).json({ error: "Ocurrió un error inesperado en el servidor." });
});

app.listen(PORT, () => {
  console.log(`Generador de PRD escuchando en el puerto ${PORT} (esfuerzo: ${effort})`);
});
