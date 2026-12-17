# Legend of the Koi — versión web

Tamagotchi en pixel art (slime → pez koi → dragón) hecho solo con **HTML, CSS y JavaScript**, sin dependencias ni compilación. Funciona sin conexión y se puede instalar en el móvil (PWA).

**Todos los archivos están en una sola carpeta, sin subcarpetas.**

## Publicarlo en GitHub Pages
1. Crea un repositorio nuevo y sube **todos los archivos** a la raíz (`index.html` debe quedar en la raíz). Incluye también `.nojekyll`, que es un archivo oculto.
2. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)` → Save.
3. En un minuto estará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Instalarla como app
- **Android (Chrome)**: menú ⋮ → *Instalar aplicación*.
- **iPhone (Safari)**: Compartir → *Añadir a pantalla de inicio*.

## Probarla en local
Los módulos ES no se cargan con `file://`; usa un servidor: `python3 -m http.server 8000` y abre `http://localhost:8000`.

## Archivos
| Archivo | Qué hace |
|---|---|
| `index.html`, `style.css` | Página y estilos |
| `app.js` | Interfaz, animaciones, sonidos 8-bit y guardado |
| `gameConfig.js` | **Todas las reglas** (horarios, −5/hora, +40, días de evolución, cofres, objetos) |
| `game.js`, `needs.js`, `timeEngine.js`, `evolution.js`, `chests.js`, `inventory.js`, `stats.js`, `time.js`, `history.js`, `state.js`, `persistence.js`, `notificationPlan.js`, `debug.js` | Motor del juego (sin interfaz) |
| `pets.js`, `items.js`, `fx.js`, `variants.js` | Pixel art como datos |
| `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png` | App instalable y modo sin conexión |

## Limitaciones de la web
- El progreso se guarda en el navegador de ese dispositivo; borrar los datos del sitio borra la partida.
- Los navegadores no permiten avisos programados con la app cerrada.
- Hay efectos de sonido, pero no música ambiental.

## Modo de pruebas
El botón rojo **🛠 TEST** está siempre visible (se oculta en Ajustes). Permite cambiar de fase, añadir días, simular horas, dar Banda/Alas, abrir cofres gratis, editar estadísticas, forzar la muerte, revivir y reiniciar.
