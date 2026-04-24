import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router";
import axios from "axios";
import { toast } from "react-toastify";
import PublicNavbar from "../PublicNavbar/PublicNavbar";

// Reutilizamos el CSS para la estética de la tarjeta y los inputs
import "../login/login.css";

function RestablecerContrasena() {
  // Captura el token de la URL (ruta /reset-password/:token)
  const { token } = useParams();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false); // Estado de éxito
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm();
  const newPassword = watch("newPassword");

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMsg("");

    if (!token) {
      setErrorMsg(
        "Error: Token de seguridad no encontrado. Por favor, solicita el reseteo nuevamente.",
      );
      setLoading(false);
      return;
    }

    try {
      // ✅ CORRECCIÓN: Usar VITE_API_URL que es la que configuramos en Vercel
      const baseURL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com"; 
      
      // ✅ CORRECCIÓN PRINCIPAL: Enviar el token en el BODY, no en la URL
      await axios.post(`${baseURL}/api/usuarios/reset-password`, {
        token: token,              // ← Token en el body
        newPassword: data.newPassword,  // ← Nueva contraseña en el body
      });

      setSuccess(true); // Activar estado de éxito
      toast.success("¡Contraseña restablecida con éxito! Redirigiendo al login...");
      
      // Redirigir después de 2 segundos para que el usuario vea el mensaje
      setTimeout(() => {
        window.location.href = "/inicio"; // Redirección a la página de login
      }, 2000);
    } catch (error) {
      console.error("Error al restablecer contraseña:", error);
      setErrorMsg(
        error.response?.data?.message ||
          "Error al restablecer. Verifica el enlace o solicita uno nuevo.",
      );
      toast.error(
        error.response?.data?.message || "Error al restablecer la contraseña.",
      );
    } finally {
      setLoading(false);
    }
  };

  // 🟢 ESTILO DE COMPENSACIÓN DE ALTURA DEL NAVBAR (Respetado)
  const compensationStyle = {
    marginTop: '-13vh', // Sube el contenido para anular el padding: 13vh del #root
    paddingTop: 'calc(12vh + 2rem)', // 12vh (Navbar) + 2rem (margen extra)
    paddingBottom: '2rem',
    minHeight: '100vh',
  };

  return (
    <div className="inicio-landing">
      {/* 🟢 BARRA DE NAVEGACIÓN PÚBLICA */}
      <PublicNavbar /> 

      <div 
        className="container d-flex justify-content-center align-items-start"
        style={compensationStyle} // 🟢 USAMOS EL ESTILO DE COMPENSACIÓN
      >
        {/* CONTENEDOR PRINCIPAL QUE DEFINE EL ANCHO MÁXIMO (450px) */}
        <div className="text-start" style={{ maxWidth: "450px", width: "100%" }}>
          
          {/* 🟢 BOTÓN VOLVER (A Inicio de Sesión) */}
          <div className="mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate("/inicio")}
              >
                ← Volver
              </button>
            </div>

          <div
            className="met-card shadow p-4 text-start" /* 🟢 AÑADIDO text-start para que los labels queden a la izquierda */
          >
            <h3 className="fw-bold mb-4 text-center">Definir Nueva Contraseña</h3>

            {/* Mensaje de éxito con redirección */}
            {success ? (
              <div className="text-center">
                <div className="alert alert-success">
                  <i className="bi bi-check-circle-fill fs-1 d-block mb-3"></i>
                  <h5>¡Contraseña restablecida con éxito!</h5>
                  <p className="mb-0">Redirigiendo al inicio de sesión...</p>
                  <div className="spinner-border spinner-border-sm mt-3" role="status">
                    <span className="visually-hidden">Redirigiendo...</span>
                  </div>
                </div>
              </div>
            ) : !token ? (
              <div className="alert alert-danger">
                El enlace de reseteo es inválido o el token está ausente. Vuelve
                a solicitar el reseteo de contraseña.
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)}>
                {/* Nueva Contraseña */}
                <div className="mb-3 formDiv text-start">
                  <label className="form-label">Nueva Contraseña</label>
                  <div className="input-group">
                    <input
                      {...register("newPassword", {
                        required: "Contraseña requerida",
                        minLength: { value: 6, message: "Mínimo 6 caracteres" },
                      })}
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <i className="bi bi-eye text-primary"></i>
                      ) : (
                        <i className="bi bi-eye-slash text-secondary"></i>
                      )}
                    </button>
                  </div>
                  {errors.newPassword && (
                    <p className="text-danger mt-1">
                      {errors.newPassword.message}
                    </p>
                  )}
                </div>

                {/* Confirmar Nueva Contraseña */}
                <div className="mb-3 formDiv text-start">
                  <label className="form-label">Confirmar Contraseña</label>
                  <div className="input-group">
                    <input
                      {...register("confirmPassword", {
                        required: "Debe confirmar la contraseña",
                        validate: (value) =>
                          value === newPassword ||
                          "Las contraseñas no coinciden",
                      })}
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      onPaste={(e) => e.preventDefault()}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <i className="bi bi-eye text-primary"></i>
                      ) : (
                        <i className="bi bi-eye-slash text-secondary"></i>
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-danger mt-1">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

                <button
                  type="submit"
                  className="met-btn-submit mt-3 mb-4 w-100"
                  disabled={loading}
                >
                  {loading ? "Restableciendo..." : "Restablecer Contraseña"}
                </button>

                {/* BOTONES EXTRA */}
                <div className="d-flex flex-column gap-2 mt-2 text-center">
                  <button
                    type="button"
                    className="btn btn-link link-metanoia p-0"
                    onClick={() => navigate("/olvide-contrasena")}
                  >
                    Enviar mail nuevamente
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default RestablecerContrasena;