// Helper function to check if we're running on the client
const isClient = typeof window !== "undefined"

// Default table names to use when we can't access localStorage
const DEFAULT_TABLE_NAMES = [
  "tickets",
  "operador_especifica",
  "paquetes",
  "operadores",
  "ordenes_costura",
  "estilos_cliente",
  "estilos_nettalco",
]

// Tablas que no queremos mostrar
const EXCLUDED_TABLES = ["bloques", "paquete_especifica", "tarifado_especifica_siguiente"]

function getLineIdFromQueryParams() {
  if (isClient) {
    const queryParams = new URLSearchParams(window.location.search);
    return queryParams.get("lineId");
  }
  return null;
}

// This function retrieves data from localStorage or returns fallback data
export async function getData() {
  try {
    // Check if we're on the client side
    if (!isClient) {
      return getMinimalFallbackData()
    }

    // Intentar obtener los datos directamente del localStorage
    //let jsonData = null

    const lineId = getLineIdFromQueryParams();
    if (!lineId) {
      console.warn("getData: No se encontró lineId en los parámetros de la URL. Usando fallback.");
      return getMinimalFallbackData();
    }

    // Obtener los datos desde el endpoint si no están en localStorage
    const response = await fetch(`http://128.0.17.6:4001/api/datos/${lineId}`);
    if (!response.ok) {
      // Manejar errores HTTP (ej. 404, 500)
      if (response.status === 404) {
        console.warn(`getData: Datos no encontrados para lineId: ${lineId}. Usando fallback.`);
        return getMinimalFallbackData();
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const jsonData = await response.json();

    // Extract errors if they exist
    const errors = extractErrors(jsonData.errores)

    console.log("getData: Datos obtenidos correctamente desde el endpoint", jsonData)

    // Primero intentar obtener directamente de rawJsonData
    // const rawJsonString = localStorage.getItem("rawJsonData")
    // if (rawJsonString) {
    //   try {
    //     jsonData = JSON.parse(rawJsonString)
    //   } catch (e) {
    //     console.error("Error al parsear rawJsonData:", e)
    //   }
    // }

    // // Si no hay rawJsonData, intentar obtener de jsonData
    // if (!jsonData) {
    //   const jsonString = localStorage.getItem("jsonData")
    //   if (jsonString) {
    //     try {
    //       jsonData = JSON.parse(jsonString)
    //     } catch (e) {
    //       console.error("Error al parsear jsonData:", e)
    //     }
    //   }
    // }

    // // Si aún no hay datos, intentar obtener de userData.myJsonData
    // if (!jsonData) {
    //   const userDataString = localStorage.getItem("userData")
    //   if (userDataString) {
    //     try {
    //       const userData = JSON.parse(userDataString)
    //       if (userData && userData.myJsonData) {
    //         jsonData = userData.myJsonData
    //       }
    //     } catch (e) {
    //       console.error("Error al parsear userData:", e)
    //     }
    //   }
    // }

    // // Si no se encontraron datos en ninguna fuente, usar fallback
    // if (!jsonData) {
    //   console.warn("No se encontraron datos JSON en localStorage. Usando fallback.")
    //   return getMinimalFallbackData()
    // }

    // Extract errors if they exist
    //const errors = extractErrors(jsonData.errores)

    // Return the data in the format expected by the application
    return {
      tables: jsonData,
      errors: errors,
    }
  } catch (error) {
    console.error("Error processing stored data:", error)
    return getMinimalFallbackData()
  }
}

// Extract errors from the JSON data
function extractErrors(errores) {
  const errors = []

  if (!errores) return errors


  // Process all error types in the errores object
  Object.entries(errores).forEach(([errorType, errorList]) => {
    if (Array.isArray(errorList)) {
      errorList.forEach((error, index) => {
        // Create a generic error object with common properties
        const errorObj = {
          id: `${errorType}_${index + 1}`,
          table: errorType.split("_")[0], // Extract table name from error type
          recordId: error.id_especifica || error.ESPECÍFICA || error.id || index,
          field: errorType.includes("tarifado") ? "tarifado" : errorType.includes("operario") ? "operario" : "general",
          message: `Error en ${errorType}: ${JSON.stringify(error)}`,
          severity: "high",
          status: "unfixed",
          rawData: error, // Store the raw error data for reference
        }

        // Customize message based on error type
        if (errorType === "especificas_fuera_tarifado") {
          errorObj.message = `Específica ${error.id_especifica || "N/A"} (${error.descripcion || "Sin descripción"}) no está en el tarifado`
        } else if (errorType === "especificas_sin_operario") {
          errorObj.message = `Específica ${error.ESPECÍFICA || "N/A"} (${error.DESCRIPCIÓN || "Sin descripción"}) no tiene operario asignado`
        }

        errors.push(errorObj)
      })
    }
  })

  return errors
}

// Function to get table names from the stored data
export function getTableNames() {
  try {
    // Check if we're on the client side
    if (!isClient) {
      return DEFAULT_TABLE_NAMES
    }

    // Intentar obtener los nombres de tablas de diferentes fuentes
    let jsonData = null

    // Primero intentar obtener directamente de rawJsonData
    const rawJsonString = localStorage.getItem("rawJsonData")
    if (rawJsonString) {
      try {
        jsonData = JSON.parse(rawJsonString)
      } catch (e) {
        console.error("Error al parsear rawJsonData:", e)
      }
    }

    // Si no hay rawJsonData, intentar obtener de jsonData
    if (!jsonData) {
      const jsonString = localStorage.getItem("jsonData")
      if (jsonString) {
        try {
          jsonData = JSON.parse(jsonString)
        } catch (e) {
          console.error("Error al parsear jsonData:", e)
        }
      }
    }

    // Si aún no hay datos, intentar obtener de userData.myJsonData
    if (!jsonData) {
      const userDataString = localStorage.getItem("userData")
      if (userDataString) {
        try {
          const userData = JSON.parse(userDataString)
          if (userData && userData.myJsonData) {
            jsonData = userData.myJsonData
          }
        } catch (e) {
          console.error("Error al parsear userData:", e)
        }
      }
    }

    if (!jsonData) {
      console.warn("getTableNames: No se encontraron datos JSON. Usando nombres de tablas por defecto.")
      return DEFAULT_TABLE_NAMES
    }

    // Get all keys from the JSON data
    const allKeys = Object.keys(jsonData)

    // Filter out non-table keys and excluded tables
    const excludedKeys = ["errores", "fecha", "id", "linea", "estilos_cliente_tarifados", "especificas", ...EXCLUDED_TABLES]
    const tableNames = allKeys.filter((key) => !excludedKeys.includes(key))

    // Ordenar las tablas según el orden deseado
    const orderedTables = ["tickets", "operador_especifica", "especificas", "operadores", "paquetes", "ordenes_costura", "estilos_cliente", "estilos_nettalco"]

    // Ordenar las tablas según el orden deseado
    tableNames.sort((a, b) => {
      const indexA = orderedTables.indexOf(a)
      const indexB = orderedTables.indexOf(b)

      // Si ambas tablas están en la lista ordenada
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB
      }

      // Si solo la primera tabla está en la lista ordenada
      if (indexA !== -1) {
        return -1
      }

      // Si solo la segunda tabla está en la lista ordenada
      if (indexB !== -1) {
        return 1
      }

      // Si ninguna está en la lista ordenada, mantener el orden alfabético
      return a.localeCompare(b)
    })

    return tableNames
  } catch (error) {
    console.error("Error getting table names:", error)
    return DEFAULT_TABLE_NAMES
  }
}

// Function to update error status
export async function updateErrorStatus(errorId, status) {
  try {
    // Check if we're on the client side
    if (!isClient) {
      return { success: false }
    }

    // Get the user data from localStorage
    const userDataString = localStorage.getItem("userData")
    if (!userDataString) return { success: false }

    const userData = JSON.parse(userDataString)
    if (!userData.myJsonData || !userData.myJsonData.errores) return { success: false }

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300))

    return { success: true }
  } catch (error) {
    console.error("Error updating error status:", error)
    return { success: false }
  }
}

