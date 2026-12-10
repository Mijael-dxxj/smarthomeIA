const RANGO_APLAUSO_HZ = [2200, 2800];
const UMBRAL_APLAUSO = 70;
const INTERVALO_MINIMO_MS = 140;
const VENTANA_DOBLE_MS = 550;

let callbackComando = null;
let elementosControl = null;
let detectorActivo = null;
let iniciandoMicrofono = false;
let listenerRegistrado = false;

export class ClapDetector {
  constructor(onDetection, onEnded = () => {}, onError = () => {}) {
    if (typeof onDetection !== "function") {
      throw new TypeError("ClapDetector requiere una función para comunicar detecciones.");
    }

    this.onDetection = onDetection;
    this.onEnded = onEnded;
    this.onError = onError;
    this.running = false;
    this.stream = null;
    this.audioContext = null;
    this.analyser = null;
    this.source = null;
    this.frequencyData = null;
    this.frameId = null;
    this.pendingClap = null;
    this.lastClapAt = 0;
    this.aboveThreshold = false;
    this.analyzeFrame = this.analyzeFrame.bind(this);
  }

  async start() {
    if (this.running || this.stream) {
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("El micrófono requiere HTTPS o localhost y un navegador compatible.");
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      throw new Error("Web Audio API no está disponible en este navegador.");
    }

    try {
      this.audioContext = new AudioContextConstructor();
      await this.audioContext.resume();
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.minDecibels = -90;
      this.analyser.maxDecibels = -10;
      this.analyser.smoothingTimeConstant = 0.2;
      this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
      this.source = this.audioContext.createMediaStreamSource(this.stream);
      this.source.connect(this.analyser);
      this.running = true;

      this.stream.getAudioTracks().forEach((pista) => {
        pista.addEventListener("ended", () => {
          if (!this.running) {
            return;
          }
          this.stop()
            .then(() => this.onEnded())
            .catch((error) => this.onError(error));
        }, { once: true });
      });

      this.frameId = requestAnimationFrame(this.analyzeFrame);
    } catch (error) {
      try {
        await this.stop();
      } catch (errorLimpieza) {
        throw new Error(`${error.message} No se pudieron limpiar todos los recursos: ${errorLimpieza.message}`);
      }
      throw error;
    }
  }

  stop() {
    this.running = false;
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    if (this.pendingClap !== null) {
      clearTimeout(this.pendingClap);
      this.pendingClap = null;
    }
    this.aboveThreshold = false;

    const stream = this.stream;
    this.stream = null;
    if (stream) {
      stream.getTracks().forEach((pista) => pista.stop());
    }

    const source = this.source;
    this.source = null;
    let errorLimpieza = null;
    if (source) {
      try {
        source.disconnect();
      } catch (error) {
        errorLimpieza = error;
      }
    }

    const contexto = this.audioContext;
    this.audioContext = null;
    this.analyser = null;
    this.frequencyData = null;
    if (contexto && contexto.state !== "closed") {
      return contexto.close().then(() => {
        if (errorLimpieza) {
          throw errorLimpieza;
        }
      });
    }
    if (errorLimpieza) {
      return Promise.reject(errorLimpieza);
    }
    return Promise.resolve();
  }

  analyzeFrame() {
    if (!this.running || !this.analyser || !this.frequencyData || !this.audioContext) {
      return;
    }

    this.analyser.getByteFrequencyData(this.frequencyData);
    const primerBin = Math.max(
      0,
      Math.floor((RANGO_APLAUSO_HZ[0] * this.analyser.fftSize) / this.audioContext.sampleRate)
    );
    const ultimoBin = Math.min(
      this.analyser.frequencyBinCount,
      Math.ceil((RANGO_APLAUSO_HZ[1] * this.analyser.fftSize) / this.audioContext.sampleRate)
    );

    let suma = 0;
    for (let indice = primerBin; indice < ultimoBin; indice += 1) {
      suma += this.frequencyData[indice];
    }
    const energia = ultimoBin > primerBin ? suma / (ultimoBin - primerBin) : 0;

    if (energia >= UMBRAL_APLAUSO && !this.aboveThreshold) {
      this.registrarAplauso();
      this.aboveThreshold = true;
    } else if (energia < UMBRAL_APLAUSO * 0.6) {
      this.aboveThreshold = false;
    }

    this.frameId = requestAnimationFrame(this.analyzeFrame);
  }

