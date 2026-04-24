import React, { useState, useEffect } from "react";
import versiculosData from "./componentesLogueado/data/versiculos.json";
import frasesData from "./componentesLogueado/data/frasesMotivacionales.json";
import { useEmociones } from "../context/emocionesContext";
import "./fraseDelDia.css";

const EMOTION_CONFIG = {
  felicidad: {
    colorBtn: "#d4a800",
    colorSoft: "#fef9e0",
    glow: "rgba(212,168,0,0.2)",
    accent: "#7a5c00",
    gradPanel: "linear-gradient(155deg, #fffef0 0%, #fef0b0 100%)",
    bandColor: "#f0c800",
    gradBtn: "linear-gradient(145deg, #ffe066 0%, #f0c000 100%)",
  },
  tristeza: {
    colorBtn: "#27883e",
    colorSoft: "#e8f8ea",
    glow: "rgba(39,136,62,0.2)",
    accent: "#145528",
    gradPanel: "linear-gradient(155deg, #f0fbf3 0%, #c2eece 100%)",
    bandColor: "#44b04c",
    gradBtn: "linear-gradient(145deg, #6dd17e 0%, #3a9a4a 100%)",
  },
  miedo: {
    colorBtn: "#621878",
    colorSoft: "#f5eafa",
    glow: "rgba(98,24,120,0.2)",
    accent: "#3e0e52",
    gradPanel: "linear-gradient(155deg, #faf4ff 0%, #e4c8f8 100%)",
    bandColor: "#8b2dad",
    gradBtn: "linear-gradient(145deg, #b06ad0 0%, #6e1890 100%)",
  },
  ira: {
    colorBtn: "#b80008",
    colorSoft: "#fff0f0",
    glow: "rgba(184,0,8,0.2)",
    accent: "#780005",
    gradPanel: "linear-gradient(155deg, #fff4f4 0%, #fcc8c8 100%)",
    bandColor: "#e0000b",
    gradBtn: "linear-gradient(145deg, #f06060 0%, #c00008 100%)",
  },
  disgusto: {
    colorBtn: "#b86000",
    colorSoft: "#fff4e0",
    glow: "rgba(184,96,0,0.2)",
    accent: "#7a3c00",
    gradPanel: "linear-gradient(155deg, #fff8ee 0%, #fde0a0 100%)",
    bandColor: "#f49419",
    gradBtn: "linear-gradient(145deg, #fbb84a 0%, #d07010 100%)",
  },
  sorpresa: {
    colorBtn: "#0868c8",
    colorSoft: "#e8f4ff",
    glow: "rgba(8,104,200,0.2)",
    accent: "#044490",
    gradPanel: "linear-gradient(155deg, #f0f8ff 0%, #bee0ff 100%)",
    bandColor: "#1e90ff",
    gradBtn: "linear-gradient(145deg, #60b0ff 0%, #0870d0 100%)",
  },
};

const DEFAULT_CONFIG = {
  colorBtn: "#4a9070",
  colorSoft: "#e8f5ee",
  glow: "rgba(74,144,112,0.2)",
  accent: "#2a6048",
  gradPanel: "linear-gradient(155deg, #f0fbf5 0%, #c8eadc 100%)",
  bandColor: "#6aab8a",
  gradBtn: "linear-gradient(145deg, #80c8a8 0%, #4a9070 100%)",
};

/* =====================================================
   ÍCONO LIBRO — trazo sólido, sin opacidades bajas
   Diseñado para leerse nítido en 62px sobre fondo blanco
   ===================================================== */
function IconoLibro({ color = "#4a9070", size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Rayos de luz — limpios, bien definidos */}
      <line x1="20" y1="5"  x2="20" y2="1.5" stroke={color} strokeWidth="2"   strokeLinecap="round"/>
      <line x1="26" y1="7"  x2="28" y2="4.5" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <line x1="14" y1="7"  x2="12" y2="4.5" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>
      <line x1="31" y1="11" x2="33.5" y2="9" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="9"  y1="11" x2="6.5"  y2="9" stroke={color} strokeWidth="1.5" strokeLinecap="round"/>

      {/* Página izquierda — relleno sólido */}
      <path
        d="M20 13 C17.5 12.2 12 11.8 7 13.5 L7 35 C12 33.3 17.5 33.8 20 34.5 Z"
        fill={color}
        fillOpacity="0.12"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Página derecha — levemente más oscura */}
      <path
        d="M20 13 C22.5 12.2 28 11.8 33 13.5 L33 35 C28 33.3 22.5 33.8 20 34.5 Z"
        fill={color}
        fillOpacity="0.2"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Lomo central */}
      <line x1="20" y1="13" x2="20" y2="34.5" stroke={color} strokeWidth="2.2" strokeLinecap="round"/>

      {/* Renglones pág izquierda — 3 líneas sólidas */}
      <line x1="10" y1="19.5" x2="17.8" y2="19"   stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
      <line x1="10" y1="23"   x2="17.8" y2="22.5" stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
      <line x1="10" y1="26.5" x2="15.5" y2="26"   stroke={color} strokeWidth="1.4" strokeLinecap="round"/>

      {/* Renglones pág derecha */}
      <line x1="22.2" y1="19"   x2="30" y2="19.5" stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
      <line x1="22.2" y1="22.5" x2="30" y2="23"   stroke={color} strokeWidth="1.4" strokeLinecap="round"/>
      <line x1="22.2" y1="26"   x2="27" y2="26.5" stroke={color} strokeWidth="1.4" strokeLinecap="round"/>

      {/* Punto de luz en el lomo — círculo sólido */}
      <circle cx="20" cy="13" r="3" fill={color}/>
      <circle cx="20" cy="13" r="1.3" fill="white"/>
    </svg>
  );
}

