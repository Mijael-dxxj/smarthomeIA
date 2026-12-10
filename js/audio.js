let callbackActivo = null;
let flujoMicrofono = null;
let contextoAudio = null;
let fuenteAudio = null;
let analizador = null;
let temporizadorAudio = null;
let ultimoAplausoEn = 0;
let cantidadAplausos = 0;
let escuchandoAudio = false;
let datosAudio = null;

function mostrarEstadoAudio(mensaje, error = false) {
  const estado = document.querySelector("#audio-status");
  if (estado) {
    estado.textContent = mensaje;
    estado.setAttribute("aria-live", error ? "assertive" : "polite");
  }
}

function registrarAplauso() {
  const ahora = Date.now();
  if (ahora - ultimoAplausoEn < 180) {
    return;
  }

  ultimoAplausoEn = ahora;
  cantidadAplausos += 1;
  clearTimeout(temporizadorAudio);
  temporizadorAudio = setTimeout(() => {
    const aplausosDetectados = cantidadAplausos;
    cantidadAplausos = 0;
    if (aplausosDetectados === 1 || aplausosDetectados === 2) {
      callbackActivo({ sonido: aplausosDetectados === 1 ? "un_aplauso" : "dos_aplausos" });
      mostrarEstadoAudio(`Detectado: ${aplausosDetectados} aplauso${aplausosDetectados === 1 ? "" : "s"}.`);
    }
  }, 650);
}

function analizarMicrofono() {
  if (!analizador || !datosAudio || !escuchandoAudio) {
    return;
  }

  analizador.getFloatTimeDomainData(datosAudio);
  let sumaCuadrados = 0;
  for (let indice = 0; indice < datosAudio.length; indice += 1) {
    sumaCuadrados += datosAudio[indice] * datosAudio[indice];
  }
  const volumen = Math.sqrt(sumaCuadrados / datosAudio.length);
  if (volumen > 0.18) {
    registrarAplauso();
  }

  requestAnimationFrame(analizarMicrofono);
}

async function alternarMicrofono() {
  const boton = document.querySelector("#microphone-toggle");
  const indicador = document.querySelector("#microphone-indicator");

  if (escuchandoAudio) {
    escuchandoAudio = false;
    clearTimeout(temporizadorAudio);
    cantidadAplausos = 0;
    if (flujoMicrofono) {
      flujoMicrofono.getTracks().forEach((pista) => pista.stop());
      flujoMicrofono = null;
    }
    if (contextoAudio) {
      await contextoAudio.close();
      contextoAudio = null;
    }
    fuenteAudio = null;
    analizador = null;
    datosAudio = null;
    boton.textContent = "Activar micrófono";
    indicador.classList.remove("is-active");
    indicador.setAttribute("aria-label", "Micrófono desactivado");
    mostrarEstadoAudio("Micrófono desactivado.");
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    mostrarEstadoAudio("Este navegador no permite acceder al micrófono.", true);
    return;
  }

  try {
    flujoMicrofono = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ConstructorAudioContext = window.AudioContext || window.webkitAudioContext;
    if (!ConstructorAudioContext) {
      throw new Error("Web Audio API no está disponible en este navegador.");
    }
    contextoAudio = new ConstructorAudioContext();
    fuenteAudio = contextoAudio.createMediaStreamSource(flujoMicrofono);
    analizador = contextoAudio.createAnalyser();
    analizador.fftSize = 1024;
    datosAudio = new Float32Array(analizador.fftSize);
    fuenteAudio.connect(analizador);
    escuchandoAudio = true;
    boton.textContent = "Desactivar micrófono";
    indicador.classList.add("is-active");
    indicador.setAttribute("aria-label", "Micrófono activo");
    mostrarEstadoAudio("Micrófono activo. Da uno o dos aplausos para probar.");
    analizarMicrofono();
  } catch (error) {
    if (flujoMicrofono) {
      flujoMicrofono.getTracks().forEach((pista) => pista.stop());
      flujoMicrofono = null;
    }
    if (contextoAudio) {
      await contextoAudio.close();
      contextoAudio = null;
    }
    mostrarEstadoAudio(`No se pudo iniciar el micrófono: ${error.message}`, true);
  }
}

export function iniciarControlAudio(callbackComando) {
  callbackActivo = callbackComando;
  document.querySelector("#microphone-toggle").addEventListener("click", alternarMicrofono);
}

export function simularAplausos(cantidad, ambiente) {
  if (cantidad !== 1 && cantidad !== 2) {
    throw new Error("El simulador admite uno o dos aplausos.");
  }
  if (!callbackActivo) {
    throw new Error("El control por audio todavía no está inicializado.");
  }
  callbackActivo({
    sonido: cantidad === 1 ? "un_aplauso" : "dos_aplausos",
    ambiente
  });
}
