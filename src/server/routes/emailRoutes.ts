import { Router } from "express";
import { sendEmail } from "../services/email/emailService";

const router = Router();

router.post("/send-email", async (req, res) => {

  const {
    to,
    subject,
    htmlText,
    plainText
  } = req.body;

  if (!to) {
    return res.status(400).json({
      error: "El campo 'to' es obligatorio"
    });
  }
  try {
    const result = await sendEmail({
      to,
      subject,
      htmlText,
      plainText
    });

    return res.json(result);

  } catch (error: any) {

    console.error(
      "[EMAIL] Error en envío de correo:",
      error
    );

    return res.status(500).json({
      error: "Error de servidor al enviar el correo",
      details: error.message
    });
  }
});

export default router;