import { Router } from "express";
import { searchProcess } from "../services/scraper/ramaSearchService";
import { getProcessDetails } from "../services/scraper/ramaDetailsService";

const router = Router();

router.get("/search", async (req, res) => {

  const { radicacion } = req.query;

  if (typeof radicacion !== "string") {
    return res.status(400).json({
      error: "Radicación inválida"
    });
  }

  try {

    const result = await searchProcess(radicacion);

    return res.json(result);

  } catch (error: any) {

    if (error.message === "BUSY_SERVER") {
      return res.status(429).json({
        error: "El servidor judicial está ocupado procesando otra consulta. Intente en unos segundos."
      });
    }

    console.error("Error en búsqueda:", error);

    return res.status(500).json({
      error: "Error interno del servidor"
    });
  }
});

router.get("/details/:id", async (req, res) => {

  const { id } = req.params;

  console.log(`[BACKEND] API Actuaciones for ID: ${id}`);

  try {

    const result = await getProcessDetails(id);

    if (!result) {
      return res.status(404).json({
        error: "No se encontraron actuaciones para este proceso"
      });
    }

    return res.json(result);

  } catch (error: any) {

    console.error("[BACKEND] Details API Error:", error.message);

    return res.status(500).json({
      error: "Error al cargar las actuaciones desde la Rama Judicial"
    });
  }
});

export default router;