  registrarAplauso() {
    const ahora = Date.now();
    if (ahora - this.lastClapAt < INTERVALO_MINIMO_MS) {
      return;
    }
    this.lastClapAt = ahora;

    if (this.pendingClap !== null) {
      clearTimeout(this.pendingClap);
      this.pendingClap = null;
      this.onDetection("dos_aplausos");
      return;
    }

    this.pendingClap = setTimeout(() => {
      this.pendingClap = null;
      this.onDetection("un_aplauso");
    }, VENTANA_DOBLE_MS);
  }
}

function mostrarEstado(mensaje, esError = false) {
  const estado = elementosControl?.estado;
  if (!estado) {
    return;
  }
  estado.textContent = mensaje;
  estado.setAttribute("aria-live", esError ? "assertive" : "polite");
}

function establecerEstadoMicrofono(activo) {
  elementosControl.indicador.classList.toggle("is-active", activo);
  elementosControl.indicador.setAttribute(
    "aria-label",
    activo ? "Micrófono activo" : "Micrófono desactivado"
  );
  elementosControl.boton.textContent = activo ? "Desactivar micrófono" : "Activar micrófono";
  elementosControl.boton.setAttribute("aria-pressed", String(activo));
}

function obtenerAmbiente(ambiente) {
  const seleccionado = ambiente || document.querySelector("#ambiente-activo")?.value;
  if (!seleccionado) {
    throw new Error("No se encontró el ambiente activo.");
  }
  return seleccionado;
}

async function alternarMicrofono() {
  if (iniciandoMicrofono) {
    return;
  }
  iniciandoMicrofono = true;
  elementosControl.boton.disabled = true;

  if (detectorActivo) {
    const detector = detectorActivo;
    detectorActivo = null;
    try {
      await detector.stop();
      mostrarEstado("Micrófono desactivado.");
    } catch (error) {
      mostrarEstado(`Micrófono desactivado; error al cerrar recursos: ${error.message}`, true);
    } finally {
      establecerEstadoMicrofono(false);
      elementosControl.boton.disabled = false;
      iniciandoMicrofono = false;
    }
    return;
  }

  const detector = new ClapDetector(
    (sonido) => {
      mostrarEstado(`Detectado: ${sonido === "un_aplauso" ? "un aplauso" : "dos aplausos"}.`);
      callbackComando({ sonido, ambiente: obtenerAmbiente() });
    },
    () => {
      if (detectorActivo === detector) {
        detectorActivo = null;
        establecerEstadoMicrofono(false);
        mostrarEstado("El micrófono se desconectó.");
      }
    },
    (error) => {
      if (detectorActivo === detector) {
        detectorActivo = null;
      }
      establecerEstadoMicrofono(false);
      mostrarEstado(`No se pudo cerrar el micrófono: ${error.message}`, true);
    }
  );

  detectorActivo = detector;
  try {
    await detector.start();
    if (detectorActivo !== detector) {
      return;
    }
    establecerEstadoMicrofono(true);
    mostrarEstado("Micrófono activo. Da uno o dos aplausos para controlar los dispositivos.");
  } catch (error) {
    detectorActivo = null;
    establecerEstadoMicrofono(false);
    mostrarEstado(`No se pudo iniciar el micrófono: ${error.message}`, true);
  } finally {
    elementosControl.boton.disabled = false;
    iniciandoMicrofono = false;
  }
}

export function iniciarControlAudio(callback) {
  if (typeof callback !== "function") {
    throw new TypeError("El control de audio requiere una función callback.");
  }

  const boton = document.querySelector("#microphone-toggle");
  const indicador = document.querySelector("#microphone-indicator");
  const estado = document.querySelector("#audio-status");
  if (!boton || !indicador || !estado || !document.querySelector("#ambiente-activo")) {
    throw new Error("Faltan elementos requeridos para el control de audio en index.html.");
  }

  callbackComando = callback;
  elementosControl = { boton, indicador, estado };
  establecerEstadoMicrofono(false);

  if (!listenerRegistrado) {
    boton.addEventListener("click", () => {
      alternarMicrofono().catch((error) => {
        establecerEstadoMicrofono(false);
        mostrarEstado(`Error de audio: ${error.message}`, true);
      });
    });
    listenerRegistrado = true;
  }
}

export function simularAplausos(cantidad, ambiente) {
  if (cantidad !== 1 && cantidad !== 2) {
    throw new Error("El simulador admite uno o dos aplausos.");
  }
  if (typeof callbackComando !== "function") {
    throw new Error("El control de audio todavía no está inicializado.");
  }

  callbackComando({
    sonido: cantidad === 1 ? "un_aplauso" : "dos_aplausos",
    ambiente: obtenerAmbiente(ambiente)
  });
}
