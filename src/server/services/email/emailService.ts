import nodemailer from "nodemailer";

interface SendEmailParams {
  to: string;
  subject: string;
  htmlText?: string;
  plainText?: string;
}

export async function sendEmail({
  to,
  subject,
  htmlText,
  plainText
}: SendEmailParams) {

  const {
    SMTP_HOST,
    SMTP_PORT,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM
  } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {

    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: parseInt(SMTP_PORT || "587"),
      secure: SMTP_PORT === "465",
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    });

    const info = await transporter.sendMail({
      from: SMTP_FROM || SMTP_USER,
      to,
      subject,
      text: plainText || htmlText,
      html: htmlText
    });

    console.log(
      `[EMAIL] Correo real enviado exitosamente a ${to}: MessageId: ${info.messageId}`
    );

    return {
      success: true,
      simulated: false,
      message: `Correo real enviado exitosamente a ${to}`,
      messageId: info.messageId
    };
  }

  console.log(
    `[EMAIL-SIMULATION] Destinatario: ${to}\nAsunto: ${subject}\nContenido:\n${plainText || htmlText}`
  );

  return {
    success: true,
    simulated: true,
    message:
      `[Simulación] Correo registrado en servidor para ${to}. Configure las credenciales SMTP en los Ajustes para enviar correos reales.`
  };
}