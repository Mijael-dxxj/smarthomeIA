let callbackActivo = null;
let flujoCamara = null;
let detectorManos = null;
let animacionCamara = null;
let ultimoGesto = "";
let ultimoGestoEn = 0;

function identificarGesto(landmarks) {
  const puntas = [8, 12, 16, 20];
  const articulaciones = [6, 10, 14, 18];
  const dedosExtendidos = puntas.reduce((total, punta, indice) => (
    total + (landmarks[punta].y < landmarks[articulaciones[indice]].y ? 1 : 0)
  ), 0);

  if (dedosExtendidos >= 4) {
    return "palma_abierta";
  }
  if (dedosExtendidos === 0) {
    return "puño";
  }
  return "";
}

function publicarGesto(gesto) {
  const ahora = Date.now();
  if (!gesto || (gesto === ultimoGesto && ahora - ultimoGestoEn < 1200)) {
    return;
  }

  ultimoGesto = gesto;
  ultimoGestoEn = ahora;
  callbackActivo({ gesto });
}

function actualizarEstadoCamara(mensaje, error = false) {
  const estado = document.querySelector("#gesture-status");
  if (estado) {
    estado.textContent = mensaje;
    estado.setAttribute("aria-live", error ? "assertive" : "polite");
  }
}

async function procesarFotograma(video) {
  if (!detectorManos || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
    return;
  }

  await detectorManos.send({ image: video });
}

async function iniciarCamara() {
  const boton = document.querySelector("#camera-toggle");
  const video = document.querySelector("#camera-video");
  const marco = document.querySelector(".camera-frame");

  if (flujoCamara) {
    flujoCamara.getTracks().forEach((pista) => pista.stop());
    flujoCamara = null;
    detectorManos = null;
    if (animacionCamara !== null) {
      cancelAnimationFrame(animacionCamara);
      animacionCamara = null;
    }
    video.srcObject = null;
    marco.classList.remove("is-streaming");
    boton.textContent = "Activar cámara";
    actualizarEstadoCamara("Cámara desactivada.");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    actualizarEstadoCamara("Este navegador no permite acceder a la cámara.", true);
    return;
  }
  if (typeof window.Hands !== "function") {
    actualizarEstadoCamara("No se pudo cargar MediaPipe Hands. Comprueba tu conexión e inténtalo de nuevo.", true);
    return;
  }

  try {
    flujoCamara = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user" }
    });
    video.srcObject = flujoCamara;
    await video.play();

    detectorManos = new window.Hands({
      locateFile: (archivo) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${archivo}`
    });
    detectorManos.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });
    detectorManos.onResults((resultados) => {
      const landmarks = resultados.multiHandLandmarks && resultados.multiHandLandmarks[0];
      publicarGesto(landmarks ? identificarGesto(landmarks) : "");
    });

    const revisarFotograma = async () => {
      if (!flujoCamara) {
        return;
      }
      try {
        await procesarFotograma(video);
      } catch (error) {
        actualizarEstadoCamara(`Error al procesar el gesto: ${error.message}`, true);
        detenerCamara(video, marco, boton);
        return;
      }
      animacionCamara = requestAnimationFrame(revisarFotograma);
    };

    marco.classList.add("is-streaming");
    boton.textContent = "Desactivar cámara";
    actualizarEstadoCamara("Cámara activa. Muestra la palma abierta o cierra el puño.");
    revisarFotograma();
  } catch (error) {
    detenerCamara(video, marco, boton);
    actualizarEstadoCamara(`No se pudo iniciar la cámara: ${error.message}`, true);
  }
}

function detenerCamara(video, marco, boton) {
  if (flujoCamara) {
    flujoCamara.getTracks().forEach((pista) => pista.stop());
    flujoCamara = null;
  }
  detectorManos = null;
  if (animacionCamara !== null) {
    cancelAnimationFrame(animacionCamara);
    animacionCamara = null;
  }
  video.srcObject = null;
  marco.classList.remove("is-streaming");
  boton.textContent = "Activar cámara";
}

export function iniciarControlGestos(callbackComando) {
  callbackActivo = callbackComando;
  document.querySelector("#camera-toggle").addEventListener("click", iniciarCamara);
}

export function simularGesto(gesto, ambiente) {
  const gestosPermitidos = ["palma_abierta", "puño"];
  if (!gestosPermitidos.includes(gesto)) {
    throw new Error(`Gesto de prueba no reconocido: ${gesto}`);
  }
  if (!callbackActivo) {
    throw new Error("El control por gestos todavía no está inicializado.");
  }
  callbackActivo({ gesto, ambiente });
}
