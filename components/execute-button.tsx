"use client"

import { Button } from "@/components/ui/button"
import { Play, X } from "lucide-react"
import { useState, useEffect } from "react"
import { useToast } from "@/components/ui/use-toast"
import { apiService } from "@/lib/api-service"
import { useData } from "@/lib/data-context"
import { useRouter } from "next/navigation"
import { Skeleton } from "@/components/ui/skeleton"

export function ExecuteButton() {
  const [loading, setLoading] = useState(false)
  const [lineId, setLineId] = useState<string>("")
  const [executionId, setExecutionId] = useState<string | null>(null)
  const { toast } = useToast()
  const { errors, lineNumber, generations, weights } = useData()
  const router = useRouter()

  const executionParams = {
    generaciones: generations,
    sum_cmax: weights.value1,
    sum_min_trab: weights.value2,
    tiempo_ocio: weights.value3,
    sum_min_prod_paqs_terminados: weights.value4,
    linea: lineNumber,
    id_usuario: localStorage.getItem("user_id") || "",
  }

  // Cargar lineId desde la URL al montar el componente
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const lineIdFromQuery = queryParams.get("lineId")
    if (lineIdFromQuery) {
      setLineId(lineIdFromQuery)
    }
  }, [])

  // Este useEffect se activa cuando se establece el executionId
  // y se encarga de iniciar la ejecución principal.
  useEffect(() => {
    const runExecution = async () => {
      if (!executionId) return

      try {
        const params = { ...executionParams, id_ejecucion: executionId }
        console.log("Se enviará con los siguientes parámetros:", params)

        // Se usa un Promise.race para el timeout
        const response = await apiService.ejecuciones.ejecutar(lineId, params)

        if (response && response.id_ejecucion) {
          toast({
            title: "Ejecución iniciada",
            description: "El algoritmo se está ejecutando. Espere los resultados...",
          })
          
          // Simular un polling (esto es un ejemplo, se debe implementar un mecanismo robusto)
            try {
            const ganttResponse = await fetch(`http://128.0.17.6:4001/api/gantts/${executionId}`)
            if (ganttResponse.ok) {
              setLoading(false)
              setExecutionId(null)
              router.push(`/resultados?execution_id=${executionId}&line=${lineNumber}`)
            }
            } catch (error) {
            console.error("Error al obtener resultados:", error)
            }
        } else {
          throw new Error("No se recibió un ID de ejecución válido.")
        }
      } catch (error) {
        setLoading(false)
        setExecutionId(null)
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "No se pudo iniciar la ejecución. Intente nuevamente.",
          variant: "destructive",
        })
      }
    }
    
    runExecution()

  }, [executionId])

  const canExecute = errors.length === 0

  const handleCreateExecution = async () => {
    if (!canExecute || loading) return

    setLoading(true)
    setExecutionId(null) // Reset execution ID on new execution

    try {
      // Obtener id_ejecucion como texto
      const idEjecucionResponse = await fetch("http://128.0.17.6:4001/api/ejecuciones/crear_id")
      if (!idEjecucionResponse.ok) {
        throw new Error("No se pudo obtener el id_ejecucion.")
      }
      const id_ejecucion = await idEjecucionResponse.text()
      
      // Limpiar el string: eliminar comillas y espacios/saltos de línea
      const cleanId = id_ejecucion.replace(/"/g, '').trim();
      
      console.log("ID de ejecución obtenido (texto):", cleanId)
      setExecutionId(cleanId) // Almacenar el ID limpio en el estado
    } catch (error) {
      setLoading(false)
      setExecutionId(null)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "No se pudo obtener el ID de ejecución. Intente nuevamente.",
        variant: "destructive",
      })
    }
  }

  const handleCancel = async () => {
    if (!executionId) {
      toast({
        title: "Error",
        description: "No hay una ejecución en curso para cancelar.",
        variant: "destructive",
      })
      return
    }

    try {
      const response = await fetch(`http://128.0.17.6:4001/api/ejecuciones/${executionId}/cancelar`, {
        method: 'GET',
      })

      if (!response.ok) {
        throw new Error("No se pudo cancelar la ejecución. Intente nuevamente.")
      }

      toast({
        title: "Ejecución Cancelada",
        description: `La ejecución con ID ${executionId} ha sido cancelada.`,
      })
      
      setLoading(false)
      setExecutionId(null)
      
    } catch (error) {
      toast({
        title: "Error al cancelar",
        description: error instanceof Error ? error.message : "Hubo un problema al intentar cancelar la ejecución.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {loading && (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Skeleton className="h-4 w-4 rounded-full animate-pulse" />
          <p>El algoritmo se está ejecutando...</p>
        </div>
      )}
      
      {!loading ? (
        <Button
          size="lg"
          className={`shadow-lg w-full ${canExecute ? "bg-green-600 hover:bg-green-700" : "bg-gray-400 cursor-not-allowed"}`}
          onClick={handleCreateExecution}
          disabled={!canExecute}
        >
          <Play className="mr-2 h-4 w-4" />
          Ejecutar
        </Button>
      ) : (
        <Button
          size="lg"
          className="shadow-lg w-full bg-red-600 hover:bg-red-700"
          onClick={handleCancel}
          disabled={!executionId}
        >
          <X className="mr-2 h-4 w-4" />
          Cancelar
        </Button>
      )}
    </div>
  )
}