import { useAuth } from "../../context/useAuth";
import { reenviarEmail } from "../../services/usuariosServices.js";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function VerificarCorreoPendiente() {
  const { usuario, setUsuario, logout } = useAuth();
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    if (!usuario) {
      navigate("/");
    } else if (usuario.emailVerificado) {
      navigate("/principal"); // Redirige si ya está verificado
    }
  }, [usuario, navigate]);

  const handleReenviar = async () => {
    if (enviando) return;
    setEnviando(true);
    try {
      await reenviarEmail(usuario.email);
      setEnviado(true);
      toast.info("Correo reenviado. Revisa tu bandeja de entrada.", {
        position: "top-right",
      });
    } catch (error) {
      console.error(error);
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        "No se pudo reenviar el correo";

      if (msg === "Usuario ya verificado") {
        toast.success(msg, { position: "top-right" }); // verde si ya verificado
      } else {
        toast.error(msg, { position: "top-right" }); // rojo si hubo otro error
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <ToastContainer />

      <div
        className="container mt-5 rounded shadow text-center bg-white text-dark"
        style={{ padding: 20 }}
      >
        <h2 className="text-secondary">Tu cuenta no está verificada</h2>
        <p>
          Por favor revisa tu correo y haz click en el enlace para verificar tu
          cuenta.
        </p>
        <p className="text-muted mb-4">
          Si no recibiste el correo, revisa la carpeta de spam o solicita uno
          nuevo.
        </p>
        {enviado && (
          <div className="alert alert-info mt-3 text-sm">
            Correo reenviado. Revisa tu bandeja de entrada.
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={handleReenviar}
          disabled={enviando}
        >
          {enviando ? "Enviando..." : "Reenviar correo de verificación"}
        </button>
      </div>
    </>
  );
}

export default VerificarCorreoPendiente;
