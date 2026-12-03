import path from "node:path";
import multer from "multer";
import mammoth from "mammoth";

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB por archivo
export const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // 20 MB entre todos (la API acepta hasta 32 MB por pedido)
// Tope de texto extraído de DOCX/CSV (~150-200k tokens) para no exceder el contexto ni gastar de más.
const MAX_TEXT_CHARS = 600_000;

const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".csv"]);

/** Error con un mensaje apto para mostrar al usuario. */
export class UserFacingError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export const upload = multer({
  storage: multer.memoryStorage(),
  defParamCharset: "utf8", // nombres de archivo con tildes y ñ
  limits: {
    files: MAX_FILES,
    fileSize: MAX_FILE_BYTES,
    fields: 10,
    fieldSize: 200 * 1024,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return cb(
        new UserFacingError(
          `El archivo «${file.originalname}» no es compatible. Solo se aceptan PDF, DOCX y CSV.`,
        ),
      );
    }
    cb(null, true);
  },
});

/** Traduce los errores de multer a mensajes claros en español. */
export function describeUploadError(err) {
  if (err instanceof UserFacingError) return err;
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        return new UserFacingError(
          `${err.filename ? `El archivo «${err.filename}»` : "Un archivo adjunto"} supera el máximo de ${MAX_FILE_BYTES / 1024 / 1024} MB.`,
          413,
        );
      case "LIMIT_FILE_COUNT":
        return new UserFacingError(`Podés adjuntar hasta ${MAX_FILES} archivos.`, 413);
      case "LIMIT_FIELD_VALUE":
        return new UserFacingError("Alguna de las respuestas es demasiado larga.", 413);
      default:
        return new UserFacingError("No se pudieron recibir los archivos adjuntos. Probá de nuevo.");
    }
  }
  return null;
}

function decodeText(buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer).replace(/^﻿/, "");
  } catch {
    // CSV exportados desde Excel en Windows suelen venir en Windows-1252.
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

const escapeAttr = (s) => s.replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c]);

/**
 * Convierte los archivos subidos en bloques de contenido para la API de Claude.
 * - PDF: bloque `document` nativo (Claude lee texto, tablas y gráficos).
 * - DOCX / CSV: texto extraído en un bloque `text`.
 */
export async function filesToContentBlocks(files = []) {
  const total = files.reduce((sum, f) => sum + f.size, 0);
  if (total > MAX_TOTAL_BYTES) {
    throw new UserFacingError(
      `Los adjuntos suman ${(total / 1024 / 1024).toFixed(1)} MB y el máximo es ${MAX_TOTAL_BYTES / 1024 / 1024} MB. Quitá alguno y volvé a intentar.`,
      413,
    );
  }

  const blocks = [];
  let textChars = 0;

  for (const file of files) {
    const name = file.originalname;
    const ext = path.extname(name).toLowerCase();

    if (ext === ".pdf") {
      if (file.buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
        throw new UserFacingError(`El archivo «${name}» no parece ser un PDF válido.`);
      }
      blocks.push({
        type: "document",
        source: { type: "base64", media_type: "application/pdf", data: file.buffer.toString("base64") },
        title: name,
      });
      continue;
    }

    let text;
    if (ext === ".docx") {
      try {
        ({ value: text } = await mammoth.extractRawText({ buffer: file.buffer }));
      } catch {
        throw new UserFacingError(`No se pudo leer el archivo «${name}». Verificá que sea un DOCX válido.`);
      }
    } else {
      text = decodeText(file.buffer);
    }

    text = text.trim();
    if (!text) {
      throw new UserFacingError(`El archivo «${name}» está vacío o no tiene texto legible.`);
    }

    textChars += text.length;
    if (textChars > MAX_TEXT_CHARS) {
      throw new UserFacingError(
        `Los adjuntos de texto son demasiado extensos (el límite es de unos ${MAX_TEXT_CHARS.toLocaleString("es-AR")} caracteres). Resumí o recortá «${name}» y volvé a intentar.`,
        413,
      );
    }

    blocks.push({
      type: "text",
      text: `<archivo nombre="${escapeAttr(name)}" tipo="${ext.slice(1).toUpperCase()}">\n${text}\n</archivo>`,
    });
  }

  return blocks;
}
