import sgMail from '@sendgrid/mail';

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

// ─── Helper: reintenta el envío hasta N veces con espera exponencial ──────────
async function enviarConReintentos(fn, intentos = 3, delayBase = 2000) {
  for (let i = 0; i < intentos; i++) {
    try {
      const ok = await fn();
      if (ok) return true;
    } catch (err) {
      console.error(`❌ Intento ${i + 1}/${intentos} fallido:`, err.message);
    }
    if (i < intentos - 1) {
      const espera = delayBase * (i + 1); // 2s → 4s → 6s
      console.log(`⏳ Reintentando en ${espera / 1000}s...`);
      await new Promise((r) => setTimeout(r, espera));
    }
  }
  return false;
}

/**
 * Envío de correo para verificación de cuenta nueva
 */
export async function enviarCorreoVerificacion(destinatario, token) {
  const verificationUrl = `${process.env.FRONTEND_URL}/verificar-correo/${token}`;

  return enviarConReintentos(async () => {
    const msg = {
      to: destinatario,
      from: 'metanoia.verificacion@gmail.com',
      subject: 'Verifica tu correo - Metanoia',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #4F46E5; text-align: center;">¡Bienvenido a Metanoia!</h2>
          <p style="font-size: 16px; line-height: 1.5;">Gracias por unirte. Para completar tu registro y activar todas las funciones, por favor verifica tu cuenta haciendo clic en el siguiente botón:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" target="_blank" style="background-color: #4F46E5; color: white; padding: 14px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
              Verificar mi cuenta
            </a>
          </div>
          <p style="font-size: 14px; color: #555;">Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
          <p style="font-size: 12px; color: #4F46E5; word-break: break-all;">${verificationUrl}</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="font-size: 12px; color: #777; text-align: center;">Si no creaste esta cuenta, puedes ignorar este mensaje con seguridad.</p>
        </div>
      `,
    };
    await sgMail.send(msg);
    console.log("📧 Correo de verificación enviado con éxito a:", destinatario);
    return true;
  });
}

/**
 * Envío de correo para recuperar contraseña
 */
export async function enviarCorreoRecuperacion(destinatario, resetURL) {
  return enviarConReintentos(async () => {
    const msg = {
      to: destinatario,
      from: 'metanoia.verificacion@gmail.com',
      subject: 'Restablecer Contraseña - Metanoia',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: auto; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #A892E3; text-align: center;">Restablecer Contraseña</h2>
          <p style="font-size: 16px;">Has solicitado restablecer tu contraseña en Metanoia. Haz clic en el botón de abajo para continuar:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetURL}" style="display: inline-block; padding: 14px 25px; background-color: #6495ED; color: white; text-decoration: none; border-radius: 5px; font-weight: bold;">
              Restablecer ahora
            </a>
          </div>
          <p style="margin-top: 20px; color: #D9534F; font-weight: bold; text-align: center;">Este enlace es válido solo por una hora.</p>
          <p style="font-size: 12px; color: #777; text-align: center; margin-top: 20px;">Si no solicitaste este cambio, ignora este correo.</p>
        </div>
      `,
    };
    await sgMail.send(msg);
    console.log("📧 Correo de recuperación enviado con éxito a:", destinatario);
    return true;
  });
}

/**
 * Envío de correo de alerta de bienestar
 */
export async function enviarMailAlerta(destinatario) {
  return enviarConReintentos(async () => {
    const msg = {
      to: destinatario,
      from: 'metanoia.verificacion@gmail.com',
      subject: 'Queremos acompañarte - Metanoia',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 600px; margin: auto;">
          <h2 style="color: #4F46E5;">Hola, ¿cómo estás?</h2>
          <p style="font-size: 16px; line-height: 1.6;">Desde <strong>Metanoia</strong> nos importa tu bienestar. Recordá que no estás solo y siempre podés contar con nuestra red de apoyo.</p>
          <p style="font-size: 16px; line-height: 1.6;">Si sentís que necesitás hablar con alguien, podés consultar con nuestros profesionales certificados:</p>
          <div style="margin: 20px 0; text-align: center;">
            <a href="https://metanoia-utn.vercel.app" target="_blank" style="color: #4F46E5; font-weight: bold; font-size: 18px; text-decoration: underline;">Ver red de profesionales</a>
          </div>
          <p style="margin-top: 30px; font-style: italic;">Un abrazo,<br>El equipo de Metanoia</p>
        </div>
      `,
    };
    await sgMail.send(msg);
    console.log("📧 Correo de acompañamiento enviado con éxito a:", destinatario);
    return true;
  });
}