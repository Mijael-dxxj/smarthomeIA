const CLASES_ESTADO = ["encendido", "apagado", "abierto", "cerrado"];
const ETIQUETAS_ESTADO = {
  encendido: "Encendido",
  apagado: "Apagado",
  abierto: "Abierto",
  cerrado: "Cerrado"
};

const estadoCasa = {
  sala: { luz: "apagado", tv: "apagado", ventilador: "apagado" },
  cocina: { luz: "apagado", microondas: "apagado", puerta: "cerrado" },
  dormitorio: { luz: "apagado", cortinas: "cerrado", ventilador: "apagado" }
};

let ambienteActivo = "sala";

export function obtenerEstadoCasa() {
  return Object.fromEntries(
    Object.entries(estadoCasa).map(([ambiente, dispositivos]) => [ambiente, { ...dispositivos }])
  );
}

export function obtenerAmbienteActivo() {
  return ambienteActivo;
}

export function obtenerEstadoDispositivo(ambiente, artefacto) {
  if (!Object.hasOwn(estadoCasa, ambiente)) {
    throw new Error(`Ambiente no reconocido: ${ambiente}`);
  }
  if (!Object.hasOwn(estadoCasa[ambiente], artefacto)) {
    throw new Error(`El artefacto "${artefacto}" no existe en "${ambiente}".`);
  }
  return estadoCasa[ambiente][artefacto];
}

export function guardarEstadoDispositivo(ambiente, artefacto, estado) {
  obtenerEstadoDispositivo(ambiente, artefacto);
  estadoCasa[ambiente][artefacto] = estado;
}

export function iniciarCasa() {
  const selector = document.querySelector("#ambiente-activo");
  const habitaciones = document.querySelectorAll(".room[data-ambiente]");

  function cambiarAmbiente() {
    if (Object.hasOwn(estadoCasa, selector.value)) {
      ambienteActivo = selector.value;
    } else {
      selector.value = ambienteActivo;
    }
    habitaciones.forEach((habitacion) => {
      const activa = habitacion.dataset.ambiente === ambienteActivo;
      habitacion.hidden = !activa;
      habitacion.classList.toggle("is-active", activa);
    });
  }

  selector.addEventListener("change", cambiarAmbiente);
  cambiarAmbiente();
  actualizarVistaCasa();
}

export function actualizarVistaCasa(estado = estadoCasa) {
  document.querySelectorAll(".room[data-ambiente]").forEach((habitacion) => {
    const ambiente = habitacion.dataset.ambiente;
    const dispositivos = estado[ambiente];

    if (!dispositivos) {
      return;
    }

    habitacion.querySelectorAll(".device-card[data-artefacto]").forEach((tarjeta) => {
      const valor = dispositivos[tarjeta.dataset.artefacto];
      if (!CLASES_ESTADO.includes(valor)) {
        return;
      }

      tarjeta.classList.remove(...CLASES_ESTADO);
      tarjeta.classList.add(valor);
      const etiqueta = tarjeta.querySelector(".device-state");
      if (etiqueta) {
        etiqueta.textContent = ETIQUETAS_ESTADO[valor];
      }
    });
  });
}

export function probarClaseDispositivo(ambiente, artefacto, estado) {
  if (!CLASES_ESTADO.includes(estado)) {
    throw new Error(`Estado de prueba no válido: ${estado}`);
  }

  const tarjetas = Array.from(
    document.querySelectorAll(".room[data-ambiente] .device-card[data-artefacto]")
  ).filter((elemento) => (
    elemento.closest(".room").dataset.ambiente === ambiente
    && elemento.dataset.artefacto === artefacto
  ));

  if (tarjetas.length === 0) {
    throw new Error(`No existe el artefacto "${artefacto}" en el ambiente "${ambiente}".`);
  }

  tarjetas.forEach((tarjeta) => {
    tarjeta.classList.remove(...CLASES_ESTADO);
    tarjeta.classList.add(estado);
    const etiqueta = tarjeta.querySelector(".device-state");
    if (etiqueta) {
      etiqueta.textContent = ETIQUETAS_ESTADO[estado];
    }
  });
}

export function probarEstadosCasa() {
  probarClaseDispositivo("sala", "luz", "encendido");
  probarClaseDispositivo("cocina", "puerta", "abierto");
  probarClaseDispositivo("dormitorio", "cortinas", "cerrado");
}
