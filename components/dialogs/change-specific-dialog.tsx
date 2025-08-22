"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { FilterableSelect } from "@/components/ui/filterable-select"
import { addHistoryRecord } from "@/lib/history-service"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Search, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Variante } from "@/types"

interface ChangeSpecificDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  initialSpecificId?: string
  initialTarifadoId?: string
  errorType?: string
  fromErrorView?: boolean
  errorTarifados?: string[]
}

export function ChangeSpecificDialog({
  open,
  onOpenChange,
  onSuccess,
  initialSpecificId = "",
  initialTarifadoId = "",
  errorType = "",
  fromErrorView = false,
  errorTarifados = [],
}: ChangeSpecificDialogProps) {
  const [specificId, setSpecificId] = useState(initialSpecificId)
  const [newSpecificId, setNewSpecificId] = useState("")
  const [loading, setLoading] = useState(false)
  const [loadingVariants, setLoadingVariants] = useState(false)
  const [ticketSpecifics, setTicketSpecifics] = useState([])
  const [variantes, setVariantes] = useState<Variante[]>([])
  const [selectedVariant, setSelectedVariant] = useState("")
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const { toast } = useToast()
  const { data, reloadData } = useData()
  const [selectedTarifados, setSelectedTarifados] = useState<Set<string>>(new Set())
  const [tarifadoSearchTerm, setTarifadoSearchTerm] = useState("")
  const [lineId, setLineId] = useState<string>("")
  const [availableTarifados, setAvailableTarifados] = useState<string[]>([])

  // Detectar si es un dispositivo táctil (como tablet)
  useEffect(() => {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0
    setIsTouchDevice(isTouch)
  }, [])

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const lineIdParam = queryParams.get("lineId")
    setLineId(lineIdParam || "")

    if (initialSpecificId) {
      setSpecificId(initialSpecificId)
    }

    if (fromErrorView && errorTarifados.length > 0) {
      setSelectedTarifados(new Set(errorTarifados))
    }
  }, [initialSpecificId, fromErrorView, errorTarifados])

  useEffect(() => {
    if (open && data) {
      if (fromErrorView && errorType === "especificas_fuera_tarifado") {
        setNewSpecificId(initialSpecificId)
        if (initialTarifadoId && data.ticket_especificas && Array.isArray(data.ticket_especificas)) {
          const specificsByTarifado = data.ticket_especificas
            .filter((te) => te.id_tarifado === initialTarifadoId && te.activo === true)
            .map((te) => ({
              id: te.id_especifica,
              descripcion: te.descripcion || "Sin descripción",
            }))
          setTicketSpecifics(specificsByTarifado)
          setSelectedTarifados(new Set([initialTarifadoId]))
        } else {
          loadAllSpecifics()
        }
      } else {
        loadAllSpecifics()
      }

      setVariantes([])
      setSelectedVariant("")
      setSelectedTarifados(new Set())
      setTarifadoSearchTerm("")
    }
  }, [open, data, initialSpecificId, initialTarifadoId, errorType])

  const loadAllSpecifics = () => {
    if (data && data.ticket_especificas && Array.isArray(data.ticket_especificas)) {
      const uniqueSpecificIds = [
        ...new Set(
          data.ticket_especificas
            .map((ticket_especifica) => ticket_especifica.id_especifica)
            .filter((id, index) => id && data.ticket_especificas[index].activo === true),
        ),
      ]

      const specificsList = uniqueSpecificIds.map((id) => {
        const specificInfo =
          data.especificas && data.especificas[id] ? data.especificas[id] : { descripcion: "Sin descripción" }

        return {
          id,
          descripcion: specificInfo.descripcion,
        }
      })

      setTicketSpecifics(specificsList)
    }
  }

  const handleTarifadoToggle = (tarifadoId: string) => {
    const newSelectedTarifados = new Set(selectedTarifados)
    if (newSelectedTarifados.has(tarifadoId)) {
      newSelectedTarifados.delete(tarifadoId)
    } else {
      newSelectedTarifados.add(tarifadoId)
    }
    setSelectedTarifados(newSelectedTarifados)
  }

  const handleSelectAllTarifados = (select: boolean) => {
    if (select) {
      const filteredTarifados = tarifadoSearchTerm
        ? availableTarifados.filter((tarifado) => tarifado.toLowerCase().includes(tarifadoSearchTerm.toLowerCase()))
        : availableTarifados
      setSelectedTarifados(new Set(filteredTarifados))
    } else {
      setSelectedTarifados(new Set())
    }
  }

  const filteredTarifados = tarifadoSearchTerm
    ? availableTarifados.filter((tarifado) => tarifado.toLowerCase().includes(tarifadoSearchTerm.toLowerCase()))
    : availableTarifados

  const loadVariants = async (specificId: string) => {
    if (!specificId.trim()) return

    try {
      setLoadingVariants(true)
      
      // Usar los tarifados seleccionados o el inicial si viene de vista de errores
      const tarifadosToUse = fromErrorView && errorTarifados.length > 0
        ? errorTarifados
        : Array.from(selectedTarifados)

      if (tarifadosToUse.length === 0) {
        throw new Error("Por favor seleccione al menos un tarifado.")
      }

      // Cargar variantes para cada tarifado seleccionado
      const allVariants: Variante[] = []
      
      for (const tarifadoId of tarifadosToUse) {
        console.log("Cargando variantes para tarifado:", tarifadoId, "con específica:", specificId)
        const response = await fetch(
          `http://128.0.17.6:4001/api/especificas/variantes/${specificId.trim()}`,
        )

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
          throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
        }

        const data = await response.json()
        console.log("Variantes cargadas para tarifado:", tarifadoId, data)
        if (Array.isArray(data)) {
          console.log("data su es un arrar")
          data.forEach((item: any) => {
            console.log("item", item)
            if (item.descripcion) {
              allVariants.push(item)
              console.log("data agregada a allvariants", allVariants)
            }
          })
        }
      }

      // Eliminar duplicados
      const uniqueVariants = allVariants
      
      setVariantes(uniqueVariants)
      setSelectedVariant(uniqueVariants.length > 0 ? uniqueVariants[0].variante.toString() : "")

      toast({
        title: "Variantes cargadas",
        description: `Se encontraron ${uniqueVariants.length} variantes para la específica ${specificId}`,
        variant: "success",
      })
    } catch (error) {
      console.error("Error al cargar variantes:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cargar las variantes",
        variant: "destructive",
      })
      setVariantes([])
      setSelectedVariant("")
    } finally {
      setLoadingVariants(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!specificId.trim() && !fromErrorView) {
      toast({
        title: "Error",
        description: "Por favor seleccione una específica actual",
        variant: "destructive",
      })
      return
    }

    if (!newSpecificId.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingrese una nueva específica",
        variant: "destructive",
      })
      return
    }

    if (!selectedVariant && variantes.length > 0) {
      toast({
        title: "Error",
        description: "Por favor seleccione una variante",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      const oldSpecificInfo = data?.especificas?.[specificId] || { descripcion: "Sin descripción" }

      // Obtener los tarifados a procesar
      const tarifadosToProcess = fromErrorView && errorTarifados.length > 0
        ? errorTarifados
        : Array.from(selectedTarifados)

      if (tarifadosToProcess.length === 0) {
        throw new Error("No se pudo determinar los tarifados para procesar.")
      }

      // Preparar el cuerpo de la solicitud
      const newSpecificIdTrimmed = newSpecificId + "_" + selectedVariant
      const requestBody = {
        id_especifica: specificId,
        id_especifica_nuevo: newSpecificId,
        variante: selectedVariant ? Number.parseInt(selectedVariant) : undefined,
        tarifados: tarifadosToProcess
      }

      console.log("reqiestBody", requestBody)

      // Llamar al endpoint para cambiar la específica
      const response = await fetch(`http://128.0.17.6:4001/api/tarifados/${lineId}/cambiar`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
        throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
      }

      // Registrar en el historial
      const variantText = selectedVariant ? ` con variante ${selectedVariant}` : ""
      const tarifadosText = tarifadosToProcess.length > 1
        ? ` con ${tarifadosToProcess.length} tarifados`
        : ` con tarifado ${tarifadosToProcess[0]}`

      await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`)

      addHistoryRecord(
        "update",
        "especificas",
        specificId,
        "Específica cambiada",
        `Se cambió la específica ${specificId} (${oldSpecificInfo.descripcion}) por ${newSpecificId}${variantText}${tarifadosText}`,
      )

      toast({
        title: "Cambio de específica",
        description: `La específica ${specificId} ha sido cambiada por ${newSpecificId}${variantText} correctamente en ${tarifadosToProcess.length} tarifado(s).`,
        variant: "warning",
      })

      // Resetear estados
      if (!fromErrorView) {
        setSpecificId("")
      }
      setNewSpecificId("")
      setVariantes([])
      setSelectedVariant("")
      setSelectedTarifados(new Set())
      
      await reloadData()
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cambiar la específica",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{fromErrorView ? "Cambiar Específica del Error" : "Cambiar Específica"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <div className="grid gap-4 py-4 overflow-y-auto">
            {!fromErrorView && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="specific-select">Específica Actual</Label>
                  {isTouchDevice ? (
                    <select
                      id="specific-select"
                      value={specificId}
                      onChange={(e) => {
                        setSpecificId(e.target.value)
                        loadTarifadosForSpecific(e.target.value)
                      }}
                      className="w-full p-2 border rounded-md bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Seleccionar específica actual</option>
                      {ticketSpecifics.map((spec) => (
                        <option key={spec.id} value={spec.id}>
                          {spec.descripcion}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <FilterableSelect
                      options={ticketSpecifics}
                      value={specificId}
                      onValueChange={(value) => {
                        setSpecificId(value)
                        loadTarifadosForSpecific(value)
                      }}
                      placeholder="Seleccionar específica actual"
                    />
                  )}
                </div>
                {specificId && availableTarifados.length > 0 && (
                  <div className="grid gap-2">
                    <Label>Tarifados</Label>
                    <div className="border rounded-md p-2">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Search className="h-4 w-4 text-gray-500" />
                          <Input
                            placeholder="Buscar tarifados..."
                            value={tarifadoSearchTerm}
                            onChange={(e) => setTarifadoSearchTerm(e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllTarifados(true)}
                            className="h-8 text-xs"
                          >
                            Seleccionar Todos
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleSelectAllTarifados(false)}
                            className="h-8 text-xs"
                          >
                            Deseleccionar Todos
                          </Button>
                        </div>
                      </div>

                      <div className="text-sm text-gray-500 mb-2">
                        {selectedTarifados.size} de {availableTarifados.length} tarifados seleccionados
                      </div>

                      <ScrollArea className="h-[150px]">
                        <div className="space-y-2">
                          {filteredTarifados.length > 0 ? (
                            filteredTarifados.map((tarifado) => (
                              <div key={tarifado} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`tarifado-${tarifado}`}
                                  checked={selectedTarifados.has(tarifado)}
                                  onCheckedChange={() => handleTarifadoToggle(tarifado)}
                                />
                                <Label htmlFor={`tarifado-${tarifado}`} className="text-sm cursor-pointer">
                                  {tarifado}
                                </Label>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-2 text-gray-500">
                              {tarifadoSearchTerm
                                ? "No se encontraron tarifados que coincidan con la búsqueda."
                                : "No hay tarifados disponibles."}
                            </div>
                          )}
                        </div>
                      </ScrollArea>
                    </div>
                  </div>
                )}
              </>
            )}

            {fromErrorView && (
              <div className="grid gap-2">
                <Label htmlFor="specific-select-error">Específica a Cambiar</Label>
                {isTouchDevice ? (
                  <select
                    id="specific-select-error"
                    value={specificId}
                    onChange={(e) => setSpecificId(e.target.value)}
                    className="w-full p-2 border rounded-md bg-white text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Seleccionar específica actual</option>
                    {ticketSpecifics.map((spec) => (
                      <option key={spec.id} value={spec.id}>
                        {spec.descripcion}
                      </option>
                    ))}
                  </select>
                ) : (
                  <FilterableSelect
                    options={ticketSpecifics}
                    value={specificId}
                    onValueChange={setSpecificId}
                    placeholder="Seleccionar específica actual"
                    id="specific-select-error"
                  />
                )}
              </div>
            )}

            <div className="grid gap-2">
              <Label htmlFor="new-specific-input">Nueva Específica</Label>
              <div className="flex gap-2">
                <Input
                  id="new-specific-input"
                  value={newSpecificId}
                  onChange={(e) => setNewSpecificId(e.target.value)}
                  placeholder="Ingrese ID de específica"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => loadVariants(newSpecificId)}
                  disabled={!newSpecificId.trim() || loadingVariants}
                  className="whitespace-nowrap"
                >
                  {loadingVariants ? "Cargando..." : "Cargar Variantes"}
                </Button>
              </div>
            </div>

            {variantes.length > 0 && (
              <div className="border rounded-md p-4">
                <Label>Seleccione una Variante</Label>
                <ScrollArea className="h-[200px] mt-2">
                  <div className="space-y-2">
                    {variantes.map((variante, index) => (
                      <div key={index} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded">
                        <Checkbox
                          id={`variant-${variante.variante}`}
                          checked={selectedVariant === variante.variante.toString()}
                          onCheckedChange={() => setSelectedVariant(variante.variante.toString())}
                        />
                        <Label
                          htmlFor={`variant-${variante.variante}`}
                          className="text-sm cursor-pointer flex items-center gap-2 flex-1"
                        >
                          <span className="font-medium">Variante {variante.variante}</span>
                          <span className="text-gray-500">|</span>
                          <span className="truncate flex-1">{variante.descripcion}</span>
                          <span className="text-gray-500">|</span>
                          <span className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            {variante.tiempo_estandar.toFixed(3)}
                          </span>
                        </Label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                {selectedVariant && (
                  <div className="mt-4 p-3 border rounded-md bg-gray-50">
                    <h4 className="font-medium mb-2">Variante Seleccionada</h4>
                    {variantes
                      .filter((v) => v.variante.toString() === selectedVariant)
                      .map((v, i) => (
                        <div key={i} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="font-medium">Descripción:</span>
                            <span>{v.descripcion}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-medium">Tiempo Estándar:</span>
                            <span className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              {v.tiempo_estandar.toFixed(3)}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter className="pt-2">
            <Button variant="outline" type="button" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="bg-amber-600 hover:bg-amber-700 text-white">
              {loading ? "Cambiando..." : "Cambiar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}