import { useState, useRef, useEffect } from "react";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";
import GraphemeSplitter from "grapheme-splitter";
import { crearComentario } from "../../../../services/publicacionesServices.js";
import { toast } from "react-toastify";
import "./post.css";

export default function ComentarPost({ postId, onComentar }) {
  const [contenido, setContenido] = useState("");
  const [mostrarEmojis, setMostrarEmojis] = useState(false);
  const [loading, setLoading] = useState(false);
  const [anonimo, setAnonimo] = useState(false);
  const pickerRef = useRef(null);
  const splitter = new GraphemeSplitter();

  useEffect(() => {
    const handleClickOutside = (e) => {
      // Si el picker está abierto y el clic no es dentro del picker ni en el botón que lo abre
      if (
        pickerRef.current && 
        !pickerRef.current.contains(e.target) && 
        !e.target.closest(".btn-emoji-toggle")
      ) {
        setMostrarEmojis(false);
      }
    };
    if (mostrarEmojis) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mostrarEmojis]);

  const handleEmojiClick = (emoji) => {
    const count = splitter.countGraphemes(contenido);
    if (count < 300) {
      setContenido((prev) => prev + emoji.native);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contenido.trim()) return;

    setLoading(true);
    try {
      const resp = await crearComentario(postId, contenido, anonimo);
      setContenido("");

      if (anonimo && resp && resp._anonimoPersistido === false) {
        toast.warn(
          "El comentario se publicó, pero el anonimato no pudo guardarse (falta migración).",
        );
      } else {
        toast.success("Comentario publicado correctamente ✅");
      }

      if (onComentar) onComentar();
    } catch (err) {
      console.error("Error al crear comentario:", err);

      const status = err?.response?.status;
      const backendMsg =
        err?.response?.data?.mensaje ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        err?.message;

      // 👇 Detecta error de contenido inapropiado (HTTP 422)
      if (status === 422 || backendMsg?.toLowerCase().includes("inapropiado")) {
        toast.error(
          "⚠️ Tu comentario contiene contenido inapropiado o insultante.",
        );
      } else {
        toast.error("Error al publicar comentario. Intenta nuevamente.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="comentario-form" onSubmit={handleSubmit}>
      <div className="textarea-container">
        <textarea
          placeholder="Escribe tu comentario..."
          value={contenido}
          onChange={(e) => setContenido(e.target.value)}
          maxLength={300}
        />
        <p className="contador text-end">
          {splitter.countGraphemes(contenido)}/300
        </p>

        {mostrarEmojis && (
          <div ref={pickerRef} className="picker-popup">
            <Picker 
              data={data} 
              onEmojiSelect={handleEmojiClick} 
              locale="es" 
              theme="light"
            />
          </div>
        )}
      </div>

      <div className="comentario-botones">
        {/* Checkbox de anonimato (opcional, por si decides mostrarlo) */}
        <label className="anonimo-label">
          <input
            type="checkbox"
            checked={anonimo}
            onChange={(e) => setAnonimo(e.target.checked)}
          />
          <span>Comentar como anónimo</span>
        </label>

        <div className="botones-derecha">
          <button
            type="button"
            className="btn-emoji-toggle"
            onClick={() => setMostrarEmojis((prev) => !prev)}
            title="Añadir emoji"
          >
            😊
          </button>

          <button type="submit" className="btn-comentar" disabled={loading || !contenido.trim()}>
            {loading ? "Publicando..." : "Comentar"}
          </button>
        </div>
      </div>
    </form>
  );
}