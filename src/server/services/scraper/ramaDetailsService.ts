import axios from "axios";
import { RAMA_API_URL } from "../../constants/rama";
import { commonHeaders } from "../../constants/headers";

export async function getProcessDetails(id: string) {

  const response = await axios.get(
    `${RAMA_API_URL}/Procesos/Actuaciones/${id}`,
    {
      params: {
        pagina: 1
      },
      headers: {
        ...commonHeaders,
        Referer: `https://consultaprocesos.ramajudicial.gov.co/Procesos/Detalle/${id}`
      },
      timeout: 15000
    }
  );

  return response.data;
}