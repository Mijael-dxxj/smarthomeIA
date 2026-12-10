import {
  guardarEstadoDispositivo,
  obtenerEstadoCasa,
  obtenerEstadoDispositivo
} from "./casa.js";

const COMANDOS_GESTO = {
  sala: {
    pulgar_arriba: { artefacto: "tv", accion: "encender" },
    pulgar_abajo: { artefacto: "tv", accion: "apagar" },
    palma_abierta: { artefacto: "ventilador", accion: "encender" },
    puño: { artefacto: "ventilador", accion: "apagar" }
  },
  cocina: {
    ok: { artefacto: "microondas", accion: "encender" },
    puño: { artefacto: "microondas", accion: "apagar" },
    dos_dedos: { artefacto: "puerta", accion: "abrir" },
    palma_abierta: { artefacto: "puerta", accion: "cerrar" }
  },
  dormitorio: {
    pulgar_arriba: { artefacto: "ventilador", accion: "encender" },
    pulgar_abajo: { artefacto: "ventilador", accion: "apagar" },
    mano_derecha: { artefacto: "cortinas", accion: "abrir" },
    mano_izquierda: { artefacto: "cortinas", accion: "cerrar" }
  }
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

    const comandoAmbiente = COMANDOS_GESTO[ambiente]?.[gesto];
    if (!comandoAmbiente) {
      if (!COMANDOS_GESTO[ambiente]) {
        throw new Error(`Ambiente no reconocido: ${ambiente}`);
      }
      return null;
    }
    return comandoAmbiente;
  }

  if (sonido === "un_aplauso") {
    return { artefacto: "luz", accion: "encender" };
  }
  if (sonido === "dos_aplausos") {
    return { artefacto: "luz", accion: "apagar" };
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
