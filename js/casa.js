const CLASES_ESTADO = ["encendido", "apagado", "abierto", "cerrado"];
const ETIQUETAS_ESTADO = {
  encendido: "Encendido",
  apagado: "Apagado",
  abierto: "Abierto",
  cerrado: "Cerrado"
};

export function actualizarVistaCasa(estado) {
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

  const tarjeta = Array.from(
    document.querySelectorAll(".room[data-ambiente] .device-card[data-artefacto]")
  ).find((elemento) => (
    elemento.closest(".room").dataset.ambiente === ambiente
    && elemento.dataset.artefacto === artefacto
  ));

  if (!tarjeta) {
    throw new Error(`No existe el artefacto "${artefacto}" en el ambiente "${ambiente}".`);
  }

  tarjeta.classList.remove(...CLASES_ESTADO);
  tarjeta.classList.add(estado);
  const etiqueta = tarjeta.querySelector(".device-state");
  if (etiqueta) {
    etiqueta.textContent = ETIQUETAS_ESTADO[estado];
  }
}

export function probarEstadosCasa() {
  probarClaseDispositivo("sala", "luz", "encendido");
  probarClaseDispositivo("cocina", "puerta", "abierto");
  probarClaseDispositivo("dormitorio", "cortinas", "cerrado");
}
