# SmartHome IA

Base de una aplicación de hogar inteligente construida con HTML5, CSS3 y JavaScript nativo con ES Modules. No requiere frameworks, compilación ni dependencias locales.

## Estructura

```text
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── casa.js
│   ├── gestos.js
│   ├── audio.js
│   ├── dispositivos.js
│   └── historial.js
├── modelos/
│   └── modelo-gestos/
├── recursos/
│   ├── imagenes/
│   ├── iconos/
│   └── sonidos/
└── documentacion/
    └── controles.md
```

Los directorios vacíos incluyen `.gitkeep` para que Git los conserve.

## Ejecutar localmente

Sirve la carpeta desde un servidor HTTP local y abre `index.html` en el navegador. La cámara y el micrófono requieren un contexto seguro (HTTPS o `localhost`) y permiso explícito del usuario. Los simuladores de aplausos funcionan sin permisos ni hardware.

## Mapa de controles

- **Sala:** pulgar arriba/abajo enciende/apaga el televisor; palma abierta/puño enciende/apaga el ventilador.
- **Cocina:** gesto OK/puño enciende/apaga el microondas virtual; dos dedos/palma abierta abre/cierra la puerta.
- **Dormitorio:** mano hacia la derecha/izquierda abre/cierra las cortinas; pulgar arriba/abajo enciende/apaga el ventilador.
- **Todos los ambientes:** un aplauso enciende la luz y dos aplausos consecutivos la apagan.
- **Simuladores:** prueban el mismo flujo de estado e historial sin cámara ni micrófono.

MediaPipe Hands detecta landmarks y `js/gestos.js` clasifica los gestos con heurísticas geométricas. TensorFlow.js está incluido como base para una posible integración futura; no hay un modelo entrenado en el repositorio. La implementación experimental en `modelos/modelo-gestos/gestos.js` no se carga. Los recursos de cámara/audio se solicitan solo al activar sus controles. Consulta [documentacion/controles.md](./documentacion/controles.md) para el mapeo completo y los pasos de prueba.

## Módulos y colaboración

- `main.js` conecta la interfaz con los módulos; no contiene reglas de dispositivos.
- `dispositivos.js` mantiene el estado y traduce comandos por ambiente.
- `casa.js` refleja estados en la interfaz y ofrece utilidades de prueba manual.
- `gestos.js`, `audio.js` e `historial.js` encapsulan sus respectivas responsabilidades.

Para reducir conflictos de merge, acuerden la propiedad de cada módulo antes de trabajar, mantengan los cambios de cada funcionalidad en su módulo y creen ramas/PRs pequeños. Si una tarea requiere tocar varios módulos, coordinen primero las interfaces y el formato de los comandos (`gesto`, `sonido`, `ambiente`).
