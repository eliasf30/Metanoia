// Metanoia/Backend/routes/validacionMatricula.routes.js
import { Router } from "express";
import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

const router = Router();

const CPPC_URL =
  "https://www.ceni.net.ar/cppc-backoffice/autogestionmatriculas/bandeja-nomina-registros-mesa-ayuda.php";

// ===== Helpers =====
const norm = (s = "") =>
  s
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const mat6 = (s = "") =>
  String(s).replace(/\D+/g, "").padStart(6, "0").slice(-6);

// 🟢 NUEVO: Función para encontrar el ejecutable de Chrome en cualquier entorno
function getChromeExecutablePath() {
  if (process.platform === "win32") return undefined; // En Windows usa el por defecto

  const chromeBinDir = path.join(process.cwd(), "chrome-bin");
  
  if (!fs.existsSync(chromeBinDir)) return undefined;

  // Buscamos recursivamente el archivo 'chrome' dentro de chrome-bin
  const findBinary = (dir) => {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (fs.statSync(fullPath).isDirectory()) {
        const found = findBinary(fullPath);
        if (found) return found;
      } else {
        // En Linux, el ejecutable se llama 'chrome' y no tiene extensión
        if (file === "chrome" && !fullPath.includes(".json")) {
          return fullPath;
        }
      }
    }
    return null;
  };

  return findBinary(chromeBinDir);
}

async function ensureDebugDir() {
  const outDir = path.join(process.cwd(), "debug");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  return outDir;
}

async function saveDebug(page, tag, extra = null) {
  if (process.env.VALIDAR_DEBUG !== "1") return;
  const outDir = await ensureDebugDir();
  const ts = Date.now();
  try {
    await page.screenshot({
      path: path.join(outDir, `${tag}_${ts}.png`),
      fullPage: true,
    });
    const html = await page.content();
    fs.writeFileSync(path.join(outDir, `${tag}_${ts}.html`), html, "utf8");
    if (extra) {
      fs.writeFileSync(
        path.join(outDir, `${tag}_${ts}.json`),
        JSON.stringify(extra, null, 2),
        "utf8"
      );
    }
  } catch (err) {
    console.error("Error guardando debug:", err);
  }
}

async function setValueAndTrigger(page, selector, value) {
  await page.$eval(selector, (el) => (el.value = ""));
  if (value !== undefined && value !== null) {
    await page.type(selector, String(value), { delay: 15 });
  }
  await page.$eval(selector, (el) => {
    ["input", "change", "keyup", "blur"].forEach((t) =>
      el.dispatchEvent(new Event(t, { bubbles: true }))
    );
  });
}

router.post("/", async (req, res) => {
  const { nombre, apellido, matricula } = req.body || {};
  if (!nombre || !apellido || !matricula) {
    return res.status(200).json({
      ok: false,
      motivo: "Faltan nombre, apellido o matrícula para validar.",
    });
  }

  let browser;
  try {
    // 🟢 OBTENER RUTA EXACTA
    const executablePath = getChromeExecutablePath();
    
    console.log(`[Puppeteer] Sistema: ${process.platform}`);
    console.log(`[Puppeteer] Ejecutable: ${executablePath || 'AUTOMÁTICO'}`);

    browser = await puppeteer.launch({
      headless: "new",
      executablePath, // 👈 Pasamos la ruta directa encontrada
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
        "--disable-dev-shm-usage",
        "--single-process",
      ],
    });

    const page = await browser.newPage();

    // Stealth básico
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => undefined });
      window.chrome = { runtime: {} };
      Object.defineProperty(navigator, "languages", {
        get: () => ["es-AR", "es", "en-US", "en"],
      });
    });

    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    const captured = [];
    page.on("response", async (resp) => {
      try {
        const url = resp.url();
        if (!url.includes("/cppc-backoffice/")) return;
        const headers = resp.headers();
        const ct = headers["content-type"] || headers["Content-Type"] || "";
        if (ct.includes("text") || ct.includes("json") || ct.includes("html")) {
          const text = await resp.text();
          captured.push({ url, text });
        }
      } catch {}
    });

    await page.goto(CPPC_URL, { waitUntil: "networkidle2", timeout: 60000 });
    
    const SEL = {
      ape: "#edtTomador",
      nom: "#edtTomador1",
      mat: "#edtTomador2",
      buscar: "#btnBuscar",
      cont: "#contePrincipal",
      filas: "#contePrincipal table tbody tr",
    };

    await page.waitForSelector(SEL.mat, { timeout: 25000 });

    const matUserDigits = String(matricula).replace(/\D+/g, "");
    const matForSite = matUserDigits.replace(/^0+/, "") || "0";

    await setValueAndTrigger(page, SEL.ape, "");
    await setValueAndTrigger(page, SEL.nom, "");
    await setValueAndTrigger(page, SEL.mat, matForSite);

    if (await page.$(SEL.buscar)) {
      await page.click(SEL.buscar);
    } else {
      await page.keyboard.press("Enter");
    }

    // Esperar a que la tabla cargue o cambie el contenido
    await page.waitForFunction(
      (sel) => {
        const el = document.querySelector(sel);
        return el && (el.innerHTML.length > 100 || el.innerText.includes("No se encontraron"));
      },
      { timeout: 20000 },
      SEL.cont
    ).catch(() => {});

    let resultados = [];
    let rows = await page.$$(SEL.filas);
    
    for (const tr of rows) {
      const tds = await tr.$$("td");
      if (tds.length >= 2) {
        const matTxt = await (await tds[0].getProperty("innerText")).jsonValue();
        const apeyNomTxt = await (await tds[1].getProperty("innerText")).jsonValue();
        resultados.push({
          matricula: matTxt.replace(/\D+/g, ""),
          apeyNom: apeyNomTxt.trim()
        });
      }
    }

    // Si no hay resultados por selectores, intentar por el tráfico capturado (Regex)
    if (resultados.length === 0) {
      for (const cap of captured) {
        const regex = /<tr[^>]*>\s*<td[^>]*>(.*?)<\/td>\s*<td[^>]*>(.*?)<\/td>/gis;
        let m;
        while ((m = regex.exec(cap.text)) !== null) {
          resultados.push({
            matricula: m[1].replace(/<[^>]+>/g, "").replace(/\D+/g, ""),
            apeyNom: m[2].replace(/<[^>]+>/g, "").trim()
          });
        }
      }
    }

    if (resultados.length === 0) {
      return res.json({ ok: false, motivo: "No se encontraron resultados en el Colegio." });
    }

    const buscada = mat6(matUserDigits);
    const esp1 = `${norm(apellido)} ${norm(nombre)}`;
    const esp2 = `${norm(nombre)} ${norm(apellido)}`;

    const fila = resultados.find((r) => mat6(r.matricula) === buscada);

    if (!fila) {
      return res.json({ ok: false, motivo: `La matrícula ${buscada} no figura en el listado.` });
    }

    const listado = norm(fila.apeyNom);
    const coincide = listado.includes(norm(apellido)) && listado.includes(norm(nombre));

    if (!coincide) {
      return res.json({
        ok: false,
        motivo: "La matrícula no coincide con el nombre y apellido ingresados.",
      });
    }

    return res.json({
      ok: true,
      datos: { matricula: buscada, apeyNom: fila.apeyNom },
    });

  } catch (e) {
    console.error("Error crítico validando matrícula:", e);
    return res.json({ ok: false, motivo: "Error técnico en el proceso de validación." });
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
});

export default router;