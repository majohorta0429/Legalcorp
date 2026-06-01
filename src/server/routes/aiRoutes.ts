import { Router } from "express";
import { summarizeJudicialAction } from "../services/ia/geminiService";

const router = Router();

router.post("/summarize", async (req, res) => {

  const { text } = req.body;

  try {

    const summary = await summarizeJudicialAction(text);

    return res.json({
      summary
    });

  } catch (error: any) {

    if (error.message === "GEMINI_API_KEY_NOT_CONFIGURED") {
      return res.status(500).json({
        error: "Gemini API key not configured"
      });
    }

    console.error("Gemini Error:", error);

    return res.status(500).json({
      error: "Error con la IA",
      details: error.message
    });
  }
});

export default router;