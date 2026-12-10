import {
  guardarEstadoDispositivo,
  obtenerEstadoCasa,
  obtenerEstadoDispositivo
} from "./casa.js";

const DISPOSITIVO_SECUNDARIO = {
  sala: "tv",
  cocina: "microondas",
  dormitorio: "cortinas"
};

const ESTADOS_ENERGIA = ["apagado", "encendido"];
const ESTADOS_APERTURA = ["cerrado", "abierto"];
const ESTADO_POR_ACCION = new Map([
  ["encender", "encendido"],
  ["apagar", "apagado"],
  ["activar", "encendido"],
  ["desactivar", "apagado"],
  ["abrir", "abierto"],
  ["cerrar", "cerrado"]
]);

export function ejecutarAccionDispositivo({ ambiente, artefacto, accion }) {
  const estadoActual = obtenerEstadoDispositivo(ambiente, artefacto);
  const estadosPermitidos = ESTADOS_APERTURA.includes(estadoActual)
    ? ESTADOS_APERTURA
    : ESTADOS_ENERGIA;
  const nuevoEstado = accion === "alternar"
    ? estadosPermitidos.find((estado) => estado !== estadoActual)
    : ESTADO_POR_ACCION.get(accion) ?? accion;

  if (!estadosPermitidos.includes(nuevoEstado)) {
    throw new Error(`La acción "${accion}" no es válida para "${artefacto}".`);
  }

  guardarEstadoDispositivo(ambiente, artefacto, nuevoEstado);
  return nuevoEstado;
}

function resolverComando({ gesto, sonido, ambiente }) {
  if (gesto) {
    if (gesto === "palma_abierta") {
      return { artefacto: "luz", accion: "encender" };
    }
    if (gesto === "puño") {
      return { artefacto: "luz", accion: "apagar" };
    }
    if (gesto === "abrir" || gesto === "cerrar") {
      const dispositivos = obtenerEstadoCasa()[ambiente];
      if (!dispositivos) {
        throw new Error(`Ambiente no reconocido: ${ambiente}`);
      }
      const artefacto = ["puerta", "cortinas"].find((candidato) => (
        Object.hasOwn(dispositivos, candidato)
      ));
      if (!artefacto) {
        return null;
      }
      return { artefacto, accion: gesto };
    }
    throw new Error(`Gesto no reconocido: ${gesto}`);
  }

  if (sonido === "un_aplauso") {
    return { artefacto: "luz", accion: "alternar" };
  }
  if (sonido === "dos_aplausos") {
    return { artefacto: DISPOSITIVO_SECUNDARIO[ambiente], accion: "alternar" };
  }
  throw new Error("El comando debe incluir un gesto o un sonido reconocido.");
}

export function procesarComando({ gesto, sonido, ambiente }) {
  const comando = resolverComando({ gesto, sonido, ambiente });
  if (!comando) {
    return { estado: obtenerEstadoCasa(), evento: null };
  }
  const accion = ejecutarAccionDispositivo({ ambiente, ...comando });

  const evento = {
    origen: gesto ? "Gesto" : "Audio",
    detalle: gesto || sonido,
    ambiente,
    artefacto: comando.artefacto,
    accion
  };
  return { estado: obtenerEstadoCasa(), evento };
}
