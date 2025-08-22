"use client"

import type React from "react"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Plus, X } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { FilterableSelect } from "@/components/ui/filterable-select"
import { addHistoryRecord } from "@/lib/history-service"

const API_BASE = "http://128.0.17.6:4001"

interface OperatorEfficiency {
  operatorId: string
  efficiency: string
}

interface AddOperatorSpecificDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  initialSpecificId?: string
}

export function AddOperatorSpecificDialog({
  open,
  onOpenChange,
  onSuccess,
  initialSpecificId = "",
}: AddOperatorSpecificDialogProps) {
  const [specificId, setSpecificId] = useState("")
  const [operatorsList, setOperatorsList] = useState<OperatorEfficiency[]>([{ operatorId: "", efficiency: "80" }])
  const [loading, setLoading] = useState(false)
  const [operators, setOperators] = useState<{ id: string; descripcion: string }[]>([])
  const [specifics, setSpecifics] = useState<{ id: string; descripcion: string }[]>([])
  const [lineId, setLineId] = useState("")
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const { toast } = useToast()
  const { data, reloadData } = useData()

  // Detectar si es un dispositivo táctil (como tablet)
  useEffect(() => {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
    setIsTouchDevice(isTouch)
  }, [])

  // Actualizar specificId cuando cambia initialSpecificId
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const paramLineId = queryParams.get("lineId") || ""
    setLineId(paramLineId)

    if (initialSpecificId) {
      setSpecificId(initialSpecificId)
    }
  }, [initialSpecificId])

  // Cargar operadores y específicos cuando se abre el diálogo
  useEffect(() => {
    if (open && data) {
      if (data.operadores) {
        const activeOperators = Object.entries(data.operadores)
          .filter(([_, op]) => op.activo)
          .map(([id, op]) => ({
            id,
            descripcion: op.nombre || "Sin nombre",
          }))
        setOperators(activeOperators)
      }

      if (data.especificas) {
        const activeSpecifics = Object.entries(data.especificas)
          .filter(([_, spec]) => spec.activo)
          .map(([id, spec]) => ({
            id,
            descripcion: spec.descripcion || "Sin descripción",
          }))
        setSpecifics(activeSpecifics)
      }

      setOperatorsList([{ operatorId: "", efficiency: "80" }])
    }
  }, [open, data])

  const handleAddOperator = () => {
    setOperatorsList([...operatorsList, { operatorId: "", efficiency: "80" }])
  }

  const handleRemoveOperator = (index: number) => {
    if (operatorsList.length <= 1) return
    const newList = [...operatorsList]
    newList.splice(index, 1)
    setOperatorsList(newList)
  }

  const handleOperatorChange = (index: number, value: string) => {
    const newList = [...operatorsList]
    newList[index].operatorId = value
    setOperatorsList(newList)
  }

  const handleEfficiencyChange = (index: number, value: string) => {
    const newList = [...operatorsList]
    newList[index].efficiency = value
    setOperatorsList(newList)
  }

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

    const hasEmptyOperator = operatorsList.some((op) => !op.operatorId.trim())
    if (hasEmptyOperator) {
      toast({
        title: "Error",
        description: "Por favor seleccione un operario para cada campo",
        variant: "destructive",
      })
      return
    }

    const hasInvalidEfficiency = operatorsList.some((op) => {
      const efficiencyValue = Number.parseFloat(op.efficiency) / 100
      return isNaN(efficiencyValue) || efficiencyValue <= 0 || efficiencyValue > 5
    })

    if (hasInvalidEfficiency) {
      toast({
        title: "Error",
        description: "La eficiencia debe ser un número entre 1% y 500% para todos los operarios",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      const specificInfo = specifics.find((spec) => spec.id === specificId)
      const specificDesc = specificInfo ? specificInfo.descripcion : "Sin descripción"

      for (const [index, op] of operatorsList.entries()) {
        const efficiencyValue = Number.parseFloat(op.efficiency) / 100

        const response = await fetch(`${API_BASE}/api/operador_especificas/${lineId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id_operador: op.operatorId,
            id_especifica: specificId,
            eficiencia: efficiencyValue,
          }),
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
          throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
        }

        if (response.ok) {
          const operatorInfo = operators.find((oper) => oper.id === op.operatorId)
          const operatorName = operatorInfo ? operatorInfo.descripcion : "Sin nombre"

          addHistoryRecord(
            "add",
            "operador_especifica",
            `${op.operatorId}-${specificId}`,
            "Relación operario-específica agregada",
            `Se asignó el operario ${op.operatorId} (${operatorName}) a la específica ${specificId} (${specificDesc}) con eficiencia ${op.efficiency}%`,
          )
        }

        await fetch(`${API_BASE}/api/errores/${lineId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        })

        if (index < operatorsList.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
      }

      toast({
        title: "Operarios-Específica agregados",
        description: `Las relaciones operario-específica han sido agregadas correctamente.`,
        variant: "success",
      })

      setSpecificId("")
      setOperatorsList([{ operatorId: "", efficiency: "80" }])
      await reloadData()
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al agregar las relaciones operario-específica",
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
          <DialogTitle>Agregar Operario(s)-Específica</DialogTitle>
          <DialogDescription>
            Complete los datos para agregar una o más relaciones entre operarios y específica.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Específica */}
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

            {/* Lista de operarios con eficiencias */}
            <div className="space-y-4">
              {operatorsList.map((op, index) => (
                <div key={index} className="grid grid-cols-2 gap-4 relative">
                  {/* Operario */}
                  <div className="grid gap-2">
                    <Label htmlFor={`operator-select-${index}`}>
                      Operario {operatorsList.length > 1 ? index + 1 : ""}
                    </Label>
                    {isTouchDevice ? (
                      <select
                        id={`operator-select-${index}`}
                        value={op.operatorId}
                        onChange={(e) => handleOperatorChange(index, e.target.value)}
                        className="w-full p-2 border rounded-md bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Seleccionar operario</option>
                        {operators.map((oper) => (
                          <option key={oper.id} value={oper.id}>
                            {oper.descripcion}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <FilterableSelect
                        options={operators}
                        value={op.operatorId}
                        onValueChange={(value) => handleOperatorChange(index, value)}
                        placeholder="Seleccionar operario"
                        id={`operator-select-${index}`}
                      />
                    )}
                  </div>

                  {/* Eficiencia */}
                  <div className="grid gap-2">
                    <Label htmlFor={`efficiency-${index}`}>
                      Eficiencia (%) {operatorsList.length > 1 ? index + 1 : ""}
                    </Label>
                    <div className="flex items-center">
                      <Input
                        id={`efficiency-${index}`}
                        type="number"
                        value={op.efficiency}
                        onChange={(e) => handleEfficiencyChange(index, e.target.value)}
                        className="w-full"
                        step="1"
                        min="1"
                        max="500"
                      />
                      <span className="ml-2">%</span>
                    </div>
                  </div>

                  {/* Botón para eliminar (solo si hay más de uno) */}
                  {operatorsList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOperator(index)}
                      className="absolute -right-2 top-1/2 -translate-y-1/2 p-1 rounded-full bg-red-100 text-red-600 hover:bg-red-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              {/* Botón para agregar más operarios */}
              <Button type="button" variant="outline" className="mt-2 gap-2" onClick={handleAddOperator}>
                <Plus className="h-4 w-4" />
                Agregar otro operario
              </Button>
            </div>

            <p className="text-sm text-gray-500">Ingrese la eficiencia en porcentaje (1% - 500%)</p>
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