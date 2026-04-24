// src/Componentes/componentesLogueado/Foro/post/BotonOpcionesPost/botonOpciones.jsx

import { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faEllipsisV, faFlag, faPencil } from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import "./botonOpciones.css";
import { useAuth } from "../../../../../context/useAuth";
import { crearReporte } from "../../../../../services/reportesServices";
import { editarPublicacion } from "../../../../../services/publicacionesServices";

export default function BotonOpciones({
  id,
  autorId,
  ambito = "PUBLICACION",
  onEliminar,
  onEditar,
  tituloActual = "",
  contenidoActual = "",
  imagenUrlActual = null,
}) {
  const [abierto, setAbierto] = useState(false);
  const [mostrarModalReporte, setMostrarModalReporte] = useState(false);
  const [mostrarModalEditar, setMostrarModalEditar] = useState(false);
  const [razon, setRazon] = useState("");

  // ── Estado del formulario de edición ──
  const [tituloEdit, setTituloEdit]       = useState(tituloActual);
  const [contenidoEdit, setContenidoEdit] = useState(contenidoActual);
  const [imagenEdit, setImagenEdit]       = useState(null);
  const [previewUrl, setPreviewUrl]       = useState(null);
  const [imagenEliminada, setImagenEliminada] = useState(false);
  const [guardando, setGuardando]         = useState(false);

  const menuRef    = useRef(null);
  const fileRef    = useRef(null);
  const { usuario } = useAuth();

  const esAdmin     = usuario?.rol === "ADMIN";
  const esPsicologo = usuario?.rol === "PSICOLOGO";
  const esAutor     = usuario?.id === autorId;

  const puedeEliminar = esAdmin || esAutor;
  const puedeEditar   = (esAdmin || esAutor) && ambito === "PUBLICACION";
  // ✅ Un usuario no puede reportar su propio contenido
  const puedeReportar = !esAutor;

  // ── Cerrar menú al click fuera ──
  useEffect(() => {
    const cerrar = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setAbierto(false);
    };
    document.addEventListener("mousedown", cerrar);
    return () => document.removeEventListener("mousedown", cerrar);
  }, []);

  // ── Sincronizar props cuando el padre recarga ──
  useEffect(() => {
    setTituloEdit(tituloActual);
    setContenidoEdit(contenidoActual);
    setImagenEdit(null);
    setPreviewUrl(null);
    setImagenEliminada(false);
  }, [tituloActual, contenidoActual, imagenUrlActual]);

  // ── Cleanup preview URL ──
  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  /* ── Seleccionar nueva imagen ── */
  const handleNuevaImagen = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImagenEdit(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImagenEliminada(false);
  };

  /* ── Quitar imagen ── */
  const handleQuitarImagen = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImagenEdit(null);
    setPreviewUrl(null);
    setImagenEliminada(true);
    if (fileRef.current) fileRef.current.value = "";
  };

  /* ── Guardar edición ── */
  const handleGuardarEdicion = async () => {
    if (!tituloEdit.trim() && !contenidoEdit.trim()) return;
    setGuardando(true);
    try {
      const formData = new FormData();
      formData.append("titulo",   tituloEdit.trim());
      formData.append("contenido", contenidoEdit.trim());

      if (imagenEdit) {
        formData.append("imagen", imagenEdit);
      } else if (imagenEliminada) {
        formData.append("eliminarImagen", "true");
      }

      await editarPublicacion(id, formData);
      Swal.fire({ icon: "success", title: "Publicación actualizada ✓", timer: 1800, showConfirmButton: false });
      setMostrarModalEditar(false);
      if (onEditar) onEditar();
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "No se pudo guardar los cambios." });
    } finally {
      setGuardando(false);
    }
  };

  /* ── Eliminar publicación ── */
  const handleEliminar = async (e) => {
    e.stopPropagation();
    setAbierto(false);
    const res = await Swal.fire({
      title: "¿Eliminar publicación?",
      text: "Esta acción no se puede deshacer.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    });
    if (res.isConfirmed) {
      try {
        await onEliminar?.(id);
        Swal.fire({ icon: "success", title: "Eliminada", timer: 2000, showConfirmButton: false });
      } catch {
        Swal.fire({ icon: "error", title: "Error", text: "No se pudo eliminar la publicación." });
      }
    }
  };

  /* ── Abrir modal editar ── */
  const handleAbrirEditar = (e) => {
    e.stopPropagation();
    setAbierto(false);
    setMostrarModalEditar(true);
  };

  /* ── Abrir modal reporte ── */
  const handleAbrirModal = async (e) => {
    e.stopPropagation();
    setAbierto(false);
    const conf = await Swal.fire({
      title: "¿Estás seguro de reportar?",
      text: "Se abrirá un formulario para que selecciones el motivo.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, reportar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
    });
    if (conf.isConfirmed) setMostrarModalReporte(true);
  };

  /* ── Enviar reporte ── */
  const handleEnviarReporte = async () => {
    if (!razon) { Swal.fire("Seleccioná un motivo antes de enviar.", "", "warning"); return; }
    try {
      await crearReporte({ ambito, idObjetivo: id, idReportante: usuario?.id, razon });
      Swal.fire({ icon: "success", title: "Reporte enviado", timer: 2000, showConfirmButton: false });
      setMostrarModalReporte(false);
      setRazon("");
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Ya reportaste esto o ocurrió un problema." });
      setMostrarModalReporte(false);
    }
  };

  const imagenMostrar = previewUrl || (!imagenEliminada ? imagenUrlActual : null);

  // Si no hay ninguna acción disponible (ej. no es autor, no es admin, y no puede reportar), no mostramos el botón
  const hayAcciones = puedeReportar || puedeEditar || puedeEliminar;
  if (!hayAcciones) return null;

  return (
    <div className="boton-opciones" ref={menuRef}>

      {/* ── Botón tres puntos ── */}
      <button
        type="button"
        className="boton-tres-puntos"
        onClick={(e) => { e.stopPropagation(); setAbierto(p => !p); }}
        aria-label="Opciones"
      >
        <FontAwesomeIcon icon={faEllipsisV} />
      </button>

      {/* ── Dropdown ── */}
      {abierto && (
        <div className="menu-opciones-dropdown">
          {/* ✅ Solo se muestra si NO sos el autor */}
          {puedeReportar && (
            <button onClick={handleAbrirModal} className="opcion-item reportar">
              <span className="opcion-icon"><FontAwesomeIcon icon={faFlag} /></span>
              <span>Reportar</span>
            </button>
          )}

          {puedeEditar && (
            <button onClick={handleAbrirEditar} className="opcion-item editar">
              <span className="opcion-icon"><FontAwesomeIcon icon={faPencil} /></span>
              <span>Editar</span>
            </button>
          )}

          {puedeEliminar && (
            <button onClick={handleEliminar} className="opcion-item eliminar">
              <span className="opcion-icon"><FontAwesomeIcon icon={faTrash} /></span>
              <span>Eliminar</span>
            </button>
          )}
        </div>
      )}

      {/* ── Modal Editar ── */}
      {mostrarModalEditar && (
        <div className="modal-reporte-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="modal-reporte modal-editar">
            <h3>
              Editar publicación
              <button
                type="button"
                className="modal-editar-cerrar"
                onClick={() => setMostrarModalEditar(false)}
                aria-label="Cerrar"
              >
                <i className="bi bi-x-lg" />
              </button>
            </h3>

            <label className="modal-label">Título</label>
            <input
              type="text" className="modal-input"
              value={tituloEdit} onChange={(e) => setTituloEdit(e.target.value)}
              maxLength={100} placeholder="Título de la publicación"
            />

            <label className="modal-label">Contenido</label>
            <textarea
              className="modal-textarea"
              value={contenidoEdit} onChange={(e) => setContenidoEdit(e.target.value)}
              maxLength={2000} rows={5} placeholder="Contenido de la publicación"
            />
            <span className="modal-contador">{contenidoEdit.length}/2000</span>

            <label className="modal-label">Imagen</label>

            {imagenMostrar ? (
              <div className="modal-img-preview-wrap">
                <img src={imagenMostrar} alt="Imagen del post" className="modal-img-preview" />
                <div className="modal-img-acciones">
                  <label className="btn-img-cambiar" title="Cambiar imagen">
                    <i className="bi bi-arrow-repeat" /> Cambiar
                    <input ref={fileRef} type="file" accept="image/*" className="d-none" onChange={handleNuevaImagen} />
                  </label>
                  <button type="button" className="btn-img-quitar" onClick={handleQuitarImagen} title="Quitar imagen">
                    <i className="bi bi-trash3" /> Quitar
                  </button>
                </div>
              </div>
            ) : (
              <label className="btn-img-subir">
                <i className="bi bi-image me-1" /> Agregar imagen
                <input ref={fileRef} type="file" accept="image/*" className="d-none" onChange={handleNuevaImagen} />
              </label>
            )}

            <div className="acciones-modal">
              <button type="button" className="btn-cancelar" onClick={() => setMostrarModalEditar(false)}>
                Cancelar
              </button>
              <button type="button" className="btn-enviar btn-guardar" onClick={handleGuardarEdicion} disabled={guardando}>
                {guardando ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal Reporte ── */}
      {mostrarModalReporte && (
        <div className="modal-reporte-overlay" onClick={(e) => e.stopPropagation()}>
          <div className="modal-reporte">
            <h3>Reportar contenido</h3>
            <p>Seleccioná el motivo del reporte:</p>
            <div className="modal-select-wrap">
              <select value={razon} onChange={(e) => setRazon(e.target.value)} className="select-razon">
                <option value="">-- Seleccionar motivo --</option>
                <option value="Contenido inapropiado">Contenido inapropiado</option>
                <option value="Acoso o bullying">Acoso o bullying</option>
                <option value="Información falsa">Información falsa</option>
                <option value="Discurso de odio">Discurso de odio</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div className="acciones-modal">
              <button type="button" onClick={() => setMostrarModalReporte(false)} className="btn-cancelar">Cancelar</button>
              <button type="button" onClick={handleEnviarReporte} className="btn-enviar">Enviar reporte</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}