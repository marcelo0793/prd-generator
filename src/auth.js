import crypto from "node:crypto";

const COOKIE_NAME = "prd_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutos

const sha256 = (value) => crypto.createHash("sha256").update(String(value)).digest();

/** Compara dos strings en tiempo constante (sin filtrar el largo). */
function safeEqual(a, b) {
  return crypto.timingSafeEqual(sha256(a), sha256(b));
}

function parseCookies(header = "") {
  const out = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function createAuth({ user, password, secret }) {
  const sign = (payload) =>
    crypto.createHmac("sha256", secret).update(payload).digest("base64url");

  const createToken = () => {
    const expires = String(Date.now() + SESSION_TTL_MS);
    return `${expires}.${sign(expires)}`;
  };

  const isValidToken = (token) => {
    if (typeof token !== "string") return false;
    const [expires, signature] = token.split(".");
    if (!expires || !signature) return false;
    if (!safeEqual(signature, sign(expires))) return false;
    return Number(expires) > Date.now();
  };

  const isAuthenticated = (req) => isValidToken(parseCookies(req.headers.cookie)[COOKIE_NAME]);

  // Límite de intentos fallidos por IP (en memoria).
  const failedAttempts = new Map(); // ip -> { count, firstAt }

  const getAttempts = (ip) => {
    const entry = failedAttempts.get(ip);
    if (!entry) return null;
    if (Date.now() - entry.firstAt > LOCKOUT_WINDOW_MS) {
      failedAttempts.delete(ip);
      return null;
    }
    return entry;
  };

  // Limpieza periódica para que el mapa no crezca indefinidamente.
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of failedAttempts) {
      if (now - entry.firstAt > LOCKOUT_WINDOW_MS) failedAttempts.delete(ip);
    }
  }, LOCKOUT_WINDOW_MS).unref();

  const cookieOptions = (req) => ({
    httpOnly: true,
    sameSite: "lax",
    secure: req.secure,
    path: "/",
  });

  function login(req, res) {
    const ip = req.ip || "unknown";
    const attempts = getAttempts(ip);
    if (attempts && attempts.count >= MAX_FAILED_ATTEMPTS) {
      const minutes = Math.ceil((LOCKOUT_WINDOW_MS - (Date.now() - attempts.firstAt)) / 60000);
      return res.status(429).json({
        error: `Demasiados intentos fallidos. Probá de nuevo en ${minutes} minuto${minutes === 1 ? "" : "s"}.`,
      });
    }

    const { username = "", password: pass = "" } = req.body || {};
    // Evaluamos ambas comparaciones siempre, para no revelar cuál falló.
    const userOk = safeEqual(username, user);
    const passOk = safeEqual(pass, password);

    if (!(userOk && passOk)) {
      if (attempts) attempts.count += 1;
      else failedAttempts.set(ip, { count: 1, firstAt: Date.now() });
      return res.status(401).json({ error: "Usuario o contraseña incorrectos." });
    }

    failedAttempts.delete(ip);
    res.cookie(COOKIE_NAME, createToken(), { ...cookieOptions(req), maxAge: SESSION_TTL_MS });
    return res.json({ ok: true });
  }

  function logout(req, res) {
    res.clearCookie(COOKIE_NAME, cookieOptions(req));
    if (req.accepts(["html", "json"]) === "json") return res.json({ ok: true });
    return res.redirect("/login");
  }

  function requireAuth(req, res, next) {
    if (isAuthenticated(req)) return next();
    if (req.path.startsWith("/api/")) {
      return res.status(401).json({ error: "Tu sesión venció. Volvé a iniciar sesión." });
    }
    return res.redirect("/login");
  }

  return { login, logout, requireAuth, isAuthenticated };
}
