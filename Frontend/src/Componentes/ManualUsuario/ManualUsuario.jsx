import { useState } from "react";
import "./ManualUsuario.css";

const MANUAL_CONSULTANTE = [
  {
    id: "inicio", emoji: "🏠", label: "Inicio", titulo: "Primeros pasos",
    items: [
      { titulo: "¿Qué es Metanoia?", desc: "Una plataforma de bienestar emocional donde podés expresar cómo te sentís, acceder a recursos de apoyo y comunicarte con profesionales de salud mental." },
      { titulo: "Cómo acceder", desc: "Registrate con tus datos personales, luego iniciá sesión con tu correo y contraseña para entrar al panel principal." },
    ],
  },
  {
    id: "emociones", emoji: "💭", label: "Emociones", titulo: "Panel de emociones",
    items: [
      { titulo: "¿Qué emoción predomina hoy?", desc: "Cada vez que entrás, podés indicar cómo te sentís. Las emociones organizan todo el contenido.", lista: ["Felicidad", "Tristeza", "Miedo", "Ira", "Disgusto", "Sorpresa"] },
      { titulo: "Versículos y frases motivacionales", desc: "Según la emoción que elijas, el sistema te mostrará palabras de aliento que pueden acompañarte en ese momento." },
    ],
  },
  {
    id: "foro", emoji: "💬", label: "Foro", titulo: "Foro de la comunidad",
    items: [
      { titulo: "¿Qué podés hacer?", desc: "Leer publicaciones de psicólogos y administradores, y dejar comentarios participando en conversaciones sobre bienestar emocional." },
      { titulo: "Moderación automática", desc: "El sistema filtra comentarios con lenguaje ofensivo. Si escribís algo de riesgo, se publica igual pero se notifica a un psicólogo para que pueda ayudarte." },
      { titulo: "Reportar publicaciones", desc: "Si ves contenido inapropiado, podés reportarlo y el equipo lo revisará." },
    ],
    tip: "💙 Si escribís algo que indica que estás pasando un momento muy difícil, un psicólogo lo verá y podrá contactarte.",
  },
  {
    id: "psicologos", emoji: "👤", label: "Psicólogos", titulo: "Psicólogos disponibles",
    items: [
      { titulo: "Ver perfiles", desc: "Explorá los psicólogos registrados, su especialidad y ubicación.", lista: ["Filtrar por ubicación", "Filtrar por especialidad"] },
      { titulo: "Chat directo", desc: "Podés iniciar un chat con el psicólogo que elijas para consultas y orientación." },
      { titulo: "Reportar un psicólogo", desc: "Si su comportamiento no es adecuado, podés reportarlo para que el equipo tome las acciones necesarias." },
    ],
  },
  {
    id: "recursos", emoji: "📚", label: "Recursos", titulo: "Recursos y noticias",
    items: [
      { titulo: "Recursos emocionales", desc: "Técnicas de respiración, estrategias de regulación emocional y material educativo publicado por psicólogos, organizados según cómo te sentís." },
      { titulo: "Noticias de salud mental", desc: "Información sobre bienestar emocional, herramientas psicológicas y campañas de concientización." },
    ],
  },
  {
    id: "emergencia", emoji: "🚨", label: "Emergencia", titulo: "Ayuda inmediata",
    items: [
      { titulo: "Botón 🚨 en el navbar", desc: "Te da acceso rápido a números de asistencia desde cualquier parte de la plataforma.", lista: ["0800-345-1435 – Asistencia al suicida", "911 – Emergencias", "107 – Emergencias médicas"] },
      { titulo: "Copiar el número", desc: "Pasá el mouse sobre el número y aparece un ícono para copiarlo y compartirlo por donde quieras." },
    ],
    warn: "⚠️ Si estás en peligro inmediato, llamá al 911 o al 107.",
  },
];

