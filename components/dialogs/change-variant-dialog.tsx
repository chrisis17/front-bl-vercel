"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiService } from "@/lib/api-service"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { addHistoryRecord } from "@/lib/history-service"

interface ChangeVariantDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  recordId: string
  onSuccess: () => void
}

export function ChangeVariantDialog({ open, onOpenChange, recordId, onSuccess }: ChangeVariantDialogProps) {
  const [variant, setVariant] = useState<string>("0")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const { lineNumber } = useData()

  const handleSubmit = async () => {
    try {
      setLoading(true)

      await apiService.especificas.update(lineNumber, recordId, Number.parseInt(variant))

      // Registrar en el historial
      addHistoryRecord(
        "update",
        "especificas",
        recordId,
        "Variante actualizada",
        `Se cambió la variante de la específica ${recordId} a la variante ${variant}`,
      )

      toast({
        title: "Variante actualizada",
        description: `La variante de la específica ${recordId} ha sido actualizada.`,
        variant: "warning",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al actualizar la variante",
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
          <DialogTitle>Cambiar Variante</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="specific-id" className="text-right">
              Específica
            </Label>
            <div className="col-span-3">
              <span className="font-medium">{recordId}</span>
            </div>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="variant" className="text-right">
              Variante
            </Label>
            <Select value={variant} onValueChange={setVariant} className="col-span-3">
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar variante" />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                <SelectItem value="0">Variante 0</SelectItem>
                <SelectItem value="1">Variante 1</SelectItem>
                <SelectItem value="2">Variante 2</SelectItem>
                <SelectItem value="3">Variante 3</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={loading} className="bg-amber-600 hover:bg-amber-700 text-white">
            {loading ? "Guardando..." : "Guardar cambios"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
