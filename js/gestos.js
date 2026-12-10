const ENLACE_HANDS = "https://cdn.jsdelivr.net/npm/@mediapipe/hands/";
const TIEMPO_LIBERACION_GESTO_MS = 350;
const PUNTAS_DEDOS = [8, 12, 16, 20];
const ARTICULACIONES_DEDOS = [6, 10, 14, 18];

let callbackComando = null;
let elementosControl = null;
let flujoCamara = null;
let detectorManos = null;
let contextoCanvas = null;
let idFotograma = null;
let iniciandoCamara = false;
let deteniendoCamara = false;
let procesandoFotograma = false;
let ultimoGesto = "";
let temporizadorLiberacionGesto = null;
let listenerRegistrado = false;

function mostrarEstado(mensaje, esError = false) {
  const estado = elementosControl?.estado;
  if (!estado) {
    return;
  }
  estado.textContent = mensaje;
  estado.setAttribute("aria-live", esError ? "assertive" : "polite");
}

function establecerEstadoCamara(activa) {
  elementosControl.marco.classList.toggle("is-streaming", activa);
  elementosControl.boton.textContent = activa ? "Desactivar cámara" : "Activar cámara";
  elementosControl.boton.setAttribute("aria-pressed", String(activa));
}

function clasificarGesto(landmarks) {
  let dedosExtendidos = 0;
  for (let indice = 0; indice < PUNTAS_DEDOS.length; indice += 1) {
    if (landmarks[PUNTAS_DEDOS[indice]].y < landmarks[ARTICULACIONES_DEDOS[indice]].y) {
      dedosExtendidos += 1;
    }
  }

  if (dedosExtendidos >= 4) {
    return "palma_abierta";
  }
  if (dedosExtendidos === 0) {
    return "puño";
  }
  return "";
}

function programarLiberacionGesto() {
  if (!ultimoGesto || temporizadorLiberacionGesto !== null) {
    return;
  }
  temporizadorLiberacionGesto = setTimeout(() => {
    ultimoGesto = "";
    temporizadorLiberacionGesto = null;
  }, TIEMPO_LIBERACION_GESTO_MS);
}

function dibujarLandmarks(landmarks) {
  const { canvas, video } = elementosControl;
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
  }

  contextoCanvas.clearRect(0, 0, canvas.width, canvas.height);
  contextoCanvas.fillStyle = "#56e0a1";
  landmarks.forEach((punto) => {
    contextoCanvas.beginPath();
    contextoCanvas.arc(punto.x * canvas.width, punto.y * canvas.height, 4, 0, Math.PI * 2);
    contextoCanvas.fill();
  });
}

function procesarResultados(resultados) {
  const landmarks = resultados.multiHandLandmarks?.[0];
  if (!landmarks) {
    contextoCanvas.clearRect(0, 0, elementosControl.canvas.width, elementosControl.canvas.height);
    programarLiberacionGesto();
    return;
  }

  dibujarLandmarks(landmarks);
  const gesto = clasificarGesto(landmarks);
  if (!gesto) {
    programarLiberacionGesto();
    return;
  }

  if (temporizadorLiberacionGesto !== null) {
    clearTimeout(temporizadorLiberacionGesto);
    temporizadorLiberacionGesto = null;
  }
  if (gesto === ultimoGesto) {
    return;
  }

  ultimoGesto = gesto;
  callbackComando({ gesto });
}

function obtenerError(error, accion) {
  if (error && error.name === "NotAllowedError") {
    return `Permiso de cámara denegado. Permítelo en el navegador para ${accion}.`;
  }
  if (error && error.name === "NotFoundError") {
    return "No se encontró una cámara disponible.";
  }
  return `No se pudo ${accion}: ${error?.message || "error desconocido"}.`;
}

async function limpiarCamara() {
  if (temporizadorLiberacionGesto !== null) {
    clearTimeout(temporizadorLiberacionGesto);
    temporizadorLiberacionGesto = null;
  }
  ultimoGesto = "";
  if (idFotograma !== null) {
    cancelAnimationFrame(idFotograma);
    idFotograma = null;
  }

  const detector = detectorManos;
  detectorManos = null;
  if (flujoCamara) {
    flujoCamara.getTracks().forEach((pista) => pista.stop());
    flujoCamara = null;
  }

  elementosControl.video.pause();
  elementosControl.video.srcObject = null;
  contextoCanvas?.clearRect(0, 0, elementosControl.canvas.width, elementosControl.canvas.height);
  establecerEstadoCamara(false);

  if (detector && typeof detector.close === "function") {
    await detector.close();
  }
}

