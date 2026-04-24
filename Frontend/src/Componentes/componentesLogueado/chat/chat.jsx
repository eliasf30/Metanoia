import { useEffect, useState } from "react";
import "./chat.css";
import { useAuth } from "../../../context/useAuth.js";
import preview from "../../../images/preview.png";
import { getChats } from "../../../services/chatService.js";
import VentanaChat from "./ventanaChat.jsx";

/* =====================================================
   ÍCONO CHAT CUSTOM SVG
   Dos globos superpuestos — moderno y limpio
   ===================================================== */
function IconoChat({ color = "#4b78c8", size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Globo de fondo (segundo) */}
      <rect
        x="13" y="14"
        width="22" height="16"
        rx="5"
        fill={color}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cola del globo de fondo */}
      <path
        d="M18 30 L15 35 L22 30"
        fill={color}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Globo principal (frente) */}
      <rect
        x="5" y="5"
        width="22" height="16"
        rx="5"
        fill="white"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Cola del globo principal */}
      <path
        d="M10 21 L7 27 L15 21"
        fill="white"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Líneas de texto dentro del globo principal */}
      <line x1="10" y1="11" x2="22" y2="11" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      <line x1="10" y1="16" x2="18" y2="16" stroke={color} strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

/* Color principal del chat — azul de la app */
const CHAT_COLOR     = "#4b78c8";
const CHAT_COLOR_SOFT = "#eef3fc";
const CHAT_GLOW      = "rgba(75,120,200,0.2)";

