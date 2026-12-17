# Informe de comprobación — Legend of the Koi v2.0

Pruebas automatizadas ejecutadas en Chromium con recursos servidos desde el propio paquete.

- Carga inicial de la página y del sprite Slime.
- Alimentar, jugar, limpiar, caricia y descanso/despertar.
- Apertura y consumo de cofres.
- Navegación entre Inventario, Evolución e Historial.
- Panel de pruebas: estadísticas, objetos, avance de día, eventos y evolución forzada.
- Evolución natural Slime → Koi por XP, vínculo y día 2.
- Evolución natural Koi → Dragón con XP y escama arcoíris.
- Carga de los tres SVG (Slime, Koi y Dragón).
- Persistencia al volver a cargar la página.
- Avance de tiempo al regresar a la página y concesión de cofre por nuevo día.
- Muerte por salud agotada y comienzo de una nueva partida.
- Migración de datos del guardado de la versión anterior.
- Diseño móvil sin desbordamiento horizontal.
- Carga desde una ruta de subdirectorio, como la utilizada por GitHub Pages de proyecto.

Resultado: **pruebas completadas sin errores JavaScript ni solicitudes de recursos fallidas** en los escenarios comprobados.
