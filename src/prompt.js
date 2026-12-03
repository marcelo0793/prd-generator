// Carga el prompt desde la carpeta prompts/ (archivos Markdown editables).
// Ver prompts/README.md para saber cómo editarlos.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROMPTS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "prompts");

const PLACEHOLDER = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;

function readTemplate(file) {
  const fullPath = path.join(PROMPTS_DIR, file);
  let text;
  try {
    text = fs.readFileSync(fullPath, "utf8");
  } catch {
    throw new Error(`No se encontró el archivo de prompt prompts/${file}.`);
  }
  // Los comentarios <!-- ... --> son notas para el equipo: no se envían al modelo.
  return text.replace(/^﻿/, "").replace(/<!--[\s\S]*?-->\n?/g, "").trim();
}

/** Verifica que la plantilla use solo marcadores conocidos y que estén los obligatorios. */
function checkPlaceholders(file, text, { allowed, required = [] }) {
  const used = new Set([...text.matchAll(PLACEHOLDER)].map((m) => m[1]));
  const unknown = [...used].filter((name) => !allowed.includes(name));
  const missing = required.filter((name) => !used.has(name));
  const problems = [];
  if (unknown.length) {
    problems.push(`marcadores desconocidos: ${unknown.map((n) => `{{${n}}}`).join(", ")} (válidos: ${allowed.map((n) => `{{${n}}}`).join(", ")})`);
  }
  if (missing.length) {
    problems.push(`faltan marcadores obligatorios: ${missing.map((n) => `{{${n}}}`).join(", ")}`);
  }
  if (problems.length) throw new Error(`Error en prompts/${file}: ${problems.join("; ")}.`);
}

/** Reemplaza {{marcadores}} en una sola pasada (el texto insertado no se vuelve a procesar). */
function fill(text, values) {
  return text.replace(PLACEHOLDER, (_match, name) => values[name] ?? "");
}

let systemTemplate, example, userTemplate;
try {
  systemTemplate = readTemplate("sistema.md");
  example = readTemplate("ejemplo-prd.md");
  userTemplate = readTemplate("usuario.md");

  checkPlaceholders("sistema.md", systemTemplate, { allowed: ["ejemplo"] });
  checkPlaceholders("ejemplo-prd.md", example, { allowed: [] });
  checkPlaceholders("usuario.md", userTemplate, {
    allowed: ["iniciativa", "objetivo", "investigacion", "adjuntos"],
    required: ["iniciativa", "objetivo"],
  });
} catch (err) {
  // Mejor no arrancar que generar PRD con un prompt roto.
  console.error(`No se pudo cargar el prompt. ${err.message}`);
  process.exit(1);
}

// Prompt de sistema fijo: no debe incluir datos variables (fechas, IDs) para que la caché de prompts funcione.
export const SYSTEM_PROMPT = fill(systemTemplate, { ejemplo: example });

/**
 * Arma el contenido del mensaje de usuario: primero los adjuntos (los documentos largos al principio
 * mejoran la calidad de la respuesta) y después la plantilla prompts/usuario.md con las respuestas.
 */
export function buildUserContent({ initiative, goal, research }, fileBlocks, fileNames = []) {
  const text = fill(userTemplate, {
    iniciativa: initiative,
    objetivo: goal,
    investigacion: research?.trim() ? research : "(sin respuesta)",
    adjuntos: fileNames.length ? fileNames.map((name) => `- ${name}`).join("\n") : "(ninguno)",
  });
  return [...fileBlocks, { type: "text", text }];
}
