import { actualizarVistaCasa } from "./casa.js";
import { iniciarControlAudio, simularAplausos } from "./audio.js";
import { iniciarControlGestos, simularGesto } from "./gestos.js";
import { procesarComando } from "./dispositivos.js";

function iniciarAplicacion() {
  const selectorAmbiente = document.querySelector("#ambiente-activo");
  const habitaciones = document.querySelectorAll("[data-ambiente]");
  const estadoInicial = {
    sala: { luz: "apagado", tv: "apagado", ventilador: "apagado" },
    cocina: { luz: "apagado", microondas: "apagado", puerta: "cerrado" },
    dormitorio: { luz: "apagado", cortinas: "cerrado", ventilador: "apagado" }
  };
  const enviarComando = (comando) => {
    const ambiente = comando.ambiente || selectorAmbiente.value;
    procesarComando({ ...comando, ambiente });
  };

  selectorAmbiente.addEventListener("change", () => {
    habitaciones.forEach((habitacion) => {
      const activa = habitacion.dataset.ambiente === selectorAmbiente.value;
      habitacion.hidden = !activa;
      habitacion.classList.toggle("is-active", activa);
    });
  });

  iniciarControlGestos(enviarComando);
  iniciarControlAudio(enviarComando);

  document.querySelectorAll("[data-simular-gesto]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularGesto(boton.dataset.simularGesto, selectorAmbiente.value);
    });
  });

  document.querySelectorAll("[data-simular-aplausos]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularAplausos(Number(boton.dataset.simularAplausos), selectorAmbiente.value);
    });
  });

  actualizarVistaCasa(estadoInicial);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarAplicacion, { once: true });
} else {
  iniciarAplicacion();
}
