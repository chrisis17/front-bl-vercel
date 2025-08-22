export async function getJson(lineNumber: string) {
  try {

    // Recuperar usuario
    const userId = localStorage.getItem("user_id")

    // Hacer la petición al endpoint con método POST
    const response = await fetch(`http://128.0.17.6:4001/api/datos/preprocesar/${lineNumber}`, {
      method: "POST",
      headers: {
      "Content-Type": "application/json",
      },
      body: JSON.stringify({ id_usuario: userId }),
    });

    if (!response.ok) {
      throw new Error(`Error al obtener datos: ${response.status}`);
    }

    const data = await response.json();

    return data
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


