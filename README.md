# Generador de PRD

Herramienta web para generar Documentos de Requisitos de Producto (PRD) en español con **Claude Opus 5.5**. Completás un formulario de tres preguntas y, si querés, adjuntás investigación en PDF, DOCX o CSV. El PRD se genera en la misma página y lo podés copiar con un clic.

- Acceso protegido con usuario y contraseña. Solo vos gastás tus tokens.
- Diseño minimalista y responsive, pensado para usar desde el celu. Tiene modo oscuro automático.
- El PRD aparece mientras se escribe. Si hay un error, podés reintentar sin perder las respuestas ni los archivos.
- Un solo contenedor Docker, listo para Easypanel.

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `ANTHROPIC_API_KEY` | Sí | API key de Anthropic ([platform.claude.com](https://platform.claude.com) → API Keys). |
| `APP_USER` | Sí | Usuario para entrar a la web. |
| `APP_PASSWORD` | Sí | Contraseña para entrar a la web. Usá una larga. |
| `SESSION_SECRET` | Recomendada | Clave para firmar las sesiones. Generala con `openssl rand -hex 32`. Si falta, se genera una al arrancar y las sesiones se cierran en cada reinicio. |
| `PRD_EFFORT` | No | Esfuerzo del modelo: `low`, `medium` (por defecto) o `high`. Con más esfuerzo el análisis es más profundo, pero tarda más y usa más tokens. |
| `PORT` | No | Puerto interno. Por defecto, `3000`. |

## Despliegue en Easypanel (Hostinger)

1. Subí esta carpeta a un repositorio de GitHub. Puede ser privado. El `.gitignore` ya excluye `node_modules` y `.env`.
2. En Easypanel, entrá a tu proyecto y elegí **+ Service → App**.
3. En **Source**, conectá el repositorio de GitHub (o usá Git con la URL del repo) y elegí la rama.
4. En **Build**, elegí **Dockerfile**. La ruta es `Dockerfile`.
5. En **Environment**, cargá las variables:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   APP_USER=tu-usuario
   APP_PASSWORD=una-contraseña-larga
   SESSION_SECRET=resultado-de-openssl-rand-hex-32
   ```
6. En **Domains**, agregá tu dominio o usá el de Easypanel, con **puerto 3000** y HTTPS activado.
7. Tocá **Deploy**. Cuando termine, entrá al dominio e iniciá sesión.

Para cambiar el usuario, la contraseña o el token, editá las variables en **Environment** y volvé a desplegar.

Cada generación deja una línea en los **Logs** de la app con el tiempo y los tokens usados, por ejemplo:
```
[generate] claude-opus-5-5 stop=end_turn 48.2s in=5210 cache_read=3900 cache_write=0 out=4100
```

## Desarrollo local

Requiere Node 20 o superior.

```bash
npm install
cp .env.example .env   # completá las variables
npm run dev            # http://localhost:3000
```

Para probar la imagen Docker:

```bash
docker build -t prd-generator .
docker run --rm -p 3000:3000 --env-file .env prd-generator
```

## Editar el prompt

El prompt que genera los PRD está en archivos Markdown dentro de [`prompts/`](prompts/), separado del código:

- [`prompts/sistema.md`](prompts/sistema.md): instrucciones, estructura de las 8 secciones y reglas.
- [`prompts/ejemplo-prd.md`](prompts/ejemplo-prd.md): PRD de ejemplo que el modelo toma como referencia.
- [`prompts/usuario.md`](prompts/usuario.md): plantilla con las respuestas del formulario.

Para ver el prompt final armado sin gastar tokens, corré `npm run prompt`. La guía completa está en [`prompts/README.md`](prompts/README.md).

## Cómo funciona

- **Backend** (`server.js`, `src/`): Express con el SDK oficial `@anthropic-ai/sdk`. La API key nunca llega al navegador.
  - `src/auth.js`: login con cookie firmada (HMAC), 7 días de sesión y bloqueo de 15 minutos después de 5 intentos fallidos.
  - `src/files.js`: valida los adjuntos (hasta 5 archivos, 10 MB por archivo y 20 MB en total). Los PDF se envían tal cual a Claude, que lee también tablas y gráficos. De los DOCX y CSV se extrae el texto.
  - `src/prompt.js`: carga el prompt desde la carpeta [`prompts/`](prompts/) y arma el pedido.
  - `src/generate.js`: llama a `claude-opus-5-5` en streaming y reenvía el texto al navegador a medida que llega.
- **Frontend** (`public/`): HTML, CSS y JavaScript sin frameworks. El Markdown se muestra con `marked` y se sanitiza con `DOMPurify`.

### Costos y protección de tokens

- El prompt fijo (instrucciones y ejemplo) queda guardado temporalmente en la caché de Anthropic. Si generás varios PRD en pocos minutos, esa parte se cobra a una fracción del precio.
- Si cerrás la pestaña mientras se genera, el servidor corta la llamada para no seguir gastando.
- Si un filtro de seguridad de Opus 5.5 rechaza el pedido, la API lo reintenta automáticamente con un modelo alternativo.
