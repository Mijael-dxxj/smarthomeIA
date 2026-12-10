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
```

Los directorios vacíos incluyen `.gitkeep` para que Git los conserve.

## Ejecutar localmente

Sirve la carpeta desde un servidor HTTP local y abre `index.html` en el navegador. La cámara y el micrófono requieren un contexto seguro (HTTPS o `localhost`) y permiso explícito del usuario. Los simuladores de aplausos funcionan sin permisos ni hardware.

## Controles de prueba

- **Palma abierta:** enciende la luz del ambiente activo.
- **Puño:** apaga la luz del ambiente activo.
- **Un aplauso:** alterna la luz.
- **Dos aplausos:** alterna el dispositivo secundario (televisor, microondas o cortinas según el ambiente).
- **Simuladores:** los botones de gestos y aplausos activan los comandos anteriores sin cámara ni micrófono.

MediaPipe Hands se utiliza para detectar la mano y sus landmarks; TensorFlow.js está enlazado como base para integrar posteriormente un modelo propio. Los recursos de cámara/audio se solicitan solo al activar sus controles.

## Módulos y colaboración

- `main.js` conecta la interfaz con los módulos; no contiene reglas de dispositivos.
- `dispositivos.js` mantiene el estado y traduce comandos por ambiente.
- `casa.js` refleja estados en la interfaz y ofrece utilidades de prueba manual.
- `gestos.js`, `audio.js` e `historial.js` encapsulan sus respectivas responsabilidades.

Para reducir conflictos de merge, acuerden la propiedad de cada módulo antes de trabajar, mantengan los cambios de cada funcionalidad en su módulo y creen ramas/PRs pequeños. Si una tarea requiere tocar varios módulos, coordinen primero las interfaces y el formato de los comandos (`gesto`, `sonido`, `ambiente`).