// Function to update record active status
export async function updateRecordActiveStatus(table, recordId, active) {
  try {
    // Check if we're on the client side
    if (!isClient) {
      return { success: false }
    }

    // Get the user data from localStorage
    const userDataString = localStorage.getItem("userData")
    if (!userDataString) return { success: false }

    const userData = JSON.parse(userDataString)
    if (!userData.myJsonData || !userData.myJsonData[table]) {
      return { success: false }
    }

    // Update the record in the stored data
    const tableData = userData.myJsonData[table]

    // Handle both array and object structures
    if (Array.isArray(tableData)) {
      // If it's an array, find the record by id and update it
      const recordIndex = tableData.findIndex((record) => record.id === recordId)
      if (recordIndex !== -1) {
        tableData[recordIndex].activo = active
      }
    } else {
      // If it's an object, update the record directly
      if (tableData[recordId]) {
        tableData[recordId].activo = active
      }
    }

    // Update the stored data
    localStorage.setItem("userData", JSON.stringify(userData))

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300))

    return { success: true }
  } catch (error) {
    console.error("Error updating record active status:", error)
    return { success: false }
  }
}

// Minimal fallback data in case there's no stored data
function getMinimalFallbackData() {
  return {
    tables: {
      tickets: [
        { id: "1", especifica: "123", descripcion: "Ejemplo Ticket 1", activo: true },
        { id: "2", especifica: "456", descripcion: "Ejemplo Ticket 2", activo: true },
      ],
      especificas: {
        "123": { id_especifica: "123", descripcion: "Ejemplo Específica 1", tiempo_estandar: 0.5, activo: true },
        "456": { id_especifica: "456", descripcion: "Ejemplo Específica 2", tiempo_estandar: 0.7, activo: true },
      },
      operadores: {
        O1: { id_operador: "O1", nombre: "Operador Ejemplo 1", activo: true },
        O2: { id_operador: "O2", nombre: "Operador Ejemplo 2", activo: true },
      },
      operador_especifica: [
        { id: "O1_123", id_operador: "O1", id_especifica: "123", eficiencia: 0.8, activo: true },
        { id: "O2_456", id_operador: "O2", id_especifica: "456", eficiencia: 0.9, activo: true },
      ],
    },
    errors: [
      {
        id: "example_error_1",
        table: "especificas",
        recordId: "123",
        field: "tarifado",
        message: "Ejemplo de error: Específica 123 no está en el tarifado",
        severity: "high",
        status: "unfixed",
      },
    ],
  }
}
