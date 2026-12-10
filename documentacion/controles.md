# Mapa de controles

Los controles modifican el estado virtual del ambiente seleccionado. No controlan hardware doméstico real.

| Ambiente | Entrada | Artefacto | Acción |
| --- | --- | --- | --- |
| Todos | 1 aplauso | Luz | Encender |
| Todos | 2 aplausos consecutivos | Luz | Apagar |
| Sala | Pulgar arriba / abajo | Televisor | Encender / apagar |
| Sala | Palma abierta / puño | Ventilador | Encender / apagar |
| Cocina | Gesto OK / puño | Microondas virtual | Encender / apagar |
| Cocina | Dos dedos / palma abierta | Puerta | Abrir / cerrar |
| Dormitorio | Mano movida a la derecha / izquierda | Cortinas | Abrir / cerrar |
| Dormitorio | Pulgar arriba / abajo | Ventilador | Encender / apagar |

## Detección y pruebas

- MediaPipe Hands obtiene landmarks desde la cámara; `js/gestos.js` clasifica los gestos mediante reglas geométricas. No hay un modelo de TensorFlow.js entrenado en este repositorio.
- El script experimental `modelos/modelo-gestos/gestos.js` no forma parte del arranque de la aplicación. Depende de selectores y recursos de cámara que no usa la interfaz actual.
- El micrófono solo se solicita al pulsar **Activar micrófono**. Un aplauso se confirma al finalizar una ventana de 550 ms; un segundo aplauso dentro de esa ventana produce únicamente el comando doble.
- Los botones de simulación prueban el mismo flujo de dispositivos e historial sin permisos de cámara o micrófono. Los gestos que no tengan asignación para el ambiente seleccionado no cambian estado.

Sirve la raíz del proyecto con `python -m http.server 8000` y abre `http://localhost:8000`. Los permisos multimedia requieren `localhost` o HTTPS, dispositivos disponibles y autorización del navegador.
