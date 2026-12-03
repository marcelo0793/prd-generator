# Prompt del Generador de PRD

Esta carpeta tiene todo lo que recibe el modelo para escribir un PRD. Para mejorar los PRD, editá estos archivos: no hace falta tocar el código.

| Archivo | Qué es | Cuándo editarlo |
|---|---|---|
| [`sistema.md`](sistema.md) | Instrucciones generales: rol, estructura de las 8 secciones y reglas. | Para cambiar qué secciones tiene el PRD, qué incluye cada una, el tono o las reglas (por ejemplo, «Pendiente de definir» o cómo marcar supuestos). |
| [`ejemplo-prd.md`](ejemplo-prd.md) | PRD de ejemplo (SUBE en Ualá) que el modelo usa como referencia de formato y nivel de detalle. | Para cambiar el nivel de detalle o el formato de las secciones. El modelo imita mucho el ejemplo: si cambiás la estructura en `sistema.md`, actualizá también el ejemplo. |
| [`usuario.md`](usuario.md) | Plantilla del mensaje con las respuestas del formulario. | Para cambiar cómo se presentan las respuestas o agregar una indicación final. |

## Cómo se arma el pedido

1. **Prompt de sistema**: es `sistema.md`, con `{{ejemplo}}` reemplazado por el contenido de `ejemplo-prd.md`. Es igual en todos los pedidos.
2. **Mensaje de usuario**: primero van los archivos adjuntos (PDF, DOCX y CSV) y después `usuario.md`, con los marcadores reemplazados por las respuestas.

## Marcadores

| Archivo | Marcador | Se reemplaza por |
|---|---|---|
| `sistema.md` | `{{ejemplo}}` | El contenido de `ejemplo-prd.md`. |
| `usuario.md` | `{{iniciativa}}` *(obligatorio)* | Respuesta 1: «¿En qué estás trabajando?». |
| `usuario.md` | `{{objetivo}}` *(obligatorio)* | Respuesta 2: «¿Qué querés lograr y por qué es importante?». |
| `usuario.md` | `{{investigacion}}` | Respuesta 3, o «(sin respuesta)» si quedó vacía. |
| `usuario.md` | `{{adjuntos}}` | La lista de nombres de los archivos adjuntos, o «(ninguno)». |

Si un archivo tiene un marcador mal escrito, o falta uno obligatorio, **la app no arranca**. En los logs aparece el error exacto, por ejemplo:

```
No se pudo cargar el prompt. Error en prompts/usuario.md: marcadores desconocidos: {{objetvo}} ...
```

## Comentarios para el equipo

Todo lo que esté entre `<!--` y `-->` se elimina antes de enviar el prompt. Sirve para dejar notas sin afectar el resultado:

```markdown
<!-- 2026-12: agregamos esta regla porque los PRD inventaban nombres de contactos -->
```

## Flujo para hacer mejoras

1. Editá los archivos de esta carpeta.
2. Mirá el prompt final armado, sin gastar tokens:
   ```bash
   npm run prompt
   ```
3. Probalo localmente con `npm run dev`. La app se reinicia sola cada vez que guardás un archivo de `prompts/`.
4. Subí los cambios a GitHub y volvé a desplegar en Easypanel. El prompt se carga al arrancar la app.

## Buenas prácticas

- **Cambiá una cosa por vez** y compará PRD generados con las mismas respuestas, antes y después del cambio.
- **Explicá el porqué de cada regla**: «No inventes nombres porque el PRD se comparte con el equipo real» funciona mejor que «NUNCA inventes nombres».
- **El ejemplo pesa mucho**: el modelo copia su formato, su largo y su tono. Para mejorar el formato, suele dar más resultado retocar el ejemplo que agregar reglas.
- **No pongas datos que cambian en cada pedido** (fechas, nombres de usuario) en `sistema.md`. Ese archivo queda en caché en Anthropic mientras no cambie, y eso abarata los pedidos seguidos.
