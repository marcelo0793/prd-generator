// Muestra el prompt completo que recibe el modelo, armado con respuestas de ejemplo.
// No llama a la API ni gasta tokens.  Uso: npm run prompt
import { SYSTEM_PROMPT, buildUserContent } from "../src/prompt.js";

const answers = {
  initiative: "Integrar la tarjeta SUBE a Ualá",
  goal: "Simplificar los pagos de transporte público y aumentar un 20 % los usuarios activos mensuales en tres meses.",
  research: "",
};
const [userBlock] = buildUserContent(answers, [], ["investigacion-de-mercado.pdf"]);

const line = "=".repeat(72);
console.log(`${line}\nPROMPT DE SISTEMA (prompts/sistema.md + prompts/ejemplo-prd.md)\n${line}\n`);
console.log(SYSTEM_PROMPT);
console.log(`\n${line}\nMENSAJE DE USUARIO (prompts/usuario.md, con respuestas de ejemplo)\n${line}\n`);
console.log(userBlock.text);
console.log(
  `\n${line}\nLargo: sistema ${SYSTEM_PROMPT.length.toLocaleString("es-AR")} caracteres · ` +
    `usuario ${userBlock.text.length.toLocaleString("es-AR")} caracteres (≈ 1 token cada 3-4 caracteres)`,
);
