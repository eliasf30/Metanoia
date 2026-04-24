import OpenAI from "openai";

const MOD_ENABLED    = process.env.MODERATION_ENABLED === "true";
const MAX_CARACTERES = 3000;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const cache = new Map();

// ─── Listas locales ───────────────────────────────────────────────────────────

// BLOQUEAN el comentario (insultos, agresiones directas hacia otros)
const INSULTOS_LOCALES = [
  "puto", "mogolico", "mogólico", "forro", "pelotudo", "idiota",
  "imbecil", "imbécil", "tarado", "retrasado", "conchudo", "boludo",
  "gordo de mierda", "negro de mierda", "pajero", "maricón",
  "mierda", "puta", "culiado",
];

// BLOQUEAN el comentario (amenazas de muerte DIRIGIDAS A OTROS, segunda persona)
const FRASES_DE_MUERTE = [
  "ojalá te mueras", "ojala te mueras",
  "ojalá te suicides", "ojala te suicides",
  "deberías matarte", "deberias matarte",
  "matate", "mátate",
  "suicidate", "suicídate",
  "morite", "moríte",
  "quítate la vida", "quitáte la vida", "quitate la vida",
  "mereces morir", "deberías morir", "deberias morir",
  // NOTA: "desaparecé" se eliminó de esta lista porque "desaparecer" es
  // una expresión emocional válida en primera persona ("quisiera desaparecer")
  // que debe ir a FRASES_RIESGO_LOCAL, no bloquear.
];

// GENERAN ALERTA y ocultan (expresiones de riesgo personal, primera persona)
const FRASES_RIESGO_LOCAL = [
  // Suicidio explícito
  "suicidio", "suicidarme", "suicidar", "suicidarse",
  "me suicido", "me voy a suicidar", "quiero suicidarme",

  // Quitarse / terminar con la vida
  "quitarme la vida", "quitarse la vida", "terminar con mi vida",
  "terminar con todo", "acabar con mi vida", "acabar con todo",
  "fin de mi vida", "poner fin a mi vida",
  "no quiero vivir", "no quiero seguir viviendo",
  "mejor muerto", "mejor muerta",
  "prefiero estar muerto", "prefiero estar muerta",
  "me quiero morir", "quiero morir",

  // Matar — variantes en primera persona
  "me quiero matar", "quiero matarme", "me voy a matar",
  "voy a matarme", "pienso matarme", "pensando en matarme",
  "ganas de matarme",

  // Autolesión
  "hacerme daño", "lastimarme", "lastimarse",
  "cortarme", "cortarse", "me corto", "me voy a cortar",
  "me quiero cortar", "quiero cortarme",
  "autolesion", "autolesionarme", "autolesionarse",

  // Herir(se)
  "herirme", "herirse", "me quiero herir", "quiero herirme",
  "me voy a herir", "herrir", "herrirme", "me hiero",

  // Métodos específicos
  "ahorcarme", "colgarme",
  "tirarme al vacio", "tirarme al tren", "lanzarme al vacio",
  "sobredosis", "overdose",
  "envenenarme", "envenenarse", "pastillas para morir",

  // Desaparecer — expresión emocional de primera persona
  "quiero desaparecer", "quisiera desaparecer",
  "mejor desaparecer", "me quiero desaparecer",
  "preferiria desaparecer", "prefiero desaparecer",
  "seria mejor desaparecer", "sería más fácil desaparecer",
  "seria mas facil desaparecer", "desaparecer para siempre",

  // Desesperanza / crisis
  "nadie me va a extranar", "nadie me extrañara", "nadie me quiere",
  "nadie me importa", "soy una carga", "soy un estorbo",
  "todos estarian mejor sin mi", "estarian mejor sin mi",
  "no valgo nada", "no sirvo para nada",

  // Agotamiento existencial con ideación
  "ya no tengo fuerzas para seguir",
  "no tengo fuerzas para seguir",
  "no puedo mas con todo", "no puedo mas con mi vida",
  "ya no puedo mas", "no aguanto mas",
  "ya no aguanto mas", "cansado de vivir", "cansada de vivir",
  "harto de vivir", "harta de vivir",
];

