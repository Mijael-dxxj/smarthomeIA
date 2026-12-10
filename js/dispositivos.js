import { actualizarVistaCasa } from "./casa.js";
import { agregarHistorial } from "./historial.js";

const estadoCasa = {
  sala: { luz: "apagado", tv: "apagado", ventilador: "apagado" },
  cocina: { luz: "apagado", microondas: "apagado", puerta: "cerrado" },
  dormitorio: { luz: "apagado", cortinas: "cerrado", ventilador: "apagado" }
};

const DISPOSITIVO_SECUNDARIO = {
  sala: "tv",
  cocina: "microondas",
  dormitorio: "cortinas"
};

function alternarEstado(actual) {
  if (actual === "encendido") {
    return "apagado";
  }
  if (actual === "apagado") {
    return "encendido";
  }
  if (actual === "abierto") {
    return "cerrado";
  }
  if (actual === "cerrado") {
    return "abierto";
  }
  throw new Error(`No se puede alternar el estado "${actual}".`);
}

function resolverComando({ gesto, sonido, ambiente }) {
  if (gesto) {
    if (gesto === "palma_abierta") {
      return { artefacto: "luz", accion: "encendido" };
    }
    if (gesto === "puño") {
      return { artefacto: "luz", accion: "apagado" };
    }
    if (gesto === "abrir" || gesto === "cerrar") {
      const artefacto = ambiente === "cocina" ? "puerta" : "cortinas";
      return { artefacto, accion: gesto === "abrir" ? "abierto" : "cerrado" };
    }
    throw new Error(`Gesto no reconocido: ${gesto}`);
  }

  if (sonido === "un_aplauso") {
    return { artefacto: "luz", alternar: true };
  }
  if (sonido === "dos_aplausos") {
    return { artefacto: DISPOSITIVO_SECUNDARIO[ambiente], alternar: true };
  }
  throw new Error("El comando debe incluir un gesto o un sonido reconocido.");
}

export function procesarComando({ gesto, sonido, ambiente }) {
  if (!Object.prototype.hasOwnProperty.call(estadoCasa, ambiente)) {
    throw new Error(`Ambiente no reconocido: ${ambiente}`);
  }

  const comando = resolverComando({ gesto, sonido, ambiente });
  const estadoActual = estadoCasa[ambiente][comando.artefacto];
  if (estadoActual === undefined) {
    throw new Error(`El artefacto "${comando.artefacto}" no existe en "${ambiente}".`);
  }

  const accion = comando.alternar ? alternarEstado(estadoActual) : comando.accion;
  estadoCasa[ambiente][comando.artefacto] = accion;
  actualizarVistaCasa(estadoCasa);

  const evento = {
    origen: gesto ? "Gesto" : "Audio",
    detalle: gesto || sonido,
    ambiente,
    artefacto: comando.artefacto,
    accion
  };
  agregarHistorial(evento);
  return { estado: estadoCasa, evento };
}
