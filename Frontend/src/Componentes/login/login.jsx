import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/useAuth.js";
import { loginUsuario } from "../../services/usuariosServices.js";
import "../login/login.css";

function Login() {
  const [showPassword, setShowPassword] = useState(false);

  // ✅ Declaraciones de useForm unificadas
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  // ✅ Variables de estado unificadas
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ Hooks unificados
  const navigate = useNavigate();
  const { login } = useAuth();

  const onSubmit = async (data) => {
    setLoading(true);
    setErrorMsg("");
    try {
      const { token, usuario } = await loginUsuario(data);
      login(token, usuario); // guarda usuario y token en contexto
      
      navigate("/principal");
    } catch (error) {
      console.error("Error al iniciar sesión:", error);
      setErrorMsg(
        error?.error || error?.response?.data?.error || "Error inesperado",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    // ✅ Estructura de retorno (return) limpia y única
    <>
      <div>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-3 mt-4 formDiv">
            <label className="form-label">Correo electrónico</label>
            <input
              {...register("email", { required: true })}
              type="email"
              className="form-control"
              placeholder="correo@ejemplo.com"
              autoComplete="username"
            />
            {errors.email && (
              <p className="text-danger mt-1">Email requerido</p>
            )}
          </div>
          <div className="mb-3 formDiv">
            <label className="form-label">Contraseña</label>
            <div style={{ position: "relative" }}>
              <input
                {...register("password", { required: true })}
                type={showPassword ? "text" : "password"}
                className="form-control"
                placeholder="••••••••"
                autoComplete="current-password"
                style={{ paddingRight: "2.5rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  padding: "0",
                  cursor: "pointer",
                  color: "#6c757d",
                  lineHeight: 1,
                }}
              >
                <i className={`bi ${showPassword ? "bi-eye" : "bi-eye-slash"}`}></i>
              </button>
            </div>
            {errors.password && (
              <p className="text-danger mt-1">Contraseña requerida</p>
            )}

            {/* BOTÓN DE RECUPERACIÓN DE CONTRASEÑA */}
            <div className="text-end mt-1">
              <button
                type="button"
                className="btn btn-link link-metanoia p-0"
                onClick={() => navigate("/olvide-contrasena")}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </div>
          {errorMsg && (
            <div className="login-error-box">
              {errorMsg.includes("bloqueada") ? (
                <>
                  <i className="bi bi-slash-circle-fill login-error-icon"></i>
                  <div>
                    <p className="login-error-title">Cuenta bloqueada</p>
                    <p className="login-error-body">Para más información comunicate con nosotros:</p>
                    <a href="mailto:metanoia.verificacion@gmail.com" className="login-error-link">
                      metanoia.verificacion@gmail.com
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <i className="bi bi-exclamation-circle-fill login-error-icon"></i>
                  <div>
                    <p className="login-error-title">No pudimos iniciar sesión</p>
                    <p className="login-error-body">{errorMsg}</p>
                  </div>
                </>
              )}
            </div>
          )}
          <button
            type="submit"
            className="met-btn-login mt-3 mb-4"
            disabled={loading}
          >
            {loading ? "Ingresando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </>
  );
}

export default Login;