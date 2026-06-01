export async function summarizeJudicialAction(text: string) {

  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY_NOT_CONFIGURED");
  }

  const { GoogleGenAI } = await import("@google/genai");

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });

  const prompt = `
Analiza esta actuación judicial y explícala en términos sencillos para alguien que no es abogado.

Indica si requiere alguna acción urgente del usuario.

Responde en español:

${text}
`;

  const result = await ai.models.generateContent({
    model: "gemini-1.5-flash",
    contents: prompt
  });

  return result.text;
}