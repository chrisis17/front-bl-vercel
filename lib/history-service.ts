// Tipos de cambios que se pueden registrar
export type ChangeType = "add" | "delete" | "update" | "recover"

// Interfaz para un registro de historial
export interface HistoryRecord {
  id: string
  timestamp: number // Timestamp en milisegundos
  type: ChangeType
  table: string
  recordId: string
  description: string
  user: string
  details?: string
}

const HISTORY_STORAGE_KEY = "dashboard_history"

// Función para generar un ID único
const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

// Función para obtener el nombre de usuario actual
const getCurrentUser = (): string => {
  try {
    const userData = localStorage.getItem("userData")
    if (userData) {
      const user = JSON.parse(userData)
      return user.username || "Usuario"
    }
  } catch (error) {
    console.error("Error al obtener el usuario actual:", error)
  }
  return "Usuario"
}

// Función para agregar un registro al historial
export const addHistoryRecord = (
  type: ChangeType,
  table: string,
  recordId: string,
  description: string,
  details?: string,
): void => {
  try {
    // Verificar si localStorage está disponible
    if (typeof localStorage === "undefined") {
      console.warn("localStorage no está disponible. El historial no se guardará.")
      return
    }

    // Obtener historial existente
    const existingHistory = getHistoryRecords()

    // Crear nuevo registro
    const newRecord: HistoryRecord = {
      id: generateId(),
      timestamp: Date.now(),
      type,
      table,
      recordId,
      description,
      user: getCurrentUser(),
      details,
    }

    // Agregar al inicio del array (los más recientes primero)
    const updatedHistory = [newRecord, ...existingHistory]

    // Limitar el historial a 1000 registros para evitar problemas de almacenamiento
    const limitedHistory = updatedHistory.slice(0, 1000)

    // Guardar en localStorage
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(limitedHistory))

    // Disparar un evento personalizado para notificar a los componentes que escuchan
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("history-updated"))
    }
  } catch (error) {
    console.error("Error al agregar registro al historial:", error)
  }
}

// Función para obtener todos los registros del historial
export const getHistoryRecords = (): HistoryRecord[] => {
  try {
    const historyData = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (historyData) {
      return JSON.parse(historyData)
    }
  } catch (error) {
    console.error("Error al obtener registros del historial:", error)
  }
  return [] // Siempre devolver un array vacío en caso de error
}

// Función para limpiar todo el historial
export const clearHistory = (): void => {
  localStorage.removeItem(HISTORY_STORAGE_KEY)
  window.dispatchEvent(new CustomEvent("history-updated"))
}

// Función para eliminar un registro específico del historial
export const deleteHistoryRecord = (id: string): void => {
  try {
    const existingHistory = getHistoryRecords()
    const updatedHistory = existingHistory.filter((record) => record.id !== id)
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updatedHistory))
    window.dispatchEvent(new CustomEvent("history-updated"))
  } catch (error) {
    console.error("Error al eliminar registro del historial:", error)
  }
}
