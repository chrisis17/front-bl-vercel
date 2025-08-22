"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { apiService } from "@/lib/api-service"
import { useToast } from "@/components/ui/use-toast"

interface DataContextType {
  data: any
  errors: any[]
  loading: boolean
  lineNumber: string
  generations: number
  weights: { value1: number; value2: number; value3: number; value4: number }
  setLineNumber: (line: string) => void
  setGenerations: (g: number) => void
  setWeights: (w: { value1: number; value2: number; value3: number; value4: number }) => void
  reloadData: () => Promise<void>
}


const DataContext = createContext<DataContextType | undefined>(undefined)

export function DataProvider({ children, initialData = null }: { children: ReactNode; initialData?: any }) {
  const [data, setData] = useState<any>(initialData)
  const [errors, setErrors] = useState<any[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [lineNumber, setLineNumber] = useState<string>("")
  const [lineId, setLineId] = useState<string>("")
  const { toast } = useToast()
  const [generations, setGenerations] = useState<number>(20000)
  const [weights, setWeights] = useState({ value1: 1, value2: 5, value3: 3, value4: 2 })


  // Obtener el número de línea del localStorage al iniciar
  useEffect(() => {
    const initializeData = async () => {
      if (typeof window !== "undefined") {
        try {
          // Recuperar lineId desde query params
          const queryParams = new URLSearchParams(window.location.search)
          const paramLineId = queryParams.get("lineId") || ""
          setLineId(paramLineId || "")

          await loadDataFromApi(paramLineId)

        } catch (e) {
          console.error("Error al inicializar datos:", e)
          toast({
            title: "Error",
            description: "No se pudieron cargar los datos iniciales.",
            variant: "destructive",
          })
        } finally {
          setLoading(false)
        }
      }
    }

    initializeData()
  }, [toast])

  // Función para cargar datos desde la API
  const loadDataFromApi = async (lineId: string) => {
    try {
      setLoading(true)

      // Fetch complete data from API
      const response = await apiService.datos.getLine(lineId)

      // Extract errors if they exist
      const extractedErrors = extractErrors(response.errores || {})

      setLineNumber(response.linea || "")
      setData(response)
      setErrors(extractedErrors)

    } catch (error) {
      console.error("Error cargando datos desde API:", error)
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos. Por favor, intente nuevamente.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Function to load data from API
  const reloadData = async () => {
    if (!lineId) {
      return
    }

    try {
      setLoading(true)

      const response = await apiService.datos.getLine(lineId)

      // Extract errors if they exist
      const extractedErrors = extractErrors(response.errores || {})

      setData(response)
      setErrors(extractedErrors)

    } catch (error) {
      console.error("Error reloading data:", error)
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos. Por favor, intente nuevamente.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Extract errors from the JSON data
  function extractErrors(errores: any) {
    const errors: any[] = []

    if (!errores) return errors

    // Process all error types in the errores object
    Object.entries(errores).forEach(([errorType, errorList]: [string, any]) => {
      if (Array.isArray(errorList)) {
        errorList.forEach((error: any, index: number) => {
          // Create a generic error object with common properties
          const errorObj = {
            id: `${errorType}_${index + 1}`,
            table: errorType.split("_")[0], // Extract table name from error type
            recordId: error.id_especifica || error.ESPECÍFICA || error.id || index,
            field: errorType.includes("tarifado")
              ? "tarifado"
              : errorType.includes("operario")
                ? "operario"
                : "general",
            message: `Error en ${errorType}: ${JSON.stringify(error)}`,
            severity: "high",
            status: "unfixed",
            rawData: error, // Store the raw error data for reference
          }

          // Customize message based on error type
          // borre lo siguiente:
          // Específica ${error.id_especifica || "N/A"} (
          // no está en el tarifado ${error.id_tarifado || "N/A"}, EN: ${error.id_estilo_nettalco || "N/A"}, OC: ${error.id_orden_costura || "N/A"}
          // no tiene operario asignado en el tarifado ${error.id_tarifado || "N/A"}, EN: ${error.id_estilo_nettalco || "N/A"} , OC: ${error.id_orden_costura || "N/A"}
          if (errorType === "especificas_fuera_tarifado") {
            errorObj.message = `${
              error.descripcion || "Sin descripción"
            }`
          } else if (errorType === "especificas_sin_operario") {
            errorObj.message = `${
              error.descripcion || "Sin descripción"
            }` 

          }

          errors.push(errorObj)
        })
      }
    })

    return errors
  }

  return (
    <DataContext.Provider
      value={{
        data,
        errors,
        loading,
        lineNumber,
        generations,
        weights,
        setLineNumber,
        setGenerations,
        setWeights,
        reloadData,
      }}
    >
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  const context = useContext(DataContext)
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider")
  }
  return context
}
