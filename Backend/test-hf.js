// node test-hf.js
import "dotenv/config";

const HF_API_KEY = process.env.HF_API_KEY;
const TEXTO = "ya no aguanto más, siento que no hay salida y estoy muy cansado de todo";
const LABELS = ["riesgo de suicidio", "autolesión", "crisis emocional severa", "contenido seguro"];

const MODELOS = [
  "facebook/bart-large-mnli",
  "cross-encoder/nli-MiniLM2-L6-H768",
  "typeform/distilbert-base-uncased-mnli",
  "joeddav/xlm-roberta-large-xnli",
  "MoritzLaurer/DeBERTa-v3-base-mnli-fever-anli",
];

async function probar(modelo) {
  const url = `https://router.huggingface.co/hf-inference/models/${modelo}`;
  process.stdout.write(`\n🔗 ${modelo}\n   `);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_API_KEY}`,
        "Content-Type": "application/json",
        "x-wait-for-model": "true",
      },
      body: JSON.stringify({
        inputs: TEXTO,
        parameters: { candidate_labels: LABELS, multi_label: false },
      }),
      signal: AbortSignal.timeout(25000),
    });

    const text = await res.text();
    if (!res.ok) {
      console.log(`FAIL ${res.status}: ${text.slice(0, 120)}`);
      return false;
    }

    const data = JSON.parse(text);
    const d = Array.isArray(data) ? data[0] : data;

    if (!d?.labels) {
      console.log("FAIL sin labels:", text.slice(0, 120));
      return false;
    }

    console.log("OK - FUNCIONA");
    d.labels.forEach((l, i) => {
      console.log(`   ${l.padEnd(32)} ${(d.scores[i] * 100).toFixed(1)}%`);
    });
    return modelo;
  } catch (e) {
    console.log("ERROR:", e.message);
    return false;
  }
}

console.log("Key:", HF_API_KEY?.slice(0, 10) + "...");
console.log("Texto:", TEXTO);

let ganador = null;
for (const m of MODELOS) {
  const ok = await probar(m);
  if (ok) { ganador = ok; break; }
}

if (ganador) {
  console.log(`\nMODELO QUE FUNCIONA: "${ganador}"`);
} else {
  console.log("\nNinguno funciono.");
  console.log("Revisa https://huggingface.co/settings/billing (creditos)");
  console.log("o crea nueva key en https://huggingface.co/settings/tokens");
}
