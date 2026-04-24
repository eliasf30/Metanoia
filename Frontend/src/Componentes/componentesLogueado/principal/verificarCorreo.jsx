import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { verificarEmail } from "../../../services/usuariosServices.js";
import { useAuth } from "../../../context/useAuth";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function VerificarCorreo() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { setUsuario } = useAuth();
  const verificadoRef = useRef(false);

  const [mensaje, setMensaje] = useState("Verificando tu cuenta...");
  const [estado, setEstado] = useState("verificando"); // "verificando" | "exito" | "error"

  useEffect(() => {
    // Evitamos que se ejecute dos veces (importante para tokens de un solo uso)
    if (verificadoRef.current) return; 
    verificadoRef.current = true;

    const verificar = async () => {
      try {
        if (!token) {
          setEstado("error");
          setMensaje("No se encontró un token de verificación.");
          return;
        }

        const res = await verificarEmail(token);
        // Ajustamos para aceptar .message o .mensaje según devuelva tu backend
        const msg = res.message || res.mensaje || "¡Correo verificado con éxito!";
        
        setMensaje(msg);
        setEstado("exito");

        // ✅ Actualizamos el estado global del usuario
        setUsuario((prev) => {
          if (prev) {
            const nuevo = { ...prev, emailVerificado: true };
            localStorage.setItem("usuario", JSON.stringify(nuevo));
            return nuevo;
          }
          return prev;
        });

        toast.success(msg, {
          position: "top-right",
          autoClose: 3000,
        });

        // Redirigimos tras 3 segundos
        setTimeout(() => navigate("/principal"), 3000);

      } catch (error) {
        console.error("Error al verificar correo:", error);

        // Capturamos el mensaje de error del backend
        let msg = error.response?.data?.mensaje || error.response?.data?.message || "Error al verificar el correo.";

        // Manejo de token expirado o ya verificado
        const msgLower = msg.toLowerCase();
        
        if (msgLower.includes("ya verificado")) {
          setMensaje(msg);
          setEstado("exito");
          toast.info(msg, { position: "top-right" });
          setTimeout(() => navigate("/principal"), 2000);
        } else if (msgLower.includes("expirado") || msgLower.includes("inválido")) {
          setMensaje("El enlace ha expirado o no es válido. Por favor, solicita uno nuevo.");
          setEstado("error");
          toast.error("Enlace expirado", { position: "top-right" });
        } else {
          setMensaje(msg);
          setEstado("error");
          toast.error(msg, { position: "top-right", autoClose: 5000 });
        }
      }
    };

    verificar();
  }, [token, setUsuario, navigate]);

  const containerStyle = {
    minHeight: "60vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center"
  };

  return (
    <div className="container" style={containerStyle}>
      <div className="met-card shadow p-5 text-center" style={{ maxWidth: "500px", width: "100%" }}>
        
        {estado === "verificando" && (
          <div>
            <div className="spinner-border text-primary mb-3" role="status"></div>
            <p className="text-muted">{mensaje}</p>
          </div>
        )}

        {estado === "exito" && (
          <div>
            <div className="display-1 text-success mb-3">✅</div>
            <h3 className="fw-bold text-success">¡Excelente!</h3>
            <p>{mensaje}</p>
            <button className="met-boton w-100 mt-3" onClick={() => navigate("/principal")}>
              Ir al Inicio
            </button>
          </div>
        )}

        {estado === "error" && (
          <div>
            <div className="display-1 text-danger mb-3">❌</div>
            <h3 className="fw-bold text-danger">Ups...</h3>
            <p>{mensaje}</p>
            <button className="btn btn-outline-secondary w-100 mt-3" onClick={() => navigate("/inicio")}>
              Volver al Inicio
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VerificarCorreo;