const MANUAL_PSICOLOGO = [
  {
    id: "inicio", emoji: "🏠", label: "Inicio", titulo: "Acceso y registro",
    items: [
      { titulo: "Registro profesional", desc: "Completá tus datos: nombre, correo, especialidad, ubicación y número de matrícula. La matrícula valida que sos un profesional habilitado." },
      { titulo: "Panel principal", desc: "Al ingresar accedés al panel con las emociones principales y las secciones: Foro, Psicólogos, Recursos y Noticias." },
    ],
  },
  {
    id: "contenido", emoji: "✍️", label: "Contenido", titulo: "Publicar contenido",
    items: [
      { titulo: "Publicaciones en el foro", desc: "Creá publicaciones sobre manejo de emociones, bienestar emocional y consejos de salud mental para que los consultantes puedan reflexionar." },
      { titulo: "Recursos de apoyo", desc: "Publicá técnicas de regulación emocional, ejercicios de respiración y material educativo sobre salud mental." },
      { titulo: "Noticias", desc: "Publicá noticias sobre bienestar emocional, avances en salud mental y campañas de concientización." },
    ],
  },
  {
    id: "alertas", emoji: "🔔", label: "Alertas", titulo: "Panel de alertas de riesgo",
    items: [
      { titulo: "Detección automática", desc: "Cuando un consultante escribe frases de riesgo, el sistema genera una alerta y te notifica automáticamente." },
      { titulo: "Gestión de casos", desc: "Desde el panel podés visualizar el comentario, identificar al consultante y evaluar la situación.", lista: ["Dejar notas internas", "Marcar para seguimiento", "Cambiar estado del comentario"] },
      { titulo: "Estados", desc: "Cada alerta tiene un estado para seguimiento organizado.", lista: ["En revisión → siendo evaluado", "Revisado → ya analizado"] },
    ],
    tip: "📋 Registrá tus observaciones siempre para mantener un seguimiento organizado.",
  },
  {
    id: "chat", emoji: "💬", label: "Chat", titulo: "Chat con consultantes",
    items: [
      { titulo: "Comunicación directa", desc: "Los consultantes te eligen desde el listado de psicólogos. Podés responder consultas, brindar orientación y acompañar a quienes necesiten apoyo." },
    ],
    tip: "💙 El chat es orientación inicial. Mantené siempre una comunicación respetuosa y profesional.",
  },
  {
    id: "normas", emoji: "📋", label: "Normas", titulo: "Normas y moderación",
    items: [
      { titulo: "Uso profesional", desc: "Publicá contenido responsable, respetá la confidencialidad y usá el panel de alertas para situaciones de riesgo." },
      { titulo: "Sistema de reportes", desc: "Los usuarios pueden reportar tus publicaciones si el contenido no es adecuado. El equipo revisará la situación." },
    ],
    warn: "⚠️ El incumplimiento de las normas puede derivar en la revisión de tu cuenta.",
  },
];

export default function ManualUsuario({ rol }) {
  const [abierto, setAbierto] = useState(false);
  const [seccionActiva, setSeccionActiva] = useState(0);

  const esPsicologo = rol === "PSICOLOGO";
  const secciones   = esPsicologo ? MANUAL_PSICOLOGO : MANUAL_CONSULTANTE;
  const seccion     = secciones[seccionActiva] || secciones[0];

  const abrir  = () => { setSeccionActiva(0); setAbierto(true);  };
  const cerrar = () => setAbierto(false);

  return (
    <>
      <button className="btn-manual" onClick={abrir} title="Manual de usuario">
        📖
      </button>

      {abierto && (
        <div className="manual-overlay" onClick={cerrar}>
          <div className="manual-panel" onClick={e => e.stopPropagation()}>

            {/* HEADER */}
            <div className="manual-header">
              <span className="manual-header-icon">📖</span>
              <div className="manual-header-text">
                <h2>Manual de usuario</h2>
                <p>Guía completa de la plataforma</p>
              </div>
              <button className="manual-cerrar" onClick={cerrar}>✕</button>
            </div>

            {/* NAV */}
            <div className="manual-nav">
              {secciones.map((s, i) => (
                <button
                  key={s.id}
                  className={`manual-nav-btn ${seccionActiva === i ? "activo" : ""}`}
                  onClick={() => setSeccionActiva(i)}
                >
                  {s.emoji} {s.label}
                </button>
              ))}
            </div>

            {/* BODY */}
            <div className="manual-body">
              <div className="manual-seccion" key={seccion.id}>
                <div className="manual-sec-titulo">
                  <span>{seccion.emoji}</span>
                  <h3>{seccion.titulo}</h3>
                </div>

                {seccion.items.map((item, idx) => (
                  <div className="manual-card" key={idx}>
                    <p className="manual-card-titulo">{item.titulo}</p>
                    {item.desc && <p className="manual-card-desc">{item.desc}</p>}
                    {item.lista && (
                      <ul className="manual-card-lista">
                        {item.lista.map((li, j) => <li key={j}>{li}</li>)}
                      </ul>
                    )}
                  </div>
                ))}

                {seccion.tip  && <div className="manual-tip">{seccion.tip}</div>}
                {seccion.warn && <div className="manual-warn">{seccion.warn}</div>}
              </div>
            </div>

            {/* FOOTER */}
            <div className="manual-footer">
              Metanoia · Espacio de bienestar emocional
            </div>

          </div>
        </div>
      )}
    </>
  );
}