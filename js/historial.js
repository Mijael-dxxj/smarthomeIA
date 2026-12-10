const MAXIMO_EVENTOS = 50;

function etiquetaAccion(accion) {
  const etiquetas = {
    encendido: "encendido",
    apagado: "apagado",
    abierto: "abierto",
    cerrado: "cerrado"
  };
  return etiquetas[accion] || accion;
}

export function agregarHistorial({ origen, detalle, ambiente, artefacto, accion }) {
  const lista = document.querySelector("#historial-acciones");
  const contador = document.querySelector("#history-count");
  if (!lista || !contador) {
    throw new Error("No se encontró el contenedor del historial en la página.");
  }

  const vacio = lista.querySelector(".history-empty");
  if (vacio) {
    vacio.remove();
  }

  const ahora = new Date();
  const hora = new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(ahora);
  const entrada = document.createElement("li");
  entrada.className = "history-entry";

  const descripcion = document.createElement("p");
  descripcion.textContent = `${artefacto} ${etiquetaAccion(accion)}`;

  const momento = document.createElement("time");
  momento.dateTime = ahora.toISOString();
  momento.textContent = hora;

  const metadatos = document.createElement("div");
  metadatos.className = "history-meta";
  metadatos.textContent = `${ambiente} · ${origen} (${detalle.replaceAll("_", " ")})`;

  entrada.append(descripcion, momento, metadatos);
  lista.prepend(entrada);

  while (lista.querySelectorAll(".history-entry").length > MAXIMO_EVENTOS) {
    lista.lastElementChild.remove();
  }
  contador.textContent = String(lista.querySelectorAll(".history-entry").length);
  contador.setAttribute("aria-label", `${contador.textContent} eventos registrados`);
}
