import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { getMensajes } from "../../../services/chatService.js";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";
import "./VentanaChat.css";
import preview from "../../../images/preview.png";
import { useNavigate } from "react-router";

// Helper: marca la conversación como leída en localStorage y dispara evento
// para que chat.jsx actualice el badge en tiempo real
function marcarComoLeido(otroId) {
  try {
    const seen = JSON.parse(localStorage.getItem("chat_last_seen") || "{}");
    seen[String(otroId)] = new Date().toISOString();
    localStorage.setItem("chat_last_seen", JSON.stringify(seen));
    window.dispatchEvent(new CustomEvent("chat:leido", { detail: { otroId } }));
  } catch {}
}

export default function VentanaChat({ usuario, receptor, onVolver, cerrarTodo, cerrarChat }) {
  const handleCerrar = cerrarTodo || cerrarChat;
  const [mensajes, setMensajes] = useState([]);
  const [texto, setTexto] = useState("");
  const [mostrarEmoji, setMostrarEmoji] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const mensajesRef = useRef(null);
  const pickerRef = useRef(null);
  const socketRef = useRef(null);
  const navigate = useNavigate();

  const API_URL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";
  // Usamos la URL del backend para el socket, eliminando el /api si existiera
  const SOCKET_URL = API_URL.replace("/api", "");

  // 🔌 Conectar socket
  useEffect(() => {
    if (!usuario?.id || !receptor?.id) return;

    // Conexión al servidor de WebSockets
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    // ✅ CORRECCIÓN: Se usa "joinChat" para coincidir con el index.js del backend
    socket.emit("joinChat", { emisorId: usuario.id, receptorId: receptor.id });

    socket.on("mensaje", (mensaje) => {
      setMensajes((prev) => {
        const existe = prev.some((m) => m.id === mensaje.id);
        if (existe) return prev;
        return [...prev, mensaje];
      });
      // ✅ Esto quita el estado "Enviando..." apenas llega el mensaje por el socket
      setEnviando(false);
    });

    return () => {
      if (socket) socket.disconnect();
    };
  }, [usuario?.id, receptor?.id, SOCKET_URL]);

  // 📜 Cargar historial inicial
  useEffect(() => {
    const cargarMensajes = async () => {
      try {
        setCargando(true);
        const data = await getMensajes(usuario.id, receptor.id);
        setMensajes(data);
      } catch (error) {
        console.error("Error al cargar historial:", error);
      } finally {
        setCargando(false);
      }
    };

    if (usuario?.id && receptor?.id) cargarMensajes();
  }, [usuario?.id, receptor?.id]);

  // 🔴 Marcar como leído al abrir la ventana y cuando llegan nuevos mensajes
  useEffect(() => {
    if (receptor?.id) marcarComoLeido(receptor.id);
  }, [receptor?.id, mensajes.length]);

  // 🖱️ Cerrar Emoji Picker al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target) && !e.target.closest(".btn-emoji-toggle")) {
        setMostrarEmoji(false);
      }
    };
    if (mostrarEmoji) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mostrarEmoji]);

  // ✉️ Enviar mensaje
  const enviarMensaje = (e) => {
    e.preventDefault();
    if (!texto.trim() || enviando) return;

    const nuevo = {
      emisorId: usuario.id,
      receptorId: receptor.id,
      contenido: texto.trim(),
    };

    setEnviando(true);
    // ✅ Emitimos el evento que el backend está escuchando
    socketRef.current?.emit("enviarMensaje", nuevo);
    setTexto("");
    setMostrarEmoji(false);
    
    // Fallback: Si por alguna razón el socket falla, desbloqueamos el botón tras 5 segundos
    setTimeout(() => setEnviando(false), 5000);
  };

  const onEmojiSelect = (emoji) => {
    setTexto((prev) => prev + emoji.native);
  };

  const handleNavigateToProfile = () => {
    navigate(`/usuarios/${receptor.id}`);
  };

  // Scroll automático al recibir o cargar mensajes
  useEffect(() => {
    if (mensajesRef.current) {
      mensajesRef.current.scrollTo({
        top: mensajesRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [mensajes]);

  return (
    <div className="ventana-chat shadow">
      {/* Header */}
      <div className="chat-header">

        {/* Flecha: si hay onVolver → vuelve a la lista; si no → cierra */}
        <button
          className="chat-header-btn"
          onClick={() => {
            setMostrarEmoji(false);
            (onVolver || handleCerrar)();
          }}
          title={onVolver ? "Volver a mensajes" : "Cerrar"}
        >
          <i className="bi bi-chevron-left"></i>
        </button>

        {/* Centro: avatar + nombre — clickeable para ir al perfil */}
        <div className="chat-header-center" onClick={handleNavigateToProfile} title="Ver perfil">
          <div className="chat-header-avatar-wrap">
            <img
              src={
                receptor.avatar
                  ? (receptor.avatar.startsWith("http") ? receptor.avatar : `${API_URL}/${receptor.avatar}`)
                  : preview
              }
              alt={`${receptor.nombre} ${receptor.apellido}`}
              className="chat-header-avatar"
              onError={(e) => (e.target.src = preview)}
            />
          </div>
          <div className="chat-header-info">
            <strong className="chat-header-nombre">
              {receptor.nombre} {receptor.apellido}
            </strong>
            <span className="chat-header-sub">Ver perfil</span>
          </div>
        </div>

        {/* X: cierra todo siempre */}
        <button
          className="chat-header-btn"
          onClick={() => {
            setMostrarEmoji(false);
            handleCerrar();
          }}
          title="Cerrar chat"
        >
          <i className="bi bi-x-lg"></i>
        </button>

      </div>

      {/* Cuerpo de Mensajes */}
      <div ref={mensajesRef} className="chat-mensajes p-3">
        {cargando ? (
          <div className="text-center my-auto">
            <div className="spinner-border spinner-border-sm text-primary" role="status"></div>
          </div>
        ) : mensajes.length === 0 ? (
          <p className="text-muted text-center my-auto">No hay mensajes aún. ¡Saluda!</p>
        ) : (
          mensajes.map((m) => (
            <div
              key={m.id || Math.random()}
              className={`mensaje-wrapper ${m.emisorId === usuario.id ? "yo" : "otro"}`}
            >
              <div className="mensaje-burbuja">
                {m.contenido}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input de Chat */}
      <div className="chat-footer bg-white border-top p-2">
        {mostrarEmoji && (
          <div ref={pickerRef} className="emoji-picker-container">
            <Picker 
              data={data}
              onEmojiSelect={onEmojiSelect} 
              theme="light" 
              locale="es"
           
            />
          </div>
        )}
        
        <form onSubmit={enviarMensaje} className="d-flex align-items-center">
          <button
            type="button"
            className="btn btn-light me-2 btn-emoji-toggle"
            onClick={() => setMostrarEmoji(!mostrarEmoji)}
          >
            😊
          </button>
          <input
            type="text"
            className="form-control me-2"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={enviando ? "Enviando..." : "Escribí un mensaje..."}
            disabled={enviando}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={enviando || !texto.trim()}
          >
            {enviando ? (
              <span className="spinner-border spinner-border-sm" role="status"></span>
            ) : (
              <i className="bi bi-send-fill"></i>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}