function IconoRefresh({ color = "white", size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5"/>
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>
    </svg>
  );
}

/* =====================================================
   PANEL PRINCIPAL
   ===================================================== */
function FraseDelDia({ cerrarFrase }) {
  const { emocionSeleccionada } = useEmociones();
  const [contenido, setContenido] = useState("");
  const [tipo, setTipo] = useState("versiculo");
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(false);

  const key = emocionSeleccionada?.toLowerCase();
  const cfg = EMOTION_CONFIG[key] || DEFAULT_CONFIG;

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    generar(tipo, key, false);
  }, [tipo]);

  useEffect(() => {
    generar(tipo, key, true);
  }, [key]);

  const generar = (t, emocion, conFade = false) => {
    if (conFade) setFading(true);
    setTimeout(() => {
      const data = t === "versiculo" ? versiculosData : frasesData;
      const k = t === "versiculo" ? emocion : "general";
      let items = k && data[k] ? data[k] : null;
      if (!items && t === "versiculo") {
        const keys = Object.keys(data).filter(x => data[x]?.length > 0);
        items = data[keys[Math.floor(Math.random() * keys.length)]];
      } else if (!items) {
        items = data.general;
      }
      setContenido(
        items?.length > 0
          ? items[Math.floor(Math.random() * items.length)].texto
          : "Sin contenido disponible."
      );
      if (conFade) setFading(false);
    }, conFade ? 200 : 0);
  };

  const cerrar = () => {
    setVisible(false);
    setTimeout(cerrarFrase, 300);
  };

  return (
    <div
      className={`fdp ${visible ? "fdp--in" : ""}`}
      style={{
        background: cfg.gradPanel,
        "--c": cfg.colorBtn,
        "--band": cfg.bandColor,
        "--glow": cfg.glow,
        "--accent": cfg.accent,
      }}
    >
      <div className="fdp__band" style={{ background: cfg.bandColor }} />

      <div className="fdp__head">
        <div className="fdp__bookicon" style={{ borderColor: cfg.colorBtn }}>
          <IconoLibro color={cfg.colorBtn} size={28} />
        </div>
        <div className="fdp__titles">
          <p className="fdp__label">
            {tipo === "versiculo" ? "Versículo del día" : "Frase del día"}
          </p>
        </div>
        <button className="fdp__x" onClick={cerrar} aria-label="Cerrar">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
            <path d="M1 1L10 10M10 1L1 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <div className="fdp__tabs">
        <button
          className={`fdp__tab ${tipo === "versiculo" ? "fdp__tab--on" : ""}`}
          style={tipo === "versiculo" ? { color: cfg.accent, borderBottomColor: cfg.bandColor } : {}}
          onClick={() => setTipo("versiculo")}
        >
          Versículo
        </button>
        <button
          className={`fdp__tab ${tipo === "frase" ? "fdp__tab--on" : ""}`}
          style={tipo === "frase" ? { color: cfg.accent, borderBottomColor: cfg.bandColor } : {}}
          onClick={() => setTipo("frase")}
        >
          Frase
        </button>
      </div>

      <div className={`fdp__body ${fading ? "fdp__body--fade" : ""}`}>
        <span className="fdp__q fdp__q--open" style={{ color: cfg.bandColor }}>"</span>
        <p className="fdp__text">{contenido}</p>
        <span className="fdp__q fdp__q--close" style={{ color: cfg.bandColor }}>"</span>
      </div>

      <button
        className="fdp__btn"
        style={{ background: cfg.bandColor, boxShadow: `0 3px 10px ${cfg.glow}` }}
        onClick={() => generar(tipo, key, true)}
      >
        <IconoRefresh color="white" />
        <span>Otra {tipo === "versiculo" ? "cita" : "frase"}</span>
      </button>
    </div>
  );
}

/* =====================================================
   BOTÓN FLOTANTE
   Fondo blanco · Borde grueso del color de la emoción
   Ícono nítido del mismo color
   ===================================================== */
export function BotonFraseFlotante({ toggleFrase, isOpen, emocionSeleccionada }) {
  const key = emocionSeleccionada?.toLowerCase();
  const cfg = EMOTION_CONFIG[key] || DEFAULT_CONFIG;

  return (
    <button
      onClick={toggleFrase}
      className={`fdbtn ${isOpen ? "fdbtn--open" : ""}`}
      style={{
        "--c": cfg.colorBtn,
        "--band": cfg.bandColor,
        "--glow": cfg.glow,
        "--soft": cfg.colorSoft,
      }}
      aria-label="Frase del día"
      title="Versículo o frase del día"
    >
      <span className="fdbtn__ring" />
      <span className="fdbtn__ico">
        <IconoLibro
          color={isOpen ? cfg.colorBtn : cfg.colorBtn}
          size={30}
        />
      </span>
    </button>
  );
}

export default FraseDelDia;