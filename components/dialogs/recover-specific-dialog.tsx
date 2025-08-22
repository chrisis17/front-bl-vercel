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

interface RecoverSpecificDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function RecoverSpecificDialog({ open, onOpenChange, onSuccess }: RecoverSpecificDialogProps) {
  const [specificId, setSpecificId] = useState("")
  const [loading, setLoading] = useState(false)
  const [specifics, setSpecifics] = useState<{ id: string; descripcion: string; tarifado?: string; activo?: boolean }[]>([])
  const [lineId, setLineId] = useState<string>("")
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const { toast } = useToast()
  const { data, reloadData } = useData()

  // Detectar si es un dispositivo táctil (como tablet)
  useEffect(() => {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
    setIsTouchDevice(isTouch)
  }, [])

  // Cargar específicas inactivas cuando se abre el diálogo
  useEffect(() => {
    if (open && data) {
      try {
        // Obtener todas las específicas únicas de los tickets inactivos
        const uniqueSpecificsMap = new Map()
        // recuperar lineId de los parámetros de búsqueda
        const queryParams = new URLSearchParams(window.location.search)
        const lineIdParam = queryParams.get("lineId")
        setLineId(lineIdParam || "")

        if (data.ticket_especificas && Array.isArray(data.ticket_especificas)) {
          data.ticket_especificas.forEach((ticket_especifica) => {
            if (!ticket_especifica.activo && ticket_especifica.id_especifica) {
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

  const handleSubmit = async (e: React.FormEvent) => {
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
      const specificDesc = specificInfo ? specificInfo.descripcion : "Sin descripción"
      const specificTarifado = specificInfo ? specificInfo.tarifado : "Sin tarifado"
      const specificActivo = specificInfo ? specificInfo.activo : false

      // Llamar directamente a la API
      const response = await fetch(
        `http://128.0.17.6:4001/api/tickets/${lineId}/actualizar/${specificId.trim()}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ activo: !specificActivo }),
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

      // Registrar en el historial
      addHistoryRecord(
        "recover",
        "especificas",
        specificId,
        "Específica recuperada",
        `Se recuperó la específica ${specificId} (${specificDesc})`,
      )

      toast({
        title: "Específica recuperada",
        description: `La específica ${specificId} ha sido recuperada correctamente.`,
        variant: "success",
      })

      setSpecificId("")
      await reloadData()
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al recuperar la específica",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Recuperar Específica</DialogTitle>
          <DialogDescription>Seleccione la específica inactiva que desea recuperar.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="specific-select">Específica</Label>
              {isTouchDevice ? (
                <select
                  id="specific-select"
                  value={specificId}
                  onChange={(e) => setSpecificId(e.target.value)}
                  className="w-full p-2 border rounded-md bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Seleccionar específica</option>
                  {specifics.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.descripcion}
                    </option>
                  ))}
                </select>
              ) : (
                <FilterableSelect
                  options={specifics}
                  value={specificId}
                  onValueChange={setSpecificId}
                  placeholder="Seleccionar específica"
                />
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">
              {loading ? "Recuperando..." : "Recuperar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}