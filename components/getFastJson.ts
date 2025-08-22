export async function getFastJson(lineNumber: string) {
  try {
    // Hacer la petición al endpoint con método GET
    const response = await fetch(`http://128.0.17.6:4001/api/datos/automatizados`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      }
    });

    if (!response.ok) {
      throw new Error(`Error al obtener datos: ${response.status}`);
    }

    const data = await response.json();

    // Verificar si data es un array
    if (!Array.isArray(data)) {
      throw new Error("Los datos recibidos no tienen el formato esperado");
    }

    // Buscar el elemento que coincide con la línea
    const elemento = data.find(item => item.linea === lineNumber);
    const id_datos = elemento ? elemento.id_datos : null;

    const data_response = await fetch(`http://128.0.17.6:4001/api/datos/${id_datos}`, {
      method: "GET",
      headers: {
      "Content-Type": "application/json",
      }
    });

    if (!data_response.ok) {
      throw new Error(`Error al obtener datos: ${data_response.status}`);
    }

    const data_json = await data_response.json();

    return data_json
  } catch (error) {

      // Retornar datos simulados como fallback
      const fallbackData = {
        tables: {
          bloques: [
            { id_bloque: "1", description: "FRENTE", activo: true },
            { id_bloque: "2", description: "ENSAMBLE", activo: true },
          ],
        },
        errores: {
          especificas_fuera_tarifado: [{ id_especifica: "123", descripcion: "Ejemplo de específica fuera de tarifado" }],
          especificas_sin_operario: [{ ESPECÍFICA: "456", DESCRIPCIÓN: "Ejemplo de específica sin operario" }],
        },
      }

      return fallbackData
    }
}

