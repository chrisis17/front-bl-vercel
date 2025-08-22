"use client"

import { createContext, useContext, type ReactNode } from "react"
import { addHistoryRecord as addRecord, type ChangeType } from "@/lib/history-service"

// Definir el tipo para el contexto
interface HistoryContextType {
  addHistoryRecord: (type: ChangeType, table: string, recordId: string, description: string, details?: string) => void
}

// Crear el contexto
const HistoryContext = createContext<HistoryContextType | undefined>(undefined)

// Proveedor del contexto
export function HistoryProvider({ children }: { children: ReactNode }) {
  // Función para agregar un registro al historial
  const addHistoryRecord = (
    type: ChangeType,
    table: string,
    recordId: string,
    description: string,
    details?: string,
  ) => {
    addRecord(type, table, recordId, description, details)
  }

  return <HistoryContext.Provider value={{ addHistoryRecord }}>{children}</HistoryContext.Provider>
}

// Hook para usar el contexto
export function useHistory() {
  const context = useContext(HistoryContext)

  // Si el contexto no está disponible, devolver una versión segura que no haga nada
  if (context === undefined) {
    // Versión segura que registra en consola pero no falla
    return {
      addHistoryRecord: (type: ChangeType, table: string, recordId: string, description: string, details?: string) => {
        console.warn("HistoryProvider no encontrado. El registro de historial no se guardará.")
        // Intentar usar directamente la función si está disponible
        try {
          addRecord(type, table, recordId, description, details)
        } catch (error) {
          console.error("Error al intentar registrar en el historial:", error)
        }
      },
    }
  }

  return context
}
