"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { addHistoryRecord } from "@/lib/history-service"
import { useEffect } from "react"
import { useSearchParams } from "next/navigation"

interface AddOperatorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddOperatorDialog({ open, onOpenChange, onSuccess }: AddOperatorDialogProps) {
  const [operatorCode, setOperatorCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [lineId, setLineId] = useState<string>("")
  const { toast } = useToast()
  const { reloadData } = useData()

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const paramLineId = queryParams.get("lineId") || ""
    setLineId(paramLineId)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!operatorCode.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingrese los últimos dígitos del código de operario",
        variant: "destructive",
      })
      return
    }

    // Crear el código completo con el prefijo O00
    const fullOperatorId = `O00${operatorCode.trim()}`

    try {
      setLoading(true)

      // Llamar a la API pero sin registrar en el historial desde el servicio
      // Modificar la llamada para usar una versión que no registre en el historial
      const response = await fetch(`http://128.0.17.6:4001/api/operarios/${lineId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id_operador: fullOperatorId }),
      })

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

      // Registrar en el historial de manera segura (solo una vez) DESPUÉS de verificar que la respuesta fue exitosa
      try {
        addHistoryRecord(
          "add",
          "operadores",
          fullOperatorId,
          "Operario agregado",
          `Se agregó el operario con código ${fullOperatorId}`,
        )
      } catch (error) {
        console.error("Error al registrar en historial:", error)
      }

      toast({
        title: "Operario agregado",
        description: `El operario con código ${fullOperatorId} ha sido agregado correctamente.`,
        variant: "success",
      })

      setOperatorCode("")
      // Reload data after successful addition
      await reloadData()
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al agregar el operario",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSubmit(e)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Agregar Operario</DialogTitle>
          <DialogDescription>
            Ingrese los últimos 4 dígitos del código del operario. El código completo será O00 + los dígitos ingresados.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="operator-id" className="text-right">
                Código
              </Label>
              <div className="col-span-3 flex items-center">
                <span className="mr-2 text-gray-500">O00</span>
                <Input
                  id="operator-id"
                  value={operatorCode}
                  onChange={(e) => setOperatorCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1"
                  placeholder="Últimos 4 dígitos"
                  maxLength={4}
                  autoFocus
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="bg-green-600 hover:bg-green-700 text-white">
              {loading ? "Agregando..." : "Agregar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
