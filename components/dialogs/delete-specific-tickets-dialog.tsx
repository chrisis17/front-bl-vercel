"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { FilterableSelect } from "@/components/ui/filterable-select"
import { addHistoryRecord } from "@/lib/history-service"

interface DeleteSpecificTicketsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function DeleteSpecificTicketsDialog({ open, onOpenChange, onSuccess }: DeleteSpecificTicketsDialogProps) {
  const [specificId, setSpecificId] = useState("")
  const [loading, setLoading] = useState(false)
  const [specifics, setSpecifics] = useState<{ id: string; descripcion: string }[]>([])
  const [lineId, setLineId] = useState<string>("")
  const { toast } = useToast()
  const { data, reloadData } = useData()

  // Cargar específicas únicas de la tabla tickets cuando se abre el diálogo
  useEffect(() => {
    if (open && data) {
      try {
        // Obtener todas las específicas únicas de los tickets activos
        const uniqueSpecificsMap = new Map()
        // recuperar lineId de los parámetros de búsqueda
        const queryParams = new URLSearchParams(window.location.search)
        const lineIdParam = queryParams.get("lineId")
        setLineId(lineIdParam || "")

        if (data.ticket_especificas && Array.isArray(data.ticket_especificas)) {
          data.ticket_especificas.forEach((ticket_especifica) => {
            if (ticket_especifica.activo && ticket_especifica.id_especifica) {
                uniqueSpecificsMap.set(ticket_especifica.id_especifica, {
                id: ticket_especifica.id_especifica,
                descripcion: ticket_especifica.descripcion || "Sin descripción",
                tarifado: ticket_especifica.id_tarifado || "Sin tarifado",
                activo: !ticket_especifica.activo || false,
                })
            }
          })
        }

        const specificsList = Array.from(uniqueSpecificsMap.values())
        setSpecifics(specificsList)
      } catch (error) {
        console.error("Error al cargar específicas:", error)
        setSpecifics([])
      }
    }
  }, [open, data])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!specificId.trim()) {
      toast({
        title: "Error",
        description: "Por favor seleccione una específica",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      // Obtener descripción para el registro de historial
      const specificInfo = specifics.find((spec) => spec.id === specificId)
      console.log("specificInfo", specificInfo)
      const specificDesc = specificInfo ? specificInfo.descripcion : "Sin descripción"
      const specificTarifado = specificInfo ? specificInfo.tarifado : "Sin tarifado"
      const specificActivo = specificInfo ? specificInfo.activo : false

      console.log("specificActivo", specificActivo)
      console.log("endpoint", `http://128.0.17.6:4001/api/tickets/${lineId}/actualizar/${specificId.trim()}`)

      // Llamar directamente a la API en lugar de usar apiService para evitar duplicación
      const response = await fetch(
        `http://128.0.17.6:4001/api/tickets/${lineId}/actualizar/${specificId.trim()}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", },
          body: JSON.stringify({ activo: false }),
        },
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
        throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
      }

      await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial (solo una vez) DESPUÉS de verificar que la respuesta fue exitosa
      addHistoryRecord(
        "delete",
        "especificas",
        specificId,
        "Específica eliminada",
        `Se eliminó la específica ${specificId} (${specificDesc}) de todos los tickets`,
      )

      toast({
        title: "Específica eliminada",
        description: `La específica ${specificId} ha sido eliminada correctamente.`,
        variant: "destructive",
      })

      setSpecificId("")
      await reloadData()
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar la específica",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Eliminar Específica</DialogTitle>
          <DialogDescription>Seleccione la específica que desea eliminar de todos los tickets.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="specific-select">Específica</Label>
              <FilterableSelect
                options={specifics}
                value={specificId}
                onValueChange={setSpecificId}
                placeholder="Seleccionar específica"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              variant="destructive"
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {loading ? "Eliminando..." : "Eliminar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
