"use client"

import { addHistoryRecord as addRecord } from "@/lib/history-service"

// API base URL
const API_BASE = "http://128.0.17.6:4001"
const API_BASE_ESPECIFICAS = "http://128.0.17.6:4001"

// recuperar Id de localStorage
// const lineId = localStorage.getItem("lineId")
// console.log("lineId de esa canela", lineId)

// Función para registrar en el historial de manera segura
const safeAddHistoryRecord = (type, table, recordId, description, details) => {
  try {
    addRecord(type, table, recordId, description, details)
  } catch (error) {
    console.error("Error al registrar en historial:", error)
  }
}

// Función genérica para manejar errores de fetch
const handleFetchError = async (response: Response) => {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
    throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
  }
  return response.json()
}

// Servicios para cada entidad
export const apiService = {
  // Estilos Cliente
  estilosCliente: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/estilos_cliente/${line}`)
      return handleFetchError(response)
    },
    update: async (line: string, clientStyleId: string, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/estilos_cliente/${line}/${clientStyleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: active }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial de manera segura
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "estilos_cliente",
          clientStyleId,
          "Estilo cliente recuperado",
          `Se recuperó el estilo cliente ${clientStyleId}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "estilos_cliente",
          clientStyleId,
          "Estilo cliente eliminado",
          `Se eliminó el estilo cliente ${clientStyleId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Estilos Nettalco
  estilosNettalco: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/estilos_nettalco/${line}`)
      return handleFetchError(response)
    },
    update: async (line: string, nettalcoStyleId: string, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/estilos_nettalco/${line}/${nettalcoStyleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: active }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "estilos_nettalco",
          nettalcoStyleId,
          "Estilo Nettalco recuperado",
          `Se recuperó el estilo Nettalco ${nettalcoStyleId}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "estilos_nettalco",
          nettalcoStyleId,
          "Estilo Nettalco eliminado",
          `Se eliminó el estilo Nettalco ${nettalcoStyleId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Operarios
  operarios: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/operarios/${line}`)
      return handleFetchError(response)
    },
    add: async (line: string, operatorId: string) => {
      const response = await fetch(`${API_BASE}/api/operarios/${line}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_operador: operatorId }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      safeAddHistoryRecord(
        "add",
        "operadores",
        operatorId,
        "Operario agregado",
        `Se agregó el operario con código ${operatorId}`,
      )

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
    update: async (line: string, operatorId: string, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/operarios/${line}/${operatorId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: active }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "operadores",
          operatorId,
          "Operario recuperado",
          `Se recuperó el operario ${operatorId}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "operadores",
          operatorId,
          "Operario eliminado",
          `Se eliminó el operario ${operatorId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Operarios Específicos
  operariosEspecificos: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/operador_especificas/${line}`)
      return handleFetchError(response)
    },
    add: async (line: string, operatorId: string, specificId: string, efficiency: number) => {
      const response = await fetch(`${API_BASE}/api/operador_especificas/${line}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_operador: operatorId,
          id_especifica: specificId,
          eficiencia: efficiency,
        }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      safeAddHistoryRecord(
        "add",
        "operador_especifica",
        `${operatorId}-${specificId}`,
        "Relación operario-específica agregada",
        `Se asignó el operario ${operatorId} a la específica ${specificId} con eficiencia ${Math.round(efficiency * 100)}%`,
      )

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
    update: async (line: string, operatorId: string, specificId: string, efficiency: number, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/operador_especificas/${line}/${operatorId}/${specificId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eficiencia: efficiency,
          activo: active,
        }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        if (efficiency) {
          safeAddHistoryRecord(
            "update",
            "operador_especifica",
            `${operatorId}-${specificId}`,
            "Eficiencia actualizada",
            `Se actualizó la eficiencia a ${Math.round(efficiency * 100)}% para el operario ${operatorId} en la específica ${specificId}`,
          )
        } else {
          safeAddHistoryRecord(
            "recover",
            "operador_especifica",
            `${operatorId}-${specificId}`,
            "Relación operario-específica recuperada",
            `Se recuperó la relación entre el operario ${operatorId} y la específica ${specificId}`,
          )
        }
      } else {
        safeAddHistoryRecord(
          "delete",
          "operador_especifica",
          `${operatorId}-${specificId}`,
          "Relación operario-específica eliminada",
          `Se eliminó la relación entre el operario ${operatorId} y la específica ${specificId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Paquetes
  paquetes: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/paquetes/${line}`)
      return handleFetchError(response)
    },
    update: async (line: string, packageId: string, active: boolean, priority: number) => {
      console.log(`${API_BASE}/api/paquetes/${line}/${packageId}`)
      console.log("Updating package:", packageId, "Active:", active, "Priority:", priority)
      const response = await fetch(`${API_BASE}/api/paquetes/${line}/${packageId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: active, prioridad: priority }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "paquetes",
          packageId,
          "Paquete recuperado",
          `Se recuperó el paquete ${packageId}`,
        )
      } else {
        safeAddHistoryRecord("delete", "paquetes", packageId, "Paquete eliminado", `Se eliminó el paquete ${packageId}`)
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Órdenes de Costura
  ordenesCostura: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/ordenes_costura/${line}`)
      return handleFetchError(response)
    },
    update: async (line: string, sewingOrderId: string, priority: number, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/ordenes_costura/${line}/${sewingOrderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prioridad: priority,
          activo: active,
        }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "ordenes_costura",
          sewingOrderId,
          "Orden de costura recuperada",
          `Se recuperó la orden de costura ${sewingOrderId} con prioridad ${priority}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "ordenes_costura",
          sewingOrderId,
          "Orden de costura eliminada",
          `Se eliminó la orden de costura ${sewingOrderId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Tickets
  tickets: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/tickets/${line}`)
      return handleFetchError(response)
    },
    // Actualizar específica (eliminar o recuperar)
    updateSpecific: async (line: string, tariffId: string, specificId: string, active: boolean) => {
      const response = await fetch(`${API_BASE}/api/tickets/${line}/especificas/actualizar/${tariffId}/${specificId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: active }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "especificas",
          specificId,
          "Específica recuperada",
          `Se recuperó la específica ${specificId}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "especificas",
          specificId,
          "Específica eliminada",
          `Se eliminó la específica ${specificId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
    // Cambiar específica
    changeSpecific: async (line: string, oldSpecificId: string, newSpecificId: string) => {
      const response = await fetch(`${API_BASE}/api/tickets/${line}/especificas/cambiar/${oldSpecificId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_especifica: newSpecificId }),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      safeAddHistoryRecord(
        "update",
        "tickets",
        `${oldSpecificId}->${newSpecificId}`,
        "Específica cambiada",
        `Se cambió la específica ${oldSpecificId} por ${newSpecificId} en todos los tickets`,
      )

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Específicas
  especificas: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/especificas/${line}`)
      return handleFetchError(response)
    },
    getVariants: async (specificId: string) => {
      const response = await fetch(`${API_BASE}/api/especificas/variantes/${specificId}`)
      return handleFetchError(response)
    },
    // Actualizar específica
    update: async (line: string, tariffId: string, specificId: string, active: boolean, variant?: number) => {
      const body: any = { activo: active }

      // Agregar variante si se proporciona
      if (variant !== undefined) {
        body.variante = variant
      }

      const response = await fetch(
        `${API_BASE_ESPECIFICAS}/api/especificas/${line}/actualizar/${tariffId}/${specificId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      )
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      if (active) {
        safeAddHistoryRecord(
          "recover",
          "especificas",
          specificId,
          "Específica recuperada",
          `Se recuperó la específica ${specificId}`,
        )
      } else {
        safeAddHistoryRecord(
          "delete",
          "especificas",
          specificId,
          "Específica eliminada",
          `Se eliminó la específica ${specificId}`,
        )
      }

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
    // Cambiar específica
    change: async (line: string, specificId: string, newSpecificId: string, variant?: number, paquetes?: string[]) => {
      const body: any = {
        id_especifica_nueva: newSpecificId,
      }

      // Agregar variante si se proporciona
      if (variant !== undefined) {
        body.variante = variant
      }

      // Agregar paquetes si se proporcionan
      if (paquetes && paquetes.length > 0) {
        body.paquetes = paquetes
      }

      const response = await fetch(`${API_BASE_ESPECIFICAS}/api/especificas/cambiar/${specificId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      const paquetesText = paquetes && paquetes.length > 0 ? ` en ${paquetes.length} paquetes` : ""
      const variantText = variant !== undefined ? ` con variante ${variant}` : ""

      safeAddHistoryRecord(
        "update",
        "especificas",
        specificId,
        "Específica cambiada",
        `Se cambió la específica ${specificId} por ${newSpecificId}${variantText}${paquetesText}`,
      )

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
    // Actualizar variante
    updateVariant: async (line: string, tariffId: string, specificId: string, variant: number) => {
      const response = await fetch(
        `${API_BASE_ESPECIFICAS}/api/especificas/${line}/actualizar/${tariffId}/${specificId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            activo: true,
            variante: variant,
          }),
        },
      )
      await fetch(`${API_BASE}/api/errores/${line}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      safeAddHistoryRecord(
        "update",
        "especificas",
        specificId,
        "Variante actualizada",
        `Se cambió la variante de la específica ${specificId} a la variante ${variant}`,
      )

      // Add refresh data from the specified endpoint
      await fetch(`http://128.0.17.6:4001/api/datos/${line}`)
        .then(res => res.json())
        .then(data => {
          // Store the fetched data in localStorage
          
        })
        .catch(err => console.error("Error refreshing data:", err));

      return handleFetchError(response)
    },
  },

  // Errores
  errores: {
    getAll: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/errores/${line}`)
      return handleFetchError(response)
    },
  },

  // Ejecuciones
  ejecuciones: {
    ejecutar: async (
      line: string,
      params: { sum_cmax: number; sum_min_trab: number; tiempo_ocio: number; generaciones: number; linea: string},
    ) => {
      console.log("Ejecutando con parámetros:", params)
      const response = await fetch(`${API_BASE}/api/ejecuciones/ejecutar/${line}`, {
        method: "POST", 
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      })

      // Registrar en el historial
      safeAddHistoryRecord(
        "update",
        "ejecuciones",
        params.linea,
        "Ejecución iniciada",
        `Se inició una ejecución con parámetros: sum_cmax=${params.sum_cmax}, sum_min_trab=${params.sum_min_trab}, tiempo_ocio=${params.tiempo_ocio}, generaciones=${params.generaciones}, linea=${params.linea}`,
      )

      return handleFetchError(response)
    },
  },

  // Datos
  datos: {
    getAll: async () => {
      const response = await fetch(`${API_BASE}/api/datos/`)
      return handleFetchError(response)
    },
    preprocesar: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/datos/preprocesar/${line}`)

      // Registrar en el historial
      safeAddHistoryRecord(
        "update",
        "datos",
        line,
        "Datos preprocesados",
        `Se preprocesaron los datos de la línea ${line}`,
      )

      return handleFetchError(response)
    },
    getLine: async (line: string) => {
      const response = await fetch(`${API_BASE}/api/datos/${line}`)
      return handleFetchError(response)
    },
  },
}
