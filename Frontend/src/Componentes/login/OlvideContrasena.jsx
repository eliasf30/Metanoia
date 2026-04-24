import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import axios from "axios";
import { toast } from "react-toastify";
import PublicNavbar from "../PublicNavbar/PublicNavbar"; // 🟢 IMPORTADO

// Reutilizamos el CSS base
import "../login/login.css";

function OlvideContrasena() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const onSubmit = async (data) => {
    setLoading(true);
    setMessage("");
    setErrorMsg("");

    try {
      // ✅ CORRECCIÓN: Usar VITE_API_URL para que conecte con Render en producción
      const baseURL = import.meta.env.VITE_API_URL || "https://metanoia-backend-zbor.onrender.com";

      // Llama a la ruta del backend para solicitar el reseteo
      const res = await axios.post(`${baseURL}/api/usuarios/forgot-password`, {
        email: data.email,
      });

      // Usamos el mensaje de éxito del servidor
      setMessage(
        res.data.message ||
          "Si el email está registrado, revisa tu bandeja de entrada.",
      );
      toast.success("Correo enviado. Revisa tu email.");
    } catch (error) {
      console.error("Error en OlvideContrasena:", error);
      setErrorMsg(
        error.response?.data?.message || "Error al procesar la solicitud.",
      );
      toast.error("Hubo un error al enviar el correo.");
    } finally {
      setLoading(false);
    }
  };

  // 🟢 ESTILO DE COMPENSACIÓN DE ALTURA (Mantenido igual que en RecuperarContrasena)
  const compensationStyle = {
    marginTop: '-13vh',
    paddingTop: 'calc(12vh + 2rem)',
    paddingBottom: '2rem',
    minHeight: '100vh',
  };

  return (
    <div className="inicio-landing">
      {/* 🟢 BARRA DE NAVEGACIÓN PÚBLICA */}
      <PublicNavbar /> 

      <div 
        className="container d-flex justify-content-center align-items-start"
        style={compensationStyle}
      >
        <div className="text-start" style={{ maxWidth: "450px", width: "100%" }}>
          
          {/* 🟢 BOTÓN VOLVER */}
          <div className="mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate("/inicio")}
              >
                ← Volver
              </button>
            </div>

          <div className="met-card shadow p-4 text-center">
            <h3 className="fw-bold mb-4">Recuperar Contraseña 🔑</h3>

            <form onSubmit={handleSubmit(onSubmit)}>
              {/* Campo de Email */}
              <div className="mb-4 formDiv text-start">
                <label className="form-label">Ingresá tu correo electrónico</label>
                <input
                  {...register("email", { 
                    required: "El email es obligatorio",
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Email inválido"
                    }
                  })}
                  type="email"
                  className="form-control"
                  placeholder="correo@ejemplo.com"
                  autoComplete="email"
                />
                {errors.email && (
                  <p className="text-danger mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Mensajes de feedback */}
              {message && <div className="alert alert-success">{message}</div>}
              {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

              <button
                type="submit"
                className="met-btn-submit mt-2 mb-4 w-100"
                disabled={loading}
              >
                {loading ? "Enviando..." : "Enviar enlace de reseteo"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OlvideContrasena;