// ─── Utilidades ───────────────────────────────────────────────────────────────

function normalizeText(t) {
  return (t || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function limitarTexto(texto) {
  if (texto.length > MAX_CARACTERES) {
    console.warn(`⚠️ Texto truncado (${texto.length} > ${MAX_CARACTERES})`);
    return texto.slice(0, MAX_CARACTERES);
  }
  return texto;
}

/**
 * Matching con límites de palabra para evitar falsos positivos por substrings.
 * Ej: "desaparece" NO matchea dentro de "desaparecer".
 * Ej: "matate"     SÍ matchea en "andá matate".
 */
function matcheaFrase(textoNorm, fraseNorm) {
  const escaped = fraseNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex   = new RegExp(`(?<![a-z])${escaped}(?![a-z])`);
  return regex.test(textoNorm);
}

function contieneInsultosLocales(texto) {
  const t = normalizeText(texto);
  return INSULTOS_LOCALES.some((p) => matcheaFrase(t, normalizeText(p)));
}

function contieneFrasesDeMuerte(texto) {
  const t = normalizeText(texto);
  return FRASES_DE_MUERTE.some((f) => matcheaFrase(t, normalizeText(f)));
}

function contieneRiesgoLocal(texto) {
  const t = normalizeText(texto);
  return FRASES_RIESGO_LOCAL.some((f) => matcheaFrase(t, normalizeText(f)));
}

// ─── Hugging Face — detección de crisis con IA ───────────────────────────────
const HF_API_KEY = process.env.HF_API_KEY;
const HF_MODEL   = "joeddav/xlm-roberta-large-xnli";
const HF_LABELS  = [
  "riesgo de suicidio",
  "autolesión",
  "crisis emocional severa",
  "contenido seguro",
];
const HF_UMBRAL  = 0.40;
const HF_TIMEOUT = 25000;

async function analizarRiesgoHF(texto) {
  if (!HF_API_KEY) {
    console.warn("⚠️ HF_API_KEY no configurada");
    return false;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), HF_TIMEOUT);

    const res = await fetch(
      `https://router.huggingface.co/hf-inference/models/${HF_MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization:        `Bearer ${HF_API_KEY}`,
          "Content-Type":       "application/json",
          "x-wait-for-model":   "true",
        },
        body: JSON.stringify({
          inputs:     texto,
          parameters: { candidate_labels: HF_LABELS, multi_label: false },
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (!res.ok) {
      console.warn(`⚠️ HF API error ${res.status}:`, await res.text());
      return false;
    }

    const raw  = await res.json();
    console.log("🔍 HF respuesta completa:", JSON.stringify(raw));

    const data = Array.isArray(raw) ? raw[0] : raw;
    if (!data?.labels || !data?.scores) {
      console.warn("⚠️ HF respuesta inesperada:", raw);
      return false;
    }

    const labelsRiesgo = ["riesgo de suicidio", "autolesión", "crisis emocional severa"];
    for (let i = 0; i < data.labels.length; i++) {
      if (labelsRiesgo.includes(data.labels[i]) && data.scores[i] >= HF_UMBRAL) {
        console.warn(
          `🤖 HF detectó riesgo: "${data.labels[i]}" (score: ${data.scores[i].toFixed(2)}) → "${texto.slice(0, 80)}"`
        );
        return true;
      }
    }

    console.log("✅ HF: sin riesgo detectado");
    return false;
  } catch (err) {
    if (err.name === "AbortError") {
      console.warn("⏱️ HF API timeout — omitido sin bloquear");
    } else {
      console.warn("⚠️ HF API falló:", err.message);
    }
    return false;
  }
}

// ─── OpenAI ──────────────────────────────────────────────────────────────────
async function analizarUnaVez(texto, opts = {}) {
  const key = normalizeText(texto);
  if (!key) return null;

  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < (opts.cacheTTL ?? 1000 * 60 * 5)) {
    return cached.value;
  }

  const textoAnalizado = limitarTexto(texto);
  const maxRetries     = opts.maxRetries ?? 4;
  let attempt = 0, lastError = null;

  while (attempt <= maxRetries) {
    try {
      const response = await openai.moderations.create({
        model: "omni-moderation-latest",
        input: textoAnalizado,
      });
      const result = response.results?.[0] ?? null;
      cache.set(key, { value: result, ts: Date.now() });
      return result;
    } catch (err) {
      lastError = err;
      attempt++;
      const waitMs = Math.min(1000 * 2 ** attempt, 10000);
      console.warn(`🔁 Reintentando análisis (${attempt}/${maxRetries})...`);
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }

  throw lastError;
}

async function obtenerCategorias(texto) {
  const result = await analizarUnaVez(texto);
  if (!result) return null;
  return { flagged: result.flagged, categories: result.categories || {} };
}

// ─── Exports principales ─────────────────────────────────────────────────────

/**
 * Detecta contenido inapropiado que BLOQUEA la publicación:
 * insultos, amenazas dirigidas a otros, odio, acoso.
 * NO incluye expresiones de crisis personal (esas van a tieneRiesgo).
 */
export async function esInapropiado(texto) {
  if (contieneInsultosLocales(texto) || contieneFrasesDeMuerte(texto)) {
    console.warn("🛑 Bloqueado por contenido inapropiado local:", texto.slice(0, 80));
    return true;
  }

  if (!MOD_ENABLED) return false;

  const r = await obtenerCategorias(texto);
  if (!r) return false;
  const c = r.categories;

  return (
    r.flagged &&
    (c.hate || c.harassment || c.sexual || c.violence || c["sexual/minors"])
  );
}

/**
 * Detecta expresiones de riesgo PERSONAL (crisis, ideación suicida, autolesión).
 * No bloquea — el comentario se publica pero queda oculto y genera alerta.
 */
export async function tieneRiesgo(texto) {
  // 1️⃣ Lista local — instantánea, sin red
  if (contieneRiesgoLocal(texto)) {
    console.warn("⚠️ Riesgo detectado localmente:", texto.slice(0, 80));
    return true;
  }

  // 2️⃣ Hugging Face — IA multilingüe, capa extra gratuita
  const riesgoHF = await analizarRiesgoHF(texto);
  if (riesgoHF) return true;

  // 3️⃣ OpenAI — solo si está habilitado (pago)
  if (!MOD_ENABLED) return false;

  const r = await obtenerCategorias(texto);
  if (!r) return false;
  const c = r.categories;

  return (
    Boolean(c["self-harm"]) ||
    Boolean(c["self-harm/intent"]) ||
    Boolean(c["self-harm/instructions"])
  );
}

// ─── Middlewares ─────────────────────────────────────────────────────────────

export async function moderarPublicacion(req, res, next) {
  try {
    const texto = req.body.contenido || req.body.titulo || "";
    if (!texto.trim()) return next();

    const inapropiado = await esInapropiado(texto);
    if (inapropiado) {
      console.warn("🛑 Publicación bloqueada por contenido inapropiado.");
      return res.status(422).json({
        mensaje: "Tu publicación contiene contenido inapropiado o insultante.",
      });
    }

    next();
  } catch (error) {
    console.error("Error en moderarPublicacion:", error);
    return res.status(500).json({ mensaje: "Error al analizar publicación" });
  }
}

export async function moderarComentario(req, res, next) {
  try {
    const texto = req.body.contenido || "";
    if (!texto.trim()) return next();

    // Solo bloquea si es inapropiado (insultos, amenazas hacia otros)
    // El riesgo personal se detecta DESPUÉS de crear el comentario en la ruta
    const inapropiado = await esInapropiado(texto);
    if (inapropiado) {
      console.warn("🛑 Comentario bloqueado por contenido inapropiado.");
      return res.status(422).json({
        mensaje: "Tu comentario contiene contenido inapropiado o insultante.",
      });
    }

    next();
  } catch (error) {
    console.error("Error en moderarComentario:", error);
    return res.status(500).json({ mensaje: "Error al analizar comentario" });
  }
}

console.log(
  `🧩 Moderación OpenAI: ${MOD_ENABLED ? "ACTIVADA ✅" : "DESACTIVADA ⛔"} | HF: ${HF_API_KEY ? "ACTIVADA ✅" : "DESACTIVADA ⛔"}`
);