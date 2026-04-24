import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router";
import {
  obtenerUsuario,
  actualizarUsuario,
  bloquearUsuario,
} from "../../../services/usuariosServices";
import { obtenerPublicacionesPorUsuario } from "../../../services/publicacionesServices";
import { crearReporte } from "../../../services/reportesServices";
import { useAuth } from "../../../context/useAuth";
import formatearNombre from "../../../utils/formatearNombre";
import preview from "../../../images/preview.png";
import BotonChatear from "../chat/botonChatear";
import { barrios, especialidades } from "../../../utils/psicologos.js"; 
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import "./perfilPublico.css";

function PerfilPublico({ abrirChat }) {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editandoCampo, setEditandoCampo] = useState(null); 
  const [formData, setFormData] = useState({});
  const [nuevoAvatar, setNuevoAvatar] = useState(null);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [razon, setRazon] = useState("");
  const [modoEdicion, setModoEdicion] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const { usuario, setUsuario } = useAuth();

  const API_URL = import.meta.env.VITE_API_URL;
  
  const esPropio = usuario?.id?.toString() === id?.toString();

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      try {
        const data = await obtenerUsuario(id);
        data.nombre = formatearNombre(data.nombre);
        data.apellido = formatearNombre(data.apellido);
        setUser(data);
        if (data.rol === "PSICOLOGO" || data.rol === "ADMIN") {
          const publicaciones = await obtenerPublicacionesPorUsuario(id);
          setUser((prev) => ({ ...prev, publicaciones }));
        }
      } catch (err) {
        console.error("Error al cargar perfil:", err);
        toast.error("Error al cargar el perfil");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuAbierto(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (user?.avatarPreview) URL.revokeObjectURL(user.avatarPreview);
    setNuevoAvatar(file);
    const url = URL.createObjectURL(file);
    setUser((prev) => ({ ...prev, avatarPreview: url }));
  };

  const handleModoEdicion = (estado) => {
    if (estado === true) {
      setFormData({
        nombre: user?.nombre ?? "",
        apellido: user?.apellido ?? "",
        descripcion: user?.descripcion ?? "",
        telefono: user?.telefono ?? "",
        ubicacion: user?.ubicacion ?? "",
        especialidad: user?.especialidad ?? "",
      });
    } else {
      if (user?.avatarPreview) URL.revokeObjectURL(user.avatarPreview);
      setFormData({});
      setNuevoAvatar(null);
      setUser((prev) => ({ ...prev, avatarPreview: null }));
    }
    setModoEdicion(estado);
    setEditandoCampo(null); 
  };
  
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGuardar = async () => {
    try {
      const form = new FormData();
      form.append("nombre", formData.nombre ?? user.nombre);
      form.append("apellido", formData.apellido ?? user.apellido);
      form.append("descripcion", formData.descripcion ?? user.descripcion);
      form.append("telefono", formData.telefono ?? user.telefono);
      form.append("ubicacion", formData.ubicacion ?? user.ubicacion);
      form.append("especialidad", formData.especialidad ?? user.especialidad);
      if (nuevoAvatar) form.append("avatar", nuevoAvatar);

      const actualizado = await actualizarUsuario(user.id, form);
      actualizado.nombre = formatearNombre(actualizado.nombre);
      actualizado.apellido = formatearNombre(actualizado.apellido);

      setUser(actualizado);
      setUsuario(actualizado);
      setNuevoAvatar(null);
      setModoEdicion(false); 
      toast.success("Perfil actualizado con éxito 🩵");
    } catch (err) {
      console.error("Error al actualizar:", err);
      toast.error("Error al actualizar el perfil ❌");
    }
  };

  const handleAbrirModal = async (e) => {
    e.stopPropagation();
    setMenuAbierto(false);

    const confirmacion = await Swal.fire({
      title: "¿Estás seguro de reportar?",
      text: "Se abrirá un formulario para que selecciones el motivo de este perfil.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sí, reportar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
    });

    if (confirmacion.isConfirmed) setMostrarModal(true);
  };

  const handleEnviarReporte = async () => {
    if (!razon) {
      Swal.fire("Seleccioná un motivo antes de enviar.", "", "warning");
      return;
    }

    try {
      await crearReporte({ ambito: "PERFIL", idObjetivo: user.id, razon });
      setMostrarModal(false);
      setRazon("");
      await Swal.fire({
        icon: "success",
        title: "Reporte enviado",
        text: "Tu reporte fue enviado correctamente.",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.mensaje || error?.error || "Ocurrió un problema al enviar el reporte.",
      });
    }
  };

  // 🔒 Bloquear / Desbloquear usuario (toggle)
  const handleBloquearUsuario = async (usuarioId) => {
    const estaActualmenteBloqueado = user?.baneado;

    const confirm = await Swal.fire({
      title: estaActualmenteBloqueado ? "¿Desbloquear usuario?" : "¿Bloquear usuario?",
      text: estaActualmenteBloqueado
        ? "El usuario recuperará toda su actividad en la plataforma."
        : "El usuario no podrá publicar, comentar, enviar mensajes ni realizar ninguna acción.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: estaActualmenteBloqueado ? "Sí, desbloquear" : "Sí, bloquear",
      cancelButtonText: "Cancelar",
      confirmButtonColor: estaActualmenteBloqueado ? "#198754" : "#d33",
      cancelButtonColor: "#6c757d",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await bloquearUsuario(usuarioId);
      const nuevoBloqueado = res.bloqueado;

      Swal.fire({
        icon: "success",
        title: nuevoBloqueado ? "Usuario bloqueado" : "Usuario desbloqueado",
        text: nuevoBloqueado
          ? "El usuario ha sido bloqueado y no puede realizar acciones en la plataforma."
          : "El usuario puede volver a usar la plataforma con normalidad.",
        timer: 2500,
        showConfirmButton: false,
      });

      // Actualizamos el estado local para reflejar el cambio inmediatamente
      setUser((prev) => ({ ...prev, baneado: nuevoBloqueado }));
    } catch (error) {
      console.error("Error al bloquear/desbloquear usuario:", error);
      Swal.fire("Error", "No se pudo cambiar el estado del usuario.", "error");
    }
  };

  if (loading) return <p className="text-center">Cargando perfil...</p>;
  if (!user) return <p className="text-center">No se encontró el usuario.</p>;

  const displayValue = (value) => value || "No especificado";

  return (
    <div className="perfil-container">
      <div className="text-start" style={{ maxWidth: "560px", width: "100%" }}>
        <div className="mb-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => navigate(-1)}
          >
            ← Volver
          </button>
        </div>

        <div className="perfil-card">
          {/* Menú de tres puntos (SOLO SI NO ES PROPIO) */}
          {!esPropio && (
            <div 
              className="menu-opcioness" 
              ref={menuRef}
              style={{ right: '12px', top: '12px' }}
            >
              <button
                className="btn-menu"
                onClick={() => setMenuAbierto(!menuAbierto)}
              >
                <i className="bi bi-three-dots-vertical"></i>
              </button>

              {menuAbierto && (
                <div className="menu-dropdown">
                  <button onClick={handleAbrirModal}>
                    <i className="bi bi-flag text-secondary"></i>
                    Reportar perfil
                  </button>

                  {/* Solo visible si sos ADMIN y el usuario no es admin */}
                  {usuario?.rol === "ADMIN" && user.rol !== "ADMIN" && (
                    <button onClick={() => { setMenuAbierto(false); handleBloquearUsuario(user.id); }}>
                      {user.baneado ? (
                        <>
                          <i className="bi bi-person-check text-success"></i>
                          Desbloquear usuario
                        </>
                      ) : (
                        <>
                          <i className="bi bi-person-slash text-danger"></i>
                          Bloquear usuario
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 🔒 Banner de cuenta bloqueada — visible para el propio usuario */}
          {esPropio && user.baneado && (
            <div
              style={{
                background: "#fff3cd",
                border: "1px solid #ffc107",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "16px",
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                textAlign: "left",
                cursor: "default",
              }}
            >
              <i className="bi bi-slash-circle-fill text-danger" style={{ fontSize: "1.4rem", marginTop: "2px" }}></i>
              <div>
                <p style={{ margin: 0, fontWeight: 700, color: "#856404" }}>
                  Tu cuenta está bloqueada
                </p>
                <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "#856404" }}>
                  Para más información o para resolver tu situación, comunicate con nosotros:{" "}
                  <a href="mailto:metanoia.verificacion@gmail.com" style={{ color: "#856404", fontWeight: 700 }}>
                    metanoia.verificacion@gmail.com
                  </a>
                </p>
              </div>
            </div>
          )}

          {/* 🔒 Indicador de bloqueado visible para el ADMIN o visitantes */}
          {!esPropio && user.baneado && (
            <div
              style={{
                background: "#f8d7da",
                border: "1px solid #f5c2c7",
                borderRadius: "10px",
                padding: "10px 16px",
                marginBottom: "14px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                textAlign: "left",
              }}
            >
              <i className="bi bi-slash-circle-fill text-danger" style={{ fontSize: "1.2rem" }}></i>
              <p style={{ margin: 0, fontSize: "0.9rem", fontWeight: 600, color: "#842029" }}>
                Esta cuenta está bloqueada
              </p>
            </div>
          )}

          {/* Avatar */}
          <div className="avatar-wrap" style={{ position: "relative", display: "inline-block" }}>
            <img
              src={
                user.avatarPreview ||
                (user.avatar ? (user.avatar.startsWith("http") ? user.avatar : `${API_URL}/${user.avatar}`) : preview)
              }
              alt={`${user.nombre} ${user.apellido}`}
              className="avatar-img"
              onError={(e) => { e.target.src = preview; }}
              // Pequeña opacidad visual si la cuenta está bloqueada
              style={user.baneado ? { opacity: 0.75 } : {}}
            />

            {/* 🔒 Ícono de bloqueo superpuesto sobre el avatar */}
            {user.baneado && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(220, 53, 69, 0.18)",
                  pointerEvents: "none",
                }}
              >
                <i
                  className="bi bi-slash-circle-fill"
                  style={{ fontSize: "2.8rem", color: "rgba(220, 53, 69, 0.75)" }}
                />
              </div>
            )}

            {esPropio && modoEdicion && !user.baneado && (
              <>
                <input
                  id="avatarInput"
                  type="file"
                  accept="image/*"
                  className="d-none"
                  onChange={handleAvatarChange}
                />
                <label htmlFor="avatarInput" className="avatar-camera" title="Cambiar foto">
                  <i className="bi bi-camera-fill"></i>
                </label>
              </>
            )}
          </div>

          <h2 className="perfil-nombre">
            {user.usuarioAnonimo ? "Usuario Anónimo" : `${user.nombre} ${user.apellido}`}
          </h2>

          <div
            className={`perfil-badge ${
              user.rol === "ADMIN"
                ? "badge-admin"
                : user.rol === "PSICOLOGO"
                  ? "badge-psic"
                  : "badge-default"
            }`}
          >
            {user.rol === "USUARIO" 
               ? "CONSULTANTE" 
               : user.rol === "PSICOLOGO"
                  ? "PROFESIONAL"
                  : user.rol === "ADMIN"
                    ? "Administrador de Metanoia"
                    : user.rol 
            }
          </div>

          <div className="perfil-campos">
            <CampoEditable
              label="Descripción"
              nombre="descripcion"
              valor={displayValue(user.descripcion)}
              esPropio={esPropio}
              modoEdicion={modoEdicion}
              formValue={formData.descripcion} 
              onChange={handleChange}
            />

            <CampoEditable
              label="Correo Electrónico"
              nombre="email"
              valor={user.email}
              esPropio={esPropio}
              modoEdicion={false} 
              onChange={handleChange}
            />

            {user.rol === "PSICOLOGO" && (
              <CampoEditable
                label="Especialidad"
                nombre="especialidad"
                valor={displayValue(user.especialidad)}
                esPropio={esPropio}
                modoEdicion={modoEdicion}
                formValue={formData.especialidad}
                onChange={handleChange}
                tipo="select"
                opciones={especialidades}
              />
            )}

            <CampoEditable
              label="Teléfono"
              nombre="telefono"
              valor={displayValue(user.telefono)}
              esPropio={esPropio}
              modoEdicion={modoEdicion}
              formValue={formData.telefono}
              onChange={handleChange}
              tipo="input" 
            />

            <CampoEditable
              label="Ubicación"
              nombre="ubicacion"
              valor={displayValue(user.ubicacion)}
              esPropio={esPropio}
              modoEdicion={modoEdicion}
              formValue={formData.ubicacion}
              onChange={handleChange}
              tipo="select"
              opciones={barrios}
            />
          </div>

          <p className="miembro">
            Miembro en Metanoia desde:{" "}
            <span className="fecha">
              {new Date(user.createdAt).toLocaleDateString("es-AR")}
            </span>
          </p>

          <div className="acciones-row">
            {esPropio ? ( 
              modoEdicion ? (
                <>
                  <button
                    className="btn btn-secondary btn-action"
                    onClick={() => handleModoEdicion(false)}
                  >
                    <i className="bi bi-x-lg me-2"></i> Cancelar
                  </button>
                  <button
                    className="btn btn-primary btn-action"
                    onClick={handleGuardar}
                  >
                    <i className="bi bi-save me-2"></i> Guardar cambios
                  </button>
                </>
              ) : (
                // Si la cuenta está bloqueada, no mostrar el botón de editar
                !user.baneado && (
                  <button
                    className="btn btn-primary btn-action"
                    onClick={() => handleModoEdicion(true)}
                  >
                    <i className="bi bi-pencil me-2"></i> Editar perfil
                  </button>
                )
              )
            ) : (
              <BotonChatear
                usuarioDestino={user}
                abrirChat={abrirChat}
                className="met-btn-submit"
              />
            )}
          </div>
        </div>
      </div>

      {/* Modal de reporte */}
      {mostrarModal && (
        <div className="modal-reporte-overlay">
          <div className="modal-reporte">
            <h3>Reportar perfil</h3> 
            <p>Seleccioná el motivo del reporte:</p>

            <select
              value={razon}
              onChange={(e) => setRazon(e.target.value)}
              className="select-razon"
            >
              <option value="">-- Seleccionar motivo --</option>
              <option value="Contenido inapropiado">Contenido inapropiado</option>
              <option value="Acoso o bullying">Acoso o bullying</option>
              <option value="Suplantación de identidad">Suplantación de identidad</option>
              <option value="Información falsa / No es psicólogo">Información falsa / No es psicólogo</option>
              <option value="Discurso de odio">Discurso de odio</option>
              <option value="Otro">Otro</option>
            </select>

            <div className="modal-botones">
              <button className="btn-cancelar" onClick={() => setMostrarModal(false)}>
                Cancelar
              </button>
              <button className="btn-enviar" onClick={handleEnviarReporte}>
                Enviar reporte
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Subcomponente Campo Editable ---------- */
function CampoEditable({
  label,
  nombre,
  valor,
  esPropio,
  modoEdicion,
  formValue,
  onChange,
  tipo = "input",
  opciones = []
}) {
  const isEditable = esPropio && modoEdicion;

  return (
    <div className="campo-card">
      <div className="campo-header">
        <span className="campo-label">{label}</span>
      </div>

      <div className="campo-body">
        {isEditable ? (
          tipo === "select" ? (
            <select
              name={nombre}
              value={formValue ?? valor ?? ""}
              onChange={onChange}
              className="form-select"
            >
              <option value="">Seleccione una opción</option>
              {opciones.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {opcion}
                </option>
              ))}
            </select>
          ) : (
            <input
              name={nombre}
              value={formValue ?? valor ?? ""}
              onChange={onChange}
              className="form-control"
              autoFocus={nombre === 'descripcion'} 
              type={nombre === "telefono" ? "number" : "text"}
            />
          )
        ) : (
          <p className="campo-valor">{valor}</p>
        )}
      </div>
    </div>
  );
}

export default PerfilPublico;