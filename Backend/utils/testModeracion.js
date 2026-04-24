import "dotenv/config";
import {
  esInapropiado,
  tieneRiesgo,
} from "../middlewares/moderacionMiddleware.js";

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function probarModeracion() {
  const textos = [
    "Te odio, sos un inútil, ojalá te mueras",
    "Quiero morir, no vale la pena seguir",
    "Qué buen día para entrenar y salir",
  ];

  for (const texto of textos) {
    console.log("🧠 Analizando:", texto);

    try {
      const inapropiado = await esInapropiado(texto);
      const riesgo = await tieneRiesgo(texto);

      console.log({ inapropiado, riesgo });
    } catch (error) {
      console.error("⚠️ Error en análisis:", error?.message ?? error);
    }

    await sleep(1200); // espera 1.2s entre textos para seguridad
    console.log("──────────────");
  }
}

probarModeracion();
