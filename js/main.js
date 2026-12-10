import { actualizarVistaCasa, iniciarCasa, obtenerAmbienteActivo } from "./casa.js";
import { iniciarControlAudio, simularAplausos } from "./audio.js";
import { iniciarControlGestos, simularGesto } from "./gestos.js";
import { procesarComando } from "./dispositivos.js";
import { agregarHistorial } from "./historial.js";

function iniciarAplicacion() {
  iniciarCasa();

  const enviarComando = (comando) => {
    const ambiente = comando.ambiente || obtenerAmbienteActivo();
    const { estado, evento } = procesarComando({ ...comando, ambiente });
    actualizarVistaCasa(estado);
    agregarHistorial(evento);
  };

  iniciarControlGestos(enviarComando);
  iniciarControlAudio(enviarComando);

  document.querySelectorAll("[data-simular-gesto]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularGesto(boton.dataset.simularGesto);
    });
  });

  document.querySelectorAll("[data-simular-aplausos]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularAplausos(Number(boton.dataset.simularAplausos));
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarAplicacion, { once: true });
} else {
  iniciarAplicacion();
}
