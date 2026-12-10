import { actualizarVistaCasa, iniciarCasa, obtenerAmbienteActivo } from "./casa.js";
import { iniciarControlAudio, simularAplausos } from "./audio.js";
import { iniciarControlGestos, simularGesto } from "./gestos.js";
import { procesarComando } from "./dispositivos.js";
import { agregarHistorial } from "./historial.js";

function iniciarAplicacion() {
  iniciarCasa();

  const enviarComando = (comando) => {
    const ambiente = comando.ambiente || obtenerAmbienteActivo();
    try {
      const { estado, evento } = procesarComando({ ...comando, ambiente });
      if (!evento) {
        const estadoComando = document.querySelector(
          comando.gesto ? "#gesture-status" : "#audio-status"
        );
        if (estadoComando) {
          const entrada = comando.gesto || comando.sonido || "comando";
          estadoComando.textContent = `No hay una acción asignada a "${entrada}" en ${ambiente}.`;
        }
        return;
      }

      actualizarVistaCasa(estado);
      agregarHistorial(evento);
    } catch (error) {
      const estadoComando = document.querySelector(
        comando.gesto ? "#gesture-status" : "#audio-status"
      );
      if (estadoComando) {
        estadoComando.textContent = `No se pudo ejecutar el comando: ${error.message}`;
      }
    }
  };

  iniciarControlGestos(enviarComando);
  iniciarControlAudio(enviarComando);

  document.querySelectorAll("[data-simular-gesto]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularGesto(boton.dataset.simularGesto, obtenerAmbienteActivo());
    });
  });

  document.querySelectorAll("[data-simular-aplausos]").forEach((boton) => {
    boton.addEventListener("click", () => {
      simularAplausos(Number(boton.dataset.simularAplausos), obtenerAmbienteActivo());
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", iniciarAplicacion, { once: true });
} else {
  iniciarAplicacion();
}
