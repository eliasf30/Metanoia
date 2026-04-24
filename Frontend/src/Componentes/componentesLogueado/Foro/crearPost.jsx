/* eslint-disable no-irregular-whitespace */
// src/Componentes/componentesLogueado/Foro/crearPost.jsx

import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../../context/useAuth";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";
import GraphemeSplitter from "grapheme-splitter";
import { useEmociones } from "../../../context/emocionesContext";
import { crearPublicacion } from "../../../services/publicacionesServices";

function CrearPost({ onPublicar }) {
  const { emociones } = useEmociones();
  const [loading, setLoading] = useState(false);
  const [previewImagen, setPreviewImagen] = useState(null);
  const { register, handleSubmit, watch, reset, setValue } = useForm();
  
  const [titulo, setTitulo] = useState("");
  const [contenido, setContenido] = useState("");
  const [mostrarEmojis, setMostrarEmojis] = useState(false);
  const [emocionPrincipal, setEmocionPrincipal] = useState("");
  const [emocionesSecundarias, setEmocionesSecundarias] = useState([]);
  
  const pickerRef = useRef(null);
  const splitter = new GraphemeSplitter();

  const imagen = watch("imagenUrl");

  // Manejo de la vista previa de la imagen
  useEffect(() => {
    const archivo = imagen?.[0];
    if (archivo) {
      const url = URL.createObjectURL(archivo);
      setPreviewImagen(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [imagen]);

  // Cerrar picker de emojis al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        pickerRef.current && 
        !pickerRef.current.contains(e.target) && 
        !e.target.closest(".btn-emoji-toggle-trigger")
      ) {
        setMostrarEmojis(false);
      }
    };
    if (mostrarEmojis)
      document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mostrarEmojis]);

  const onSubmit = async (dataForm) => {
    const archivoImagen = dataForm.imagenUrl?.[0];

    // Validaciones básicas
    if (!titulo.trim() && !contenido.trim() && !archivoImagen) {
      toast.error("Debes agregar al menos un título, texto o imagen");
      return;
    }
    if (!emocionPrincipal) {
      toast.error("Debes seleccionar una emoción principal");
      return;
    }

    const formData = new FormData();
    formData.append("titulo", titulo.trim());
    formData.append("contenido", contenido.trim());
    formData.append("emocionPrincipal", emocionPrincipal);
    // Enviamos el array como string JSON para que el backend lo procese
    formData.append("emocionesSecundarias", JSON.stringify(emocionesSecundarias));
    
    if (archivoImagen) {
      formData.append("imagen", archivoImagen);
    }

    setLoading(true);
    try {
      await crearPublicacion(formData);
      toast.success("Publicación creada con éxito ✅");
      
      // Limpieza total de estados y formulario
      reset();
      setTitulo("");
      setContenido("");
      setEmocionPrincipal("");
      setEmocionesSecundarias([]);
      setPreviewImagen(null);
      setMostrarEmojis(false);
      
      if (onPublicar) onPublicar();
    } catch (err) {
      console.error("Error al crear publicación:", err);
      const backendMsg = err?.response?.data?.mensaje || err?.message;

      if (err?.response?.status === 422 || backendMsg?.toLowerCase().includes("inapropiado")) {
        toast.error("⚠️ Contenido inapropiado detectado. Por favor, revisa tu mensaje.");
      } else {
        toast.error("Error al crear publicación. Intenta de nuevo.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmojiClick = (emoji) => {
    const currentCount = splitter.countGraphemes(contenido);
    if (currentCount < 2000) {
      setContenido((prev) => prev + emoji.native);
    }
  };

  const toggleSecundaria = (nombre) => {
    if (nombre === emocionPrincipal) return;
    setEmocionesSecundarias((prev) =>
      prev.includes(nombre)
        ? prev.filter((e) => e !== nombre)
        : [...prev, nombre]
    );
  };

  const quitarImagen = () => {
    setPreviewImagen(null);
    setValue("imagenUrl", null);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="crear-post-form">
      <div className="p-4 mb-4 met-card-publicar shadow-sm" style={{ position: "relative", borderRadius: "16px", backgroundColor: "#fff" }}>
        
        {/* Título */}
        <div className="mb-3 text-start">
          <label className="form-label fw-semibold">Título</label>
          <input
            type="text"
            placeholder="Escribe un título para tu publicación"
            className="w-100 p-2 form-control"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={100}
          />
        </div>

        {/* Emociones */}
        <div className="mt-2 text-start">
          <label className="form-label fw-semibold">Emoción Principal</label>
          <select
            className="form-select mb-4"
            value={emocionPrincipal}
            onChange={(e) => {
              const val = e.target.value;
              setEmocionPrincipal(val);
              // Si la nueva principal estaba en secundarias, la quitamos
              setEmocionesSecundarias(prev => prev.filter(em => em !== val));
            }}
          >
            <option value="">Selecciona una emoción</option>
            {emociones?.map((e) => (
              <option key={e.nombre} value={e.nombre}>{e.nombre}</option>
            ))}
          </select>

          <label className="form-label fw-semibold">Emociones Secundarias (opcional)</label>
          <div className="met-emocion-botones-wrap mb-4 d-flex flex-wrap gap-2">
            {emociones?.map((e) => {
              const color = e.color || 'grey';
              const isActive = emocionesSecundarias.includes(e.nombre);
              const isPrincipal = e.nombre === emocionPrincipal;
              
              return (
                <button
                  key={e.nombre}
                  type="button"
                  className={`btn btn-sm met-emocion-btn-flexible ${isActive ? 'active' : ''}`}
                  onClick={() => toggleSecundaria(e.nombre)}
                  disabled={isPrincipal}
                  style={{
                    borderColor: isPrincipal ? '#eee' : color,
                    color: isActive ? 'white' : (isPrincipal ? '#ccc' : color),
                    backgroundColor: isActive ? color : 'transparent',
                    opacity: isPrincipal ? 0.4 : 1,
                    cursor: isPrincipal ? 'not-allowed' : 'pointer'
                  }}
                >
                  {e.nombre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Textarea Contenido */}
        <div className="mb-2 met-textarea-wrap text-start">
          <textarea
            placeholder="¿Qué estás pensando? Expresa lo que sientes..."
            className="w-100 p-2 resize-none form-control"
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            rows={5}
            maxLength={2000}
          />
          <p className="text-end mt-1 contador-pastel" style={{ fontSize: '0.85rem', color: '#888' }}>
            {splitter.countGraphemes(contenido)}/2000
          </p>
        </div>

        {/* Botones de Acción */}
        <div className="d-flex align-items-center mt-3 justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm met-btn-outline btn-emoji-toggle-trigger"
                onClick={() => setMostrarEmojis((prev) => !prev)}
                disabled={splitter.countGraphemes(contenido) >= 2000}
              >
                <i className="bi bi-emoji-smile me-1"></i> Emoji
              </button>
              
              {mostrarEmojis && (
                <div ref={pickerRef} style={{ position: "absolute", zIndex: 9999, bottom: "100%", left: 0, marginBottom: "10px" }}>
                  <Picker 
                    data={data} 
                    onEmojiSelect={handleEmojiClick} 
                    locale="es"
                    theme="light"
                  />
                </div>
              )}
            </div>

            <label htmlFor="imagen-upload" className="btn btn-outline-secondary btn-sm met-btn-outline mb-0 cursor-pointer">
              <i className="bi bi-image me-1"></i> Imagen
            </label>
          </div>

          <button type="submit" className="met-btn-submit px-4 py-2" disabled={loading}>
            {loading ? "Publicando..." : "Publicar"}
          </button>
        </div>

        {/* Vista previa de imagen */}
        {previewImagen && (
          <div className="mt-4 position-relative met-preview-container">
            <button
              type="button"
              className="btn btn-danger btn-sm p-1 rounded-circle shadow"
              onClick={quitarImagen}
              style={{ position: "absolute", right: "-10px", top: "-10px", zIndex: 5 }}
            >
              <i className="bi bi-x-lg"></i>
            </button>
            <img 
              src={previewImagen} 
              alt="Vista previa" 
              className="img-fluid rounded border met-preview-img" 
              style={{ maxHeight: '300px', width: '100%', objectFit: 'cover' }} 
            />
          </div>
        )}
      </div>

      <input
        type="file"
        id="imagen-upload"
        accept="image/*"
        {...register("imagenUrl")}
        className="d-none"
      />
    </form>
  );
}

export default CrearPost;