async function detenerCamara(mensaje = "Cámara desactivada.") {
  if (deteniendoCamara) {
    return;
  }
  deteniendoCamara = true;
  try {
    await limpiarCamara();
    mostrarEstado(mensaje);
  } finally {
    deteniendoCamara = false;
  }
}

async function procesarFotograma() {
  if (!flujoCamara || !detectorManos || procesandoFotograma) {
    return;
  }
  if (elementosControl.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    procesandoFotograma = true;
    try {
      await detectorManos.send({ image: elementosControl.video });
    } finally {
      procesandoFotograma = false;
    }
  }
  if (flujoCamara && detectorManos) {
    idFotograma = requestAnimationFrame(() => {
      procesarFotograma().catch((error) => {
        detenerCamara(obtenerError(error, "procesar los gestos"))
          .catch((errorLimpieza) => mostrarEstado(obtenerError(errorLimpieza, "detener la cámara"), true));
      });
    });
  }
}

async function iniciarCamara() {
  if (iniciandoCamara || deteniendoCamara) {
    return;
  }
  if (flujoCamara) {
    try {
      await detenerCamara();
    } catch (error) {
      mostrarEstado(obtenerError(error, "detener la cámara"), true);
    }
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    mostrarEstado("La cámara requiere HTTPS o localhost y un navegador compatible.", true);
    return;
  }
  if (typeof window.Hands !== "function") {
    mostrarEstado("No se pudo cargar MediaPipe Hands. Comprueba tu conexión e inténtalo de nuevo.", true);
    return;
  }

  iniciandoCamara = true;
  elementosControl.boton.disabled = true;
  try {
    contextoCanvas = elementosControl.canvas.getContext("2d");
    if (!contextoCanvas) {
      throw new Error("No se pudo crear el contexto 2D del canvas de cámara.");
    }

    flujoCamara = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user" }
    });
    elementosControl.video.srcObject = flujoCamara;
    await elementosControl.video.play();

    detectorManos = new window.Hands({
      locateFile: (archivo) => `${ENLACE_HANDS}${archivo}`
    });
    detectorManos.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });
    detectorManos.onResults(procesarResultados);

    flujoCamara.getVideoTracks().forEach((pista) => {
      pista.addEventListener("ended", () => {
        if (flujoCamara) {
          detenerCamara("La cámara se desconectó.").catch((error) => {
            mostrarEstado(obtenerError(error, "detener la cámara"), true);
          });
        }
      }, { once: true });
    });

    establecerEstadoCamara(true);
    mostrarEstado("Cámara activa. Muestra la palma abierta o cierra el puño.");
    procesarFotograma().catch((error) => {
      detenerCamara(obtenerError(error, "procesar los gestos"))
        .catch((errorLimpieza) => mostrarEstado(obtenerError(errorLimpieza, "detener la cámara"), true));
    });
  } catch (error) {
    try {
      await limpiarCamara();
    } catch (errorLimpieza) {
      mostrarEstado(`${obtenerError(error, "iniciar la cámara")} ${obtenerError(errorLimpieza, "limpiar recursos")}`, true);
      return;
    }
    mostrarEstado(obtenerError(error, "iniciar la cámara"), true);
  } finally {
    iniciandoCamara = false;
    elementosControl.boton.disabled = false;
  }
}

function obtenerAmbiente(ambiente) {
  const seleccionado = ambiente || document.querySelector("#ambiente-activo")?.value;
  if (!seleccionado) {
    throw new Error("No se encontró el ambiente activo.");
  }
  return seleccionado;
}

export function iniciarControlGestos(callback) {
  if (typeof callback !== "function") {
    throw new TypeError("El control de gestos requiere una función callback.");
  }

  const video = document.querySelector("#camera-video");
  const canvas = document.querySelector("#camera-canvas");
  const marco = document.querySelector(".camera-frame");
  const boton = document.querySelector("#camera-toggle");
  const estado = document.querySelector("#gesture-status");
  if (!video || !canvas || !marco || !boton || !estado) {
    throw new Error("Faltan elementos requeridos para el control de gestos en index.html.");
  }

  callbackComando = callback;
  elementosControl = { video, canvas, marco, boton, estado };
  establecerEstadoCamara(false);
  if (!listenerRegistrado) {
    boton.addEventListener("click", () => {
      iniciarCamara().catch((error) => mostrarEstado(obtenerError(error, "iniciar la cámara"), true));
    });
    listenerRegistrado = true;
  }
}

export function simularGesto(gesto, ambiente) {
  if (gesto !== "palma_abierta" && gesto !== "puño") {
    throw new Error(`Gesto de prueba no reconocido: ${gesto}`);
  }
  if (typeof callbackComando !== "function") {
    throw new Error("El control por gestos todavía no está inicializado.");
  }
  callbackComando({ gesto, ambiente: obtenerAmbiente(ambiente) });
}