export default function Chat({ abrirChatDesdeApp, receptorExterno }) {
  const [chats, setChats]           = useState([]);
  const [visible, setVisible]       = useState(false);
  const [chatAbierto, setChatAbierto] = useState(null); // receptor activo
  const [cargando, setCargando]     = useState(true);
  const [noLeidos, setNoLeidos]     = useState(0);    // 🔴 Badge contador
  const [idsNoLeidos, setIdsNoLeidos] = useState(new Set()); // 🔴 IDs con no leídos
  const { usuario }                 = useAuth();
  const API_URL                     = import.meta.env.VITE_API_URL;

  // ── Helpers de "último mensaje visto" por conversación ──────────────────────
  // Guarda en localStorage: { [otroUsuarioId]: "ISO timestamp" }
  const getLastSeen = () => {
    try { return JSON.parse(localStorage.getItem("chat_last_seen") || "{}"); } 
    catch { return {}; }
  };

  const setLastSeen = (otroId) => {
    const seen = getLastSeen();
    seen[String(otroId)] = new Date().toISOString();
    localStorage.setItem("chat_last_seen", JSON.stringify(seen));
  };

  // Calcula cuántas conversaciones tienen mensajes nuevos sin ver
  // y qué IDs específicos tienen no leídos (para resaltar en la lista)
  const calcularNoLeidos = (lista) => {
    if (!usuario?.id) return;
    const seen = getLastSeen();
    let count = 0;
    const ids = new Set();
    for (const c of lista) {
      const ult = c.ultimoMensaje;
      if (!ult || ult.emisorId === usuario.id) continue;
      const lastSeenTs = seen[String(c.id)];
      if (!lastSeenTs || new Date(ult.createdAt) > new Date(lastSeenTs)) {
        count++;
        ids.add(c.id);
      }
    }
    setNoLeidos(count);
    setIdsNoLeidos(ids);
  };

  // Si el padre abre un chat desde fuera (ej: BotonChatear en un perfil)
  useEffect(() => {
    if (receptorExterno) {
      setChatAbierto(receptorExterno);
      setVisible(false);
    }
  }, [receptorExterno]);

  const cargarChats = async () => {
    if (!usuario?.id) return;
    try {
      const data = await getChats(usuario.id);
      data.sort((a, b) => {
        const fa = a.ultimoMensaje?.createdAt ? new Date(a.ultimoMensaje.createdAt) : new Date(0);
        const fb = b.ultimoMensaje?.createdAt ? new Date(b.ultimoMensaje.createdAt) : new Date(0);
        return fb - fa;
      });
      setChats(data);
      calcularNoLeidos(data); // 🔴 Actualizar badge
    } catch {
      setChats([]);
    } finally {
      setCargando(false);
    }
  };

  // Carga inicial + polling cada 3 segundos
  useEffect(() => {
    if (!usuario?.id) return;
    cargarChats();
    const intervalo = setInterval(cargarChats, 3000);
    return () => clearInterval(intervalo);
  }, [usuario?.id]);

  // 🔴 Escucha el evento de "chat leído" disparado por VentanaChat
  // para recalcular el badge sin esperar el próximo polling
  useEffect(() => {
    const onLeido = () => calcularNoLeidos(chats);
    window.addEventListener("chat:leido", onLeido);
    return () => window.removeEventListener("chat:leido", onLeido);
  }, [chats]);

  // Al abrir el dropdown, forzar recarga inmediata para mostrar chats actualizados
  useEffect(() => {
    if (visible && usuario?.id) cargarChats();
  }, [visible]);

  const abrirChat = (otro) => {
    setVisible(false);
    setChatAbierto(otro);
    // 🔴 Marcar esta conversación como leída
    setLastSeen(otro.id);
    setNoLeidos(prev => {
      // Si este chat tenía mensajes sin leer, los descontamos
      const ult = chats.find(c => c.id === otro.id)?.ultimoMensaje;
      if (ult && ult.emisorId !== usuario?.id) {
        return Math.max(0, prev - 1);
      }
      return prev;
    });
    // ⚠️ NO llamar abrirChatDesdeApp acá: chat.jsx ya renderiza su propia
    // VentanaChat internamente. Llamarlo también dispararía la de App.jsx
    // y quedarían dos ventanas superpuestas → doble clic para cerrar.
  };

  // Volver a la lista desde VentanaChat (flecha atrás)
  const volverALista = () => {
    setChatAbierto(null);
    setVisible(true);
    cargarChats(); // refrescar lista al volver
  };

  // Cerrar todo desde VentanaChat (botón X)
  const cerrarTodo = () => {
    setChatAbierto(null);
    setVisible(false);
  };

  const formatearFecha = (fechaStr) => {
    const fecha = new Date(fechaStr);
    const esHoy = fecha.toDateString() === new Date().toDateString();
    return {
      dia:  fecha.toLocaleDateString([], { day: "2-digit", month: "2-digit" }),
      hora: fecha.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      esHoy,
    };
  };

  return (
    <>
      {/* ——— VENTANA DE CONVERSACIÓN ACTIVA ——— */}
      {/* Fuera de chat-container para que no haya relación DOM con chatbtn */}
      {chatAbierto && usuario && (
        <VentanaChat
          usuario={usuario}
          receptor={chatAbierto}
          onVolver={volverALista}
          cerrarTodo={cerrarTodo}
        />
      )}

      <div className="chat-container">
      {/* ——— BOTÓN FLOTANTE ——— */}
      <button
        onClick={() => setVisible(v => !v)}
        className={`chatbtn ${visible ? "chatbtn--open" : ""}`}
        style={{
          "--c":    CHAT_COLOR,
          "--soft": CHAT_COLOR_SOFT,
          "--glow": CHAT_GLOW,
        }}
        title="Mis conversaciones"
        aria-label="Abrir chat"
      >
        <span className="chatbtn__ring" />
        <span className="chatbtn__ico">
          <IconoChat color={CHAT_COLOR} size={30} />
        </span>
        {/* 🔴 Badge de no leídos */}
        {noLeidos > 0 && (
          <span className="chatbtn__badge" aria-label={`${noLeidos} conversaciones sin leer`}>
            {noLeidos > 9 ? "9+" : noLeidos}
          </span>
        )}
      </button>

      {/* ——— DROPDOWN ——— */}
      {visible && (
        <div className="chat-dropdown">

          {/* Header */}
          <div className="chat-dropdown__head">
            <div className="chat-dropdown__head-icon">
              <IconoChat color={CHAT_COLOR} size={18} />
            </div>
            <span className="chat-dropdown__title">Mensajes</span>
            <button
              className="chat-dropdown__close"
              onClick={() => setVisible(false)}
              aria-label="Cerrar"
            >
              <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                <path d="M1 1L10 10M10 1L1 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="chat-body">
            {cargando && chats.length === 0 ? (
              <div className="chat-estado">
                <div className="chat-spinner" />
                <p>Buscando conversaciones...</p>
              </div>
            ) : chats.length === 0 ? (
              <div className="chat-estado">
                <IconoChat color="#ccc" size={36} />
                <p>Aún no tenés conversaciones activas.</p>
              </div>
            ) : (
              chats.map((c) => {
                const fechaObj = c.ultimoMensaje ? formatearFecha(c.ultimoMensaje.createdAt) : null;
                const tieneNoLeido = idsNoLeidos.has(c.id);
                const avatarSrc = c.avatar
                  ? (c.avatar.startsWith("http") ? c.avatar : `${API_URL}/${c.avatar}`)
                  : preview;
                return (
                  <div
                    key={c.id}
                    onClick={() => abrirChat(c)}
                    className={`chat-item${tieneNoLeido ? " chat-item--unread" : ""}`}
                  >
                    <div className="chat-item__avatar-wrap">
                      <img
                        src={avatarSrc}
                        alt={c.nombre}
                        className="chat-item__avatar"
                        onError={(e) => (e.target.src = preview)}
                      />
                      {tieneNoLeido && <span className="chat-item__dot" />}
                    </div>

                    <div className="chat-item__info">
                      <div className="chat-item__row">
                        <span className={`chat-item__nombre${tieneNoLeido ? " chat-item__nombre--bold" : ""}`}>
                          {c.nombre} {c.apellido}
                        </span>
                        {fechaObj && (
                          <span className={`chat-item__hora${tieneNoLeido ? " chat-item__hora--unread" : ""}`}>
                            {fechaObj.esHoy ? fechaObj.hora : fechaObj.dia}
                          </span>
                        )}
                      </div>
                      {c.ultimoMensaje && (
                        <p className={`chat-item__preview${tieneNoLeido ? " chat-item__preview--unread" : ""}`}>
                          {c.ultimoMensaje.emisorId === usuario.id ? "Tú: " : ""}
                          {c.ultimoMensaje.contenido}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>
      )}
      </div>
    </>
  );
}