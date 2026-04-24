/* eslint-disable no-irregular-whitespace */
import { useState, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { crearUsuario, loginUsuario, pingBackend } from "../../services/usuariosServices.js";
import { useNavigate } from "react-router";
import defaultpreview from "../../images/preview.png";
import { toast } from "react-toastify";
import { useAuth } from "../../context/useAuth.js";
import PublicNavbar from "../PublicNavbar/PublicNavbar"; 

import "./registroUsuarios.css";

// 🟢 Cláusulas con texto completo original
const CLAUSULAS_TERMINOS = [
  {
    numero: "1",
    icono: "🤝",
    titulo: "Aceptación y Definiciones",
    color: "var(--color-met-primary-dark)",
    contenido: [
      { subtitulo: "1.1. Aceptación", texto: `El Usuario declara haber leído, entendido y aceptado estos Términos y Condiciones, los cuales tienen carácter obligatorio y vinculante.` },
      { subtitulo: "1.2. Definiciones", texto: `Plataforma / Sitio: El sitio web y/o aplicación móvil Metanoia.\nUsuarios: Se refiere conjuntamente a Consultantes y Psicólogos.\nConsultante: Usuario que se registra en la Plataforma con el fin de buscar información, participar en foros o interactuar con un Psicólogo.\nPsicólogo: Usuario registrado, habilitado y verificado por la Plataforma, con la única finalidad de ofrecer orientación, información o soporte psicológico a los Consultantes dentro de la Plataforma.\nContenido: Toda información, dato, texto, imagen, video, audio o cualquier otro material publicado por los Usuarios en el Sitio.\nServicios: Los servicios ofrecidos a través de la Plataforma, que incluyen el foro de discusión, la opción de chat privado y la conexión entre Consultantes y Psicólogos.` },
    ],
  },
  {
    numero: "2",
    icono: "🛡️",
    titulo: "Naturaleza de la Plataforma y Descargo de Responsabilidad",
    color: "var(--color-met-accent-dark)",
    contenido: [
      { subtitulo: "2.1. Naturaleza del Servicio", texto: `Metanoia es una plataforma tecnológica que facilita un espacio de comunicación y un foro para la discusión e interacción entre personas. Metanoia NO es un servicio de atención psicológica de urgencia, ni de diagnóstico, ni de tratamiento formal. La Plataforma actúa únicamente como un intermediario tecnológico.` },
      { subtitulo: "2.2. Exclusión de Responsabilidad de Metanoia", texto: `Metanoia NO se responsabiliza por la veracidad, exactitud, idoneidad, exhaustividad o legalidad del Contenido publicado por los Usuarios, ya sean Consultantes o Psicólogos.\nMetanoia NO se responsabiliza por las interacciones, las decisiones, las acciones o las omisiones que surjan de la comunicación entre Consultantes y Psicólogos.\nEl Contenido y las comunicaciones en la Plataforma no reemplazan la atención psicológica profesional, la terapia individualizada o la consulta con un médico o especialista.\nMetanoia no será responsable por ningún daño, perjuicio, pérdida económica, lesión o desenlace adverso que pueda surgir del uso o la imposibilidad de uso de la Plataforma o de la confianza depositada en cualquier Contenido.\nMetanoia no será responsable por las interacciones fuera del sitio con cualquier usuario ya sea Consultante o Psicológico.\nCada Usuario es el único y exclusivo responsable del uso de la Plataforma y de las consecuencias de sus propias acciones y/o las de terceros.`, textoEmergencia: `⚠️ Importante: Si un Usuario se encuentra en una situación de crisis, emergencia o peligro inminente, debe contactar inmediatamente a los servicios de emergencia locales:` },
    ],
  },
  {
    numero: "3",
    icono: "👤",
    titulo: "Registración y Roles",
    color: "var(--color-met-primary)",
    contenido: [
      { subtitulo: "3.1. Generalidades", texto: `La registración es obligatoria para acceder a los Servicios. Es necesario ser mayor de edad y tener capacidad legal para contratar según las leyes de la República Argentina.` },
      { subtitulo: "3.2. Rol Consultante", texto: `El Consultante se registra para acceder al foro y, si lo desea, iniciar comunicación con un Psicólogo.` },
      { subtitulo: "3.3. Rol Psicólogo", texto: `La registración como Psicólogo está sujeta a la aprobación de Metanoia, que puede requerir documentación que acredite la matrícula, título profesional y habilitación legal para ejercer en su jurisdicción.\nMetanoia se reserva el derecho de rechazar o suspender la cuenta de cualquier Psicólogo si considera que no cumple con los requisitos o los estándares de conducta.\nEl Psicólogo es el único responsable de su práctica profesional y de cumplir con su código de ética.` },
      { subtitulo: "3.4. Cuenta Personal y Clave", texto: `Los Usuarios son responsables de mantener la confidencialidad de su nombre de usuario y clave de acceso y son responsables de todas las actividades que ocurran bajo su Cuenta.` },
    ],
  },
  {
    numero: "4",
    icono: "🔒",
    titulo: "Privacidad y Protección de Datos Personales (Ley 25.326)",
    color: "#6495ed",
    contenido: [
      { subtitulo: "4.1. Recolección y Uso", texto: `Los datos personales proporcionados por los Usuarios se incorporarán a una base de datos de la cual Metanoia es responsable, y se utilizarán exclusivamente para la prestación de los Servicios.` },
      { subtitulo: "4.2. Confidencialidad y Chat Privado", texto: `La información personal y el contenido compartido por el Consultante es de naturaleza sensible. Metanoia se compromete a hacer su mejor esfuerzo para proteger la privacidad de estos datos. Por lo que Metanoia no se hace responsable por cualquier hackeo que sufra la web.\nAcceso a Datos Sensibles: Solamente los Psicólogos (verificados) pueden tener acceso a los datos y el contenido que el Consultante brinda en el chat privado. La Plataforma garantiza que otros Consultantes o Usuarios no Psicólogos no tendrán acceso a estas comunicaciones privadas.\nEl Usuario declara conocer que, pese a los esfuerzos de seguridad, Internet no es un medio inexpugnable.` },
      { subtitulo: "4.3. Derechos del Titular del Dato", texto: `De conformidad con la Ley 25.326, el titular de los datos personales tiene derecho a solicitar:\n• El acceso a los datos personales es siempre que la persona lo desee.\n• Rectificación, actualización y, cuando corresponda, supresión o sometimiento a confidencialidad de los datos.\n• Solicitar el retiro o bloqueo de su nombre de los bancos de datos.\nÓrgano de Control: LA AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de datos personales.` },
    ],
  },
  {
    numero: "5",
    icono: "🚫",
    titulo: "Prohibiciones y Suspensión",
    color: "#e57373",
    contenido: [
      { subtitulo: null, texto: `Se prohíbe terminantemente a los Usuarios:\n• Publicar o transmitir Contenido ilegal, obsceno, abusivo, difamatorio, injurioso o que vulnere derechos de terceros.\n• Enviar archivos que contengan virus, malware o cualquier código malicioso.\n• Usar la Plataforma para violar cualquier norma vigente.\n• Hacerse pasar por otra persona o consignar datos falsos al registrarse.\n• Promover, alentar o realizar actos de auto-lesión, violencia o actividades ilegales.\nMetanoia se reserva el derecho de suspender o inhabilitar temporal o definitivamente a cualquier Usuario que incumpla estos Términos y Condiciones.` },
    ],
  },
  {
    numero: "6",
    icono: "📝",
    titulo: "Modificación y Jurisdicción",
    color: "var(--color-met-accent-dark)",
    contenido: [
      { subtitulo: "6.1. Modificación de los Términos", texto: `Metanoia podrá modificar estos Términos y Condiciones en cualquier momento. Los cambios serán informados a los Usuarios. El uso continuado del Sitio implica la aceptación de los Términos modificados.` },
      { subtitulo: "6.2. Ley Aplicable y Jurisdicción", texto: `Los presentes Términos y Condiciones se rigen sin excepción por las leyes de la República Argentina. Ante cualquier conflicto, serán competentes Tribunales ordinarios de la ciudad de Cordoba (o la jurisdicción que se defina) con competencia en la materia.` },
    ],
  },
  {
    numero: "7",
    icono: "💬",
    titulo: "Moderación del Foro y Contenido Público",
    color: "#0891b2",
    contenido: [
      { subtitulo: "7.1. Lineamientos de Contenido", texto: `Todo el Contenido publicado en las áreas públicas del foro debe ser respetuoso, constructivo y estar en consonancia con el espíritu de la salud mental y el bienestar. Se prohíbe el discurso de odio, el acoso, la promoción de autolesiones o violencia, y la publicación de información confidencial de terceros.` },
      { subtitulo: "7.2. Derecho de Moderación", texto: `Metanoia se reserva el derecho absoluto (pero no la obligación) de monitorear, revisar, editar, rechazar o eliminar cualquier Contenido publicado por los Usuarios en el foro que, a su exclusivo criterio, incumpla estos Términos y Condiciones o se considere inapropiado, ilegal o perjudicial para otros Usuarios o para la reputación de la Plataforma.` },
      { subtitulo: "7.3. Eliminación por Incumplimiento", texto: `El Usuario acepta que Metanoia puede eliminar Contenido sin previo aviso si se detecta un incumplimiento grave de las reglas de convivencia o de la ley.` },
    ],
  },
  {
    numero: "8",
    icono: "👩‍💼",
    titulo: "Responsabilidades Específicas del Psicólogo",
    color: "var(--color-met-primary-dark)",
    contenido: [
      { subtitulo: "8.1. Práctica Profesional Externa", texto: `El Psicólogo reconoce que su registro en Metanoia no implica una relación de dependencia laboral con la Plataforma. El Psicólogo actúa en su propio nombre y es exclusivamente responsable de las implicaciones legales y éticas de su práctica en línea.` },
      { subtitulo: "8.2. Veracidad y Habilitación", texto: `El Psicólogo garantiza que toda la información provista durante el registro (matrícula, título, habilitación) es veraz, y se compromete a mantener su habilitación vigente durante el tiempo que utilice los Servicios.` },
      { subtitulo: "8.3. Código de Ética", texto: `El Psicólogo se compromete a adherir y cumplir estrictamente el Código de Ética de la profesión de Psicólogo de su jurisdicción (ej. Argentina), incluyendo la ley de Secreto Profesional. Metanoia no se responsabiliza por la violación de dicho secreto o código por parte del Psicólogo.` },
      { subtitulo: "8.4. Limitación del Servicio en Línea", texto: `El Psicólogo debe ser consciente de las limitaciones de la orientación en línea. Si el Psicólogo determina que el Consultante requiere atención presencial, terapia formal o presenta una situación de riesgo, tiene la obligación ética de notificar al Consultante de esta necesidad y, si corresponde, proporcionar recursos de emergencia fuera de la Plataforma.` },
      { subtitulo: "8.5. Descargo por Relación Profesional", texto: `Metanoia no es responsable por la calidad, el contenido, la duración, la frecuencia o la falta de continuidad de la relación profesional que se establezca o se intente establecer entre el Psicólogo y el Consultante a través de la Plataforma. Cualquier disputa o reclamo derivado de dicha relación deberá resolverse directamente entre el Consultante y el Psicólogo.` },
    ],
  },
];


function RegistroUsuarios() {
  const [showPassword, setShowPassword] = useState(false);
  const [preview, setPreview] = useState(defaultpreview);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  // 🟢 MEJORADO: Estado para el modal de Términos y Condiciones
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [hasReadTerms, setHasReadTerms] = useState(false); // habilita el botón solo al llegar al final
  const termsScrollRef = useRef(null);


  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm();

  const navigate = useNavigate();
  const { login } = useAuth();

  const password = watch("password");
  
  // Función de validación de edad (mayor o igual a 18 años)
  const validarMayoriaEdad = (fechaNacimiento) => {
    if (!fechaNacimiento) return "La fecha de nacimiento es requerida.";
    
    const fechaNac = new Date(fechaNacimiento);
    const fechaActual = new Date();
    const edad = fechaActual.getFullYear() - fechaNac.getFullYear();
    const mes = fechaActual.getMonth() - fechaNac.getMonth();
    
    // Ajuste por el mes y día
    if (mes < 0 || (mes === 0 && fechaActual.getDate() < fechaNac.getDate())) {
      return edad - 1 >= 18 || "Debes ser mayor de 18 años para registrarte.";
    }
    
    return edad >= 18 || "Debes ser mayor de 18 años para registrarte.";
  };


  const onsubmit = async (dataUsuario) => {
    try {
      setLoading(true);
      setErrorMsg("");

      // 🔥 Ping al backend para despertarlo antes de enviar el formulario.
      // Si Render está en cold start, este request lo activa.
      // El segundo de espera le da margen para que la red esté lista al enviar el correo.
      await pingBackend();
      await new Promise((r) => setTimeout(r, 1000));

      const formData = new FormData();

      for (const key in dataUsuario) {
        // 🟢 Excluimos los nuevos campos de checkbox que no van al backend
        if (key !== "avatar" && key !== "terminos" && key !== "mayorEdad" && dataUsuario[key]) {
          formData.append(key, dataUsuario[key]);
        }
      }

      if (dataUsuario.avatar && dataUsuario.avatar[0]) {
        formData.append("avatar", dataUsuario.avatar[0]);
      }

      formData.append("rol", "USUARIO");

      const res = await crearUsuario(formData);
      toast.success("¡Usuario registrado con éxito!");

      const loginData = {
        email: dataUsuario.email,
        password: dataUsuario.password,
      };
      const responseLogin = await loginUsuario(loginData);
      login(responseLogin.token, responseLogin.usuario);

      navigate("/principal");
    } catch (error) {
      console.error(error);
      if (error.response?.data?.error) {
        setErrorMsg(error.response.data.error);
      } else {
        setErrorMsg("Error creando usuario");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (data) => {
    const file = data.target.files[0];
    if (file) {
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
      if (!allowedTypes.includes(file.type)) {
        setErrorMsg("Formato de imagen no permitido");
        return;
      }
      setPreview(URL.createObjectURL(file));
    }
  };

  // 🟢 NUEVO: Handler para mostrar el modal de términos
  const handleShowTerms = (e) => {
      e.preventDefault();
      setHasReadTerms(false); // resetea al abrir
      setShowTermsModal(true);
  };

  // 🟢 NUEVO: Detecta si el usuario llegó al final del scroll
  const handleTermsScroll = useCallback((e) => {
    const el = e.target;
    const atBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 20; // 20px de tolerancia
    if (atBottom) setHasReadTerms(true);
  }, []);
  
  // 🟢 AJUSTE DE COMPENSACIÓN (REVISADO): 
  // -13vh para anular el padding del #root.
  // 12vh (Navbar) + 1rem (Margen superior de la tarjeta)
  const compensationStyle = {
    marginTop: '-13vh', 
    paddingTop: 'calc(12vh + 1rem)', 
    paddingBottom: '2rem', 
    minHeight: '100vh', 
  };


  return (
    <div className="inicio-landing">
      {/* BARRA DE NAVEGACIÓN PÚBLICA */}
      <PublicNavbar /> 
      
      {/* 🟢 CAMBIO: Usamos div y aplicamos el estilo de compensación */}
      <div 
        style={compensationStyle} 
        className="d-flex justify-content-center w-100"
      >
        <div className="container d-flex justify-content-center">
          <div className="text-start" style={{ maxWidth: "550px", width: "100%" }}>
            
            {/* 🟢 DEVOLVEMOS EL BOTÓN VOLVER */}
            <div className="mb-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => navigate("/registro")} /* Vuelve al selector de roles */
              >
                ← Volver
              </button>
            </div>
            
            <div className="met-card shadow p-4 register-card w-100">
              <h2 className="text-center fw-bold mb-4">
                Registro de Consultante
              </h2>
              
              <form onSubmit={handleSubmit(onsubmit)}>
                
                {/* Imagen y descripcion */}
                <div className="mb-3 formDiv">
                  <label className="form-label text-start"></label>
                  <div className="mb-3 d-flex align-items-start gap-3 met-descripcion-container">
                    <img
                      src={preview}
                      alt="preview"
                      className="mb-3 d-flex flex-column align-items-center met-preview-image"
                    />
                    <div className="d-flex flex-column w-100">
                      <textarea
                        {...register("descripcion", {
                          maxLength: {
                            value: 200,
                            message: "Máximo 200 caracteres permitidos",
                          },
                        })}
                        maxLength={200}
                        className="form-control descripcion-textarea"
                        placeholder="Escribe una breve descripción (Máx 200 caracteres)"
                        style={{ minHeight: "130px", resize: "none" }}
                      />
                      <p className="met-contador-caracteres">
                        {watch("descripcion")?.length || 0}/200
                      </p>
                      {errors.descripcion && (
                        <p className="text-danger">
                          {errors.descripcion.message}
                        </p>
                      )}
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="form-control"
                    {...register("avatar")}
                    onChange={handleImageChange}
                  />
                </div>
                
                {/* Nombre y Apellido (Alineado con Psicólogos) */}
                <div className="mb-3 mt-4 formDiv">
                  <label className="form-label d-block text-start mb-2">
                    Nombre completo <span className="text-danger">*</span>
                  </label>
                  <div className="row">
                    <div className="col">
                      <input
                        {...register("nombre", {
                          required: "Nombre requerido",
                          minLength: { value: 2, message: "Mínimo 2 caracteres" },
                          maxLength: {
                            value: 30,
                            message: "Máximo 30 caracteres",
                          },
                        })}
                        type="text"
                        className="form-control"
                        placeholder="Nombre"
                      />
                      {errors.nombre && (
                        <p className="text-danger">{errors.nombre.message}</p>
                      )}
                    </div>
                    <div className="col">
                      <input
                        {...register("apellido", {
                          required: "Apellido requerido",
                          minLength: { value: 2, message: "Mínimo 2 caracteres" },
                          maxLength: {
                            value: 30,
                            message: "Máximo 30 caracteres",
                          },
                        })}
                        type="text"
                        className="form-control"
                        placeholder="Apellido"
                      />
                      {errors.apellido && (
                        <p className="text-danger">{errors.apellido.message}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* 🟢 MODIFICACIÓN: Fecha de Nacimiento y Género (AHORA OBLIGATORIOS) */}
                <div className="mb-3 mt-4 formDiv">
                  <div className="row">
                    {/* Fecha de Nacimiento */}
                    <div className="col">
                      <p className="text-start m-1">
                        Fecha de Nacimiento <span className="text-danger">*</span>
                      </p>
                      <input
                        {...register("fechaNacimiento", {
                          required: "Fecha de nacimiento requerida",
                          validate: validarMayoriaEdad, // 🟢 Validar la edad aquí
                        })}
                        type="date"
                        className="form-control"
                      />
                      {errors.fechaNacimiento && (
                        <p className="text-danger">
                          {errors.fechaNacimiento.message}
                        </p>
                      )}
                    </div>
                    {/* Género */}
                    <div className="col">
                      <p className="text-start m-1">
                        Género <span className="text-danger">*</span>
                      </p>
                      <select
                        {...register("genero", {
                          required: "Seleccione un género",
                        })}
                        className="form-select"
                        defaultValue=""
                      >
                        <option value="" disabled>
                          Selecciona
                        </option>
                        <option value="masculino">Masculino</option>
                        <option value="femenino">Femenino</option>
                        <option value="otro">Otro</option>
                        <option value="prefiero_no_decirlo">
                          Prefiero no decirlo
                        </option>
                      </select>
                      {errors.genero && (
                        <p className="text-danger">{errors.genero.message}</p>
                      )}
                    </div>
                  </div>
                </div>
                
                
                {/* Email */}
                <div className="mb-3 formDiv text-start">
                  <label className="form-label">
                    Correo electrónico <span className="text-danger">*</span>
                  </label>
                  <input
                    {...register("email", { required: "Correo electrónico requerido" })}
                    type="email"
                    className="form-control"
                    placeholder="correo@ejemplo.com"
                    autoComplete="username"
                  />
                  {errors.email && (
                    <p className="text-danger mt-1">{errors.email.message}</p>
                  )}
                </div>
                
                {/* Contraseña */}
                <div className="mb-3 formDiv text-start">
                  <label className="form-label">
                    Contraseña <span className="text-danger">*</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      {...register("password", {
                        required: "Contraseña requerida",
                        minLength: { value: 6, message: "La contraseña debe tener al menos 6 caracteres" },
                      })}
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
                    <p className="text-danger mt-1">{errors.password.message}</p>
                  )}
                </div>
                
                {/* Confirmar Contraseña */}
                <div className="mb-3 formDiv text-start">
                  <label className="form-label d-block text-start">
                    Confirmar Contraseña <span className="text-danger">*</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      {...register("confirmarPassword", {
                        required: "Debe confirmar la contraseña",
                        validate: (value) =>
                          value === password || "Las contraseñas no coinciden",
                      })}
                      type={showPassword ? "text" : "password"}
                      className="form-control"
                      placeholder="••••••••"
                      autoComplete="new-password"
                      onPaste={(e) => e.preventDefault()}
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
                  {errors.confirmarPassword && (
                    <p className="text-danger">
                      {errors.confirmarPassword.message}
                    </p>
                  )}
                </div>
                
                {/* 🟢 MODIFICACIÓN: Checkboxes de Mayoría de Edad y Términos */}
                <div className="mb-3 mt-4 formDiv text-start">
                  {/* Checkbox: Mayor de 18 años (Ley 26579) */}
                  <div className="form-check mb-3">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="mayorEdad"
                      {...register("mayorEdad", {
                        required: "Debe declarar que es mayor de 18 años (Ley 26579).",
                      })}
                    />
                    <label htmlFor="mayorEdad" className="form-check-label">
                      Declaro ser mayor de edad Ley 26579 <span className="text-danger">*</span>
                    </label>
                    {errors.mayorEdad && (
                      <p className="text-danger">{errors.mayorEdad.message}</p>
                    )}
                  </div>

                  {/* Checkbox: Aceptar Términos y Condiciones (con link) */}
                  <div className="mb-3">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "nowrap" }}>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        id="terminos"
                        disabled={!hasReadTerms}
                        {...register("terminos", {
                          required: "Debe aceptar los términos y condiciones.",
                        })}
                        style={{ 
                          flexShrink: 0, 
                          marginTop: 0,
                          cursor: hasReadTerms ? "pointer" : "not-allowed" 
                        }}
                      />
                      <label 
                        htmlFor="terminos" 
                        style={{ 
                          margin: 0, 
                          whiteSpace: "nowrap",
                          cursor: hasReadTerms ? "pointer" : "default",
                          fontSize: "0.95rem"
                        }}
                      >
                        Acepto los{" "}
                        <button
                          type="button"
                          className="btn btn-link link-metanoia p-0 align-baseline"
                          onClick={handleShowTerms}
                          style={{ fontSize: "inherit", verticalAlign: "baseline", whiteSpace: "nowrap" }}
                        >
                          Términos y Condiciones
                        </button>
                        {" "}<span className="text-danger">*</span>
                      </label>
                    </div>
                    {!hasReadTerms && (
                      <p style={{ fontSize: "0.78rem", color: "#b45309", margin: "4px 0 0 26px" }}>
                        Leé los términos primero para poder marcar esta opción
                      </p>
                    )}
                    {errors.terminos && (
                      <p className="text-danger mb-0" style={{ fontSize: "0.85rem", marginLeft: "26px" }}>
                        {errors.terminos.message}
                      </p>
                    )}
                  </div>

              
                  
                </div>
                
                {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
                
                {/* 🟢 MODIFICACIÓN: Contenedor para centrar el botón y asegurar ancho completo */}
                <div className="d-flex justify-content-center">
                  <button
                    type="submit"
                    className="met-btn-submit w-100 mt-2 mb-4"
                    disabled={loading}
                  >
                    {loading ? "Registrando..." : "Registrarse"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      
      {/* 🟢 MEJORADO: Modal de Términos y Condiciones */}
      {showTermsModal && (
        <div 
          className="modal-reporte-overlay" 
          style={{ zIndex: 99999 }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowTermsModal(false); }}
        > 
          <div 
            className="modal-reporte" 
            style={{ 
              maxWidth: '620px', 
              width: '95vw',
              maxHeight: '85vh', 
              display: 'flex', 
              flexDirection: 'column',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
            }}
          >
            {/* Header del Modal */}
            <div style={{ 
              background: 'linear-gradient(135deg, var(--color-met-primary-dark), var(--color-met-accent-dark))',
              padding: '20px 24px',
              color: 'white',
              flexShrink: 0
            }}>
              <h4 className="mb-1 fw-bold" style={{ fontSize: '1.2rem' }}>
                📜 Términos y Condiciones de Uso
              </h4>
              <p className="mb-0" style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                Metanoia · Leé cada cláusula antes de aceptar
              </p>
            </div>

            {/* Indicador de lectura */}
            {!hasReadTerms && (
              <div style={{ 
                background: '#fff8e1', 
                borderBottom: '1px solid #ffe082',
                padding: '8px 20px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.82rem',
                color: '#b45309'
              }}>
                <i className="bi bi-arrow-down-circle-fill"></i>
                <span>Desplazate hasta el final para poder aceptar los términos</span>
              </div>
            )}
            {hasReadTerms && (
              <div style={{ 
                background: '#f0fdf4', 
                borderBottom: '1px solid #86efac',
                padding: '8px 20px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.82rem',
                color: '#15803d'
              }}>
                <i className="bi bi-check-circle-fill"></i>
                <span>¡Leíste todos los términos! Ya podés aceptarlos.</span>
              </div>
            )}

            {/* Cuerpo scrolleable */}
            <div 
              ref={termsScrollRef}
              onScroll={handleTermsScroll}
              style={{ 
                overflowY: 'auto', 
                padding: '20px 24px',
                flex: 1,
                textAlign: 'left',
                background: '#fafbff'
              }}
            >
              <p style={{ fontSize: '0.85rem', color: 'var(--color-met-text-light)', marginBottom: '20px', lineHeight: 1.6 }}>
                Los presentes Términos y Condiciones de Uso rigen el acceso y la utilización del sitio web y/o aplicación móvil <strong>Metanoia</strong>. El uso del Sitio implica la aceptación plena y sin reservas de todos los Términos y Condiciones aquí detallados.
              </p>

              {CLAUSULAS_TERMINOS.map((clausula) => (
                <div 
                  key={clausula.numero}
                  style={{ 
                    marginBottom: '16px',
                    borderRadius: '10px',
                    border: '1px solid #e8ecf4',
                    overflow: 'hidden',
                    background: 'white',
                    boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
                  }}
                >
                  {/* Cabecera de cláusula */}
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '10px',
                    padding: '10px 16px',
                    background: `${clausula.color}18`,
                    borderBottom: `2px solid ${clausula.color}40`
                  }}>
                    <span style={{ fontSize: '1.2rem' }}>{clausula.icono}</span>
                    <div>
                      <span style={{ 
                        fontSize: '0.7rem', 
                        fontWeight: 700, 
                        color: clausula.color, 
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                      }}>
                        Cláusula {clausula.numero}
                      </span>
                      <p className="mb-0 fw-bold" style={{ fontSize: '0.9rem', color: 'var(--color-met-text)' }}>
                        {clausula.titulo}
                      </p>
                    </div>
                  </div>
                  {/* Contenido completo de la cláusula */}
                  <div style={{ padding: '12px 16px' }}>
                    {clausula.contenido.map((bloque, idx) => (
                      <div key={idx} style={{ marginBottom: clausula.contenido.length > 1 ? '12px' : '0' }}>
                        {bloque.subtitulo && (
                          <p style={{ 
                            fontWeight: 700, 
                            fontSize: '0.82rem', 
                            color: clausula.color,
                            marginBottom: '4px',
                          }}>
                            {bloque.subtitulo}
                          </p>
                        )}
                        <p className="mb-0" style={{ 
                          fontSize: '0.84rem', 
                          color: 'var(--color-met-text)', 
                          lineHeight: 1.7,
                          whiteSpace: 'pre-line'
                        }}>
                          {bloque.texto}
                        </p>
                        {bloque.textoEmergencia && (
                          <div style={{
                            marginTop: '10px',
                            padding: '10px 14px',
                            background: '#fff3cd',
                            border: '1px solid #ffc107',
                            borderRadius: '8px',
                            fontSize: '0.84rem',
                            lineHeight: 1.7,
                          }}>
                            <p className="mb-1" style={{ color: '#856404' }}>{bloque.textoEmergencia}</p>
                            <p className="mb-0" style={{ color: '#856404' }}>
                              <strong>107</strong> — Ambulancia &nbsp;·&nbsp; <strong>911</strong> — Emergencias &nbsp;·&nbsp; <strong>102</strong> — Ayuda a menores &nbsp;·&nbsp; <strong>0800 345 1435</strong> — Atención al suicida
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Marcador de final del texto */}
              <div style={{ 
                textAlign: 'center', 
                padding: '16px',
                color: 'var(--color-met-text-light)',
                fontSize: '0.8rem',
                borderTop: '1px dashed #e0e0e0',
                marginTop: '8px'
              }}>
                <i className="bi bi-check2-all me-1"></i>
                Fin de los Términos y Condiciones · Metanoia © 2025
              </div>
            </div>

            {/* Footer del Modal */}
            <div style={{ 
              padding: '16px 24px', 
              borderTop: '1px solid #e8ecf4', 
              display: 'flex', 
              gap: '12px',
              justifyContent: 'flex-end',
              background: 'white',
              flexShrink: 0
            }}>
              <button 
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setShowTermsModal(false)}
              >
                Cerrar
              </button>
              <button 
                className="met-btn-submit btn-sm"
                disabled={!hasReadTerms}
                onClick={() => setShowTermsModal(false)}
                style={{ 
                  opacity: hasReadTerms ? 1 : 0.45, 
                  cursor: hasReadTerms ? 'pointer' : 'not-allowed',
                  padding: '6px 20px',
                  fontSize: '0.9rem'
                }}
                title={!hasReadTerms ? "Desplazate hasta el final para habilitar este botón" : ""}
              >
                {hasReadTerms ? "✓ Entendido" : "Llegá al final para aceptar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegistroUsuarios;