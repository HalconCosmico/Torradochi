# Legend of the Koi — Tamagotchi Evolutivo

Juego de mascota virtual para navegador, hecho únicamente con **HTML, CSS, JavaScript y SVG**. No utiliza frameworks, paquetes, compiladores, servidores externos ni instalaciones en tu ordenador.

## Archivos

```text
legend-of-the-koi/
├── index.html
├── styles.css
├── app.js
├── README.md
└── assets/
    ├── favicon.svg
    ├── slime.svg
    ├── koi.svg
    └── dragon.svg
```

Mantén la carpeta `assets` junto a los tres archivos principales. Las rutas son relativas, por lo que también funcionan cuando el repositorio se publica bajo una dirección de GitHub Pages del tipo `usuario.github.io/nombre-del-repositorio/`.

## Publicar en GitHub Pages

1. Descomprime el ZIP en tu ordenador.
2. Abre tu repositorio de GitHub.
3. Sustituye el `index.html` antiguo y sube **todos** los archivos de esta versión: `index.html`, `styles.css`, `app.js`, `README.md` y la carpeta completa `assets`.
4. Comprueba que `index.html` está en la raíz del repositorio, no dentro de una carpeta adicional.
5. En GitHub, abre **Settings → Pages**.
6. En **Build and deployment**, selecciona **Deploy from a branch**, rama `main` y carpeta `/(root)`. Guarda los cambios.
7. Abre la URL que aparece en esa misma sección. Si ves la versión anterior, fuerza la recarga del navegador (Ctrl+F5 en Windows/Linux o Cmd+Shift+R en macOS).

No subas únicamente el ZIP: GitHub Pages necesita los archivos descomprimidos.

## Cómo se juega

- **Alimentar:** consume un dango, recupera hambre y suma experiencia y vínculo.
- **Jugar:** sube la diversión, consume algo de hambre y energía, y suma experiencia y vínculo.
- **Limpiar:** consume jabón y mejora la higiene.
- **Caricia:** mejora el vínculo y un poco la diversión y la salud.
- **Cofre:** consume un cofre y entrega un objeto aleatorio. Al empezar un nuevo día del juego también recibes un cofre.
- **Descansar:** tu mascota duerme durante un tiempo y recupera energía. Una caricia la despierta.

### Evoluciones

- **Slime → Pez koi:** 100 XP, 30 puntos de vínculo y llegar al día 2.
- **Pez koi → Dragón:** 220 XP y una escama arcoíris del inventario.

El tiempo del juego avanza mientras la página está abierta y también tiene en cuenta el tiempo transcurrido desde la última partida, con un límite para evitar que una ausencia muy larga agote toda la mascota de golpe.

## Guardado y privacidad

El progreso se guarda automáticamente en `localStorage` del navegador. Se conserva al cerrar y volver a abrir la página en el mismo navegador y dispositivo. No se envían datos a ningún servidor ni se sincroniza entre dispositivos. La versión reconoce y migra los datos del guardado de la primera versión (`koi-save`) cuando puede encontrarlos.

Los avisos de necesidades aparecen dentro del juego. No se necesitan permisos de notificaciones del sistema operativo.

## Panel de pruebas

El botón **Panel de pruebas** permite rellenar estadísticas, añadir objetos y cofres, avanzar un día, provocar un evento, forzar una evolución, recuperar una mascota y reiniciar la partida. Está pensado para comprobar las mecánicas durante el desarrollo.

## Compatibilidad

Utiliza JavaScript moderno del navegador y no requiere conexión externa para cargar el juego ni los sprites. La fuente del sistema sustituye a cualquier fuente decorativa externa, así que los elementos funcionales y visuales esenciales funcionan sin depender de servicios de terceros.
