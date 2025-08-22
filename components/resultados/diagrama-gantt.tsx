"use client"

import { useState, useMemo, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, X, CalendarDays, ChevronDown, Check, ZoomIn, ZoomOut } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandList, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { cn } from "@/lib/utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface ExecutionResult {
  Descripcion: string
  Eficiencia: string
  Especifica: string
  EstiloCliente: string
  EstiloNettalco: string
  Fin: string
  Inicio: string
  MinProd: number
  MinTrab: number
  Operador: string
  OperadorID: string
  OrdenCostura: string
  Paquete: string
  Ticket: string
  Tarifado: string
}

interface DiagramaGanttProps {
  data: ExecutionResult[]
  selectedDate: string
}

export function DiagramaGantt({ data, selectedDate }: DiagramaGanttProps) {
  const today = new Date().toISOString().split("T")[0]
  const [selectedOperadores, setSelectedOperadores] = useState<string[]>([])
  const [selectedPaquetes, setSelectedPaquetes] = useState<string[]>([])
  const [selectedEspecificas, setSelectedEspecificas] = useState<string[]>([])
  const [showTiempoAlistamiento, setShowTiempoAlistamiento] = useState(true)
  const [selectedPaquetesFilter, setSelectedPaquetesFilter] = useState<string[]>([])
  const [zoomLevel, setZoomLevel] = useState<number>(1)
  const ganttContainerRef = useRef<HTMLDivElement>(null)
  const ganttCardRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState<number>(800)

  const [openOperadores, setOpenOperadores] = useState(false)
  const [openPaquetes, setOpenPaquetes] = useState(false)
  const [openEspecificas, setOpenEspecificas] = useState(false)
  const [selectedPaqueteInfo, setSelectedPaqueteInfo] = useState<ExecutionResult | null>(null)
  const [showPaqueteDialog, setShowPaqueteDialog] = useState(false)

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? -0.3 : 0.3
        setZoomLevel((prev) => Math.min(Math.max(0.5, prev + delta), 3))
      }
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        const touch1 = e.touches[0]
        const touch2 = e.touches[1]
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) + Math.pow(touch2.clientY - touch1.clientY, 2),
        )
        ganttContainerRef.current?.setAttribute("data-initial-distance", distance.toString())
        ganttContainerRef.current?.setAttribute("data-initial-zoom", zoomLevel.toString())
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        const touch1 = e.touches[0]
        const touch2 = e.touches[1]
        const distance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) + Math.pow(touch2.clientY - touch1.clientY, 2),
        )
        const initialDistance = Number.parseFloat(
          ganttContainerRef.current?.getAttribute("data-initial-distance") || "0",
        )
        const initialZoom = Number.parseFloat(ganttContainerRef.current?.getAttribute("data-initial-zoom") || "1")
        if (initialDistance > 0) {
          const scale = distance / initialDistance
          const newZoom = initialZoom * scale
          setZoomLevel(Math.min(Math.max(0.5, newZoom), 3))
        }
      }
    }

    const container = ganttContainerRef.current
    if (container) {
      container.addEventListener("wheel", handleWheel, { passive: false })
      container.addEventListener("touchstart", handleTouchStart, { passive: false })
      container.addEventListener("touchmove", handleTouchMove, { passive: false })
    }

    return () => {
      if (container) {
        container.removeEventListener("wheel", handleWheel)
        container.removeEventListener("touchstart", handleTouchStart)
        container.removeEventListener("touchmove", handleTouchMove)
      }
    }
  }, [zoomLevel])

  useEffect(() => {
    const updateContainerWidth = () => {
      if (ganttContainerRef.current) {
        const containerRect = ganttContainerRef.current.getBoundingClientRect()
        const availableWidth = containerRect.width - 48 - 256
        setContainerWidth(Math.max(600, availableWidth))
      }
    }

    updateContainerWidth()
    window.addEventListener("resize", updateContainerWidth)
    return () => window.removeEventListener("resize", updateContainerWidth)
  }, [])

  const isAlistamiento = (item: ExecutionResult) => {
    return (
      item.Descripcion === "Alistamiento" &&
      item.Especifica === "Alistamiento" &&
      item.EstiloCliente === "Alistamiento" &&
      item.EstiloNettalco === "Alistamiento" &&
      item.Paquete === "Alistamiento"
    )
  }

  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(data.map((item) => new Date(item.Inicio).toISOString().split("T")[0]))).sort()
    return dates
  }, [data])

  const operadores = useMemo(() => {
    const unique = Array.from(new Set(data.map((item) => item.OperadorID))).filter(
      (id) => id && id.toLowerCase() !== "Alistamiento",
    )
    return unique.map((id) => {
      const operador = data.find((item) => item.OperadorID === id)
      return { id, nombre: operador?.Operador || id }
    })
  }, [data])

  const paquetes = useMemo(() => {
    const dataSinAlistamientos = data.filter((item) => !isAlistamiento(item))
    return Array.from(new Set(dataSinAlistamientos.map((item) => item.Paquete))).filter(
      (paquete) => paquete && paquete.toLowerCase() !== "Alistamiento",
    )
  }, [data])

  const especificas = useMemo(() => {
    const dataSinAlistamientos = data.filter((item) => !isAlistamiento(item))
    return Array.from(new Set(dataSinAlistamientos.map((item) => item.Especifica))).filter(
      (especifica) => especifica && especifica.toLowerCase() !== "Alistamiento",
    )
  }, [data])

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      if (selectedDate && itemDate !== selectedDate) return false
      if (isAlistamiento(item)) return showTiempoAlistamiento
      return true
    })
  }, [data, selectedDate, showTiempoAlistamiento])

  const shouldHighlight = (item: ExecutionResult) => {
    if (isAlistamiento(item)) return true
    const matchesOperadores = selectedOperadores.length === 0 || selectedOperadores.includes(item.OperadorID)
    const allSelectedPaquetes = [...selectedPaquetes, ...selectedPaquetesFilter]
    const matchesPaquetes = allSelectedPaquetes.length === 0 || allSelectedPaquetes.includes(item.Paquete)
    const matchesEspecificas = selectedEspecificas.length === 0 || selectedEspecificas.includes(item.Especifica)
    return matchesOperadores && matchesPaquetes && matchesEspecificas
  }

  const getColorForPaquete = (paquete: string) => {
    const colors = [
      "bg-gradient-to-r from-blue-500 to-blue-400",
      "bg-gradient-to-r from-purple-500 to-purple-400",
      "bg-gradient-to-r from-pink-500 to-pink-400",
      "bg-gradient-to-r from-green-500 to-green-400",
      "bg-gradient-to-r from-yellow-500 to-yellow-400",
      "bg-gradient-to-r from-red-500 to-red-400",
      "bg-gradient-to-r from-indigo-500 to-indigo-400",
      "bg-gradient-to-r from-orange-500 to-orange-400",
      "bg-gradient-to-r from-teal-500 to-teal-400",
      "bg-gradient-to-r from-cyan-500 to-cyan-400",
    ]
    const hash = paquete.split("").reduce((a, b) => {
      a = (a << 5) - a + b.charCodeAt(0)
      return a & a
    }, 0)
    return colors[Math.abs(hash) % colors.length]
  }

  const getColorForTarea = (item: ExecutionResult) => {
    if (isAlistamiento(item)) return "bg-black"
    return getColorForPaquete(item.Paquete)
  }

  const getBadgeColorForPaquete = (paquete: string) => {
    const colorClass = getColorForPaquete(paquete)
    const colorMap = {
      "bg-gradient-to-r from-blue-500 to-blue-400": "bg-blue-500 text-white border-blue-600",
      "bg-gradient-to-r from-purple-500 to-purple-400": "bg-purple-500 text-white border-purple-600",
      "bg-gradient-to-r from-pink-500 to-pink-400": "bg-pink-500 text-white border-pink-600",
      "bg-gradient-to-r from-green-500 to-green-400": "bg-green-500 text-white border-green-600",
      "bg-gradient-to-r from-yellow-500 to-yellow-400": "bg-yellow-500 text-white border-yellow-600",
      "bg-gradient-to-r from-red-500 to-red-400": "bg-red-500 text-white border-red-600",
      "bg-gradient-to-r from-indigo-500 to-indigo-400": "bg-indigo-500 text-white border-indigo-600",
      "bg-gradient-to-r from-orange-500 to-orange-400": "bg-orange-500 text-white border-orange-600",
      "bg-gradient-to-r from-teal-500 to-teal-400": "bg-teal-500 text-white border-teal-600",
      "bg-gradient-to-r from-cyan-500 to-cyan-400": "bg-cyan-500 text-white border-cyan-600",
    }
    return colorMap[colorClass as keyof typeof colorMap] || "bg-gray-500 text-white border-gray-600"
  }

  const operadoresData = useMemo(() => {
    console.log("=== PROCESANDO DATOS PARA GANTT ===")
    console.log("Total de registros:", filteredData.length)
    const Alistamientos = filteredData.filter(isAlistamiento)
    const tareasNormales = filteredData.filter((item) => !isAlistamiento(item))
    console.log("Alistamientos encontrados:", Alistamientos.length)
    console.log(
      "Detalles de Alistamientos:",
      Alistamientos.map((a) => ({
        operador: a.Operador,
        inicio: a.Inicio,
        fin: a.Fin,
        duracion: Math.round((new Date(a.Fin).getTime() - new Date(a.Inicio).getTime()) / 60000),
      })),
    )
    console.log("Tareas normales encontradas:", tareasNormales.length)

    const grouped = filteredData.reduce(
      (acc, item) => {
        const operadorKey = item.OperadorID
        const operadorNombre = item.Operador
        if (!acc[operadorKey]) {
          acc[operadorKey] = {
            operadorId: operadorKey,
            operador: operadorNombre,
            tareas: [],
          }
        }
        acc[operadorKey].tareas.push(item)
        return acc
      },
      {} as Record<string, any>,
    )

    Object.values(grouped).forEach((operadorData: any) => {
      operadorData.tareas.sort(
        (a: ExecutionResult, b: ExecutionResult) => new Date(a.Inicio).getTime() - new Date(b.Inicio).getTime(),
      )
      console.log(`Operador ${operadorData.operadorId}:`)
      operadorData.tareas.forEach((tarea: ExecutionResult) => {
        const esAlistamiento = isAlistamiento(tarea)
        console.log(
          `  - ${esAlistamiento ? "[Alistamiento]" : "[TAREA]"} ${tarea.Inicio} - ${tarea.Fin} | ${esAlistamiento ? "Alistamiento" : tarea.Paquete}`,
        )
      })
    })

    const operadoresArray = Object.values(grouped).sort((a: any, b: any) => {
      const aFirstTask = a.tareas[0]
      const bFirstTask = b.tareas[0]
      return new Date(aFirstTask.Inicio).getTime() - new Date(bFirstTask.Inicio).getTime()
    })

    console.log("=== FIN PROCESAMIENTO GANTT ===")
    return operadoresArray
  }, [filteredData])

  const calcularEficienciaOperador = (tareas: ExecutionResult[]) => {
    const tareasProductivas = tareas.filter((tarea) => !isAlistamiento(tarea))
    if (tareasProductivas.length === 0) return "0.0"
    const totalMinTrab = tareasProductivas.reduce((sum, tarea) => sum + tarea.MinTrab, 0)
    const numeroOperarios = new Set(tareasProductivas.map((tarea) => tarea.OperadorID)).size
    return numeroOperarios > 0 ? ((totalMinTrab / (numeroOperarios * 660)) * 100).toFixed(1) : "0.0" // Updated to 660 minutes
  }

  const limpiarFiltros = () => {
    setSelectedOperadores([])
    setSelectedPaquetes([])
    setSelectedEspecificas([])
    setSelectedPaquetesFilter([])
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString + "T00:00:00")
    return date.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const handlePaqueteBadgeClick = (paquete: string) => {
    setSelectedPaquetesFilter((prev) => {
      if (prev.includes(paquete)) return prev.filter((p) => p !== paquete)
      return [...prev, paquete]
    })
  }

  const handlePaqueteClick = (tarea: ExecutionResult) => {
    setSelectedPaqueteInfo(tarea)
    setShowPaqueteDialog(true)
  }

  const formatDuration = (inicio: string, fin: string) => {
    const startTime = new Date(inicio)
    const endTime = new Date(fin)
    const durationMs = endTime.getTime() - startTime.getTime()
    const durationMinutes = Math.round(durationMs / 60000)
    const hours = Math.floor(durationMinutes / 60)
    const minutes = durationMinutes % 60
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
  }

  const uniquePaquetesForBadges = useMemo(() => {
    const dataWithoutPaqueteFilter = data.filter((item) => {
      if (isAlistamiento(item)) return false
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      if (selectedDate && itemDate !== selectedDate) return false
      if (selectedOperadores.length > 0 && !selectedOperadores.includes(item.OperadorID)) return false
      if (selectedPaquetes.length > 0 && !selectedPaquetes.includes(item.Paquete)) return false
      if (selectedEspecificas.length > 0 && !selectedEspecificas.includes(item.Especifica)) return false
      return true
    })

    return Array.from(new Set(dataWithoutPaqueteFilter.map((item) => item.Paquete)))
      .filter((paquete) => paquete && paquete.toLowerCase() !== "Alistamiento")
      .slice(0, 20)
  }, [data, selectedOperadores, selectedPaquetes, selectedEspecificas, selectedDate])

  return (
    <div className="space-y-6">
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Diagrama de Gantt - {selectedDate ? formatDate(selectedDate) : "Todas las fechas"}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="bg-gradient-to-r from-gray-50 to-white">
                <Clock className="h-4 w-4 mr-2" />
                7:00 - 18:00
              </Button>
              <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                <X className="h-4 w-4 mr-2" />
                Limpiar filtros
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Operadores</label>
              <Popover open={openOperadores} onOpenChange={setOpenOperadores}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-between bg-transparent"
                    disabled={operadores.length === 0}
                  >
                    {selectedOperadores.length === 0
                      ? "Seleccionar Operadores"
                      : `${selectedOperadores.length} seleccionado(s)`}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandList>
                      <CommandInput placeholder="Buscar operador..." />
                      <CommandEmpty>No se encontraron operadores.</CommandEmpty>
                      <CommandGroup>
                        {operadores.map((op) => (
                          <CommandItem
                            key={op.id}
                            value={op.nombre}
                            onSelect={() => {
                              setSelectedOperadores((prev) =>
                                prev.includes(op.nombre) ? prev.filter((nombre) => nombre !== op.nombre) : [...prev, op.nombre],
                              )
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedOperadores.includes(op.nombre) ? "opacity-100" : "opacity-0",
                              )}
                            />
                            {op.nombre}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Paquetes</label>
              <Popover open={openPaquetes} onOpenChange={setOpenPaquetes}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-between bg-transparent"
                    disabled={paquetes.length === 0}
                  >
                    {selectedPaquetes.length === 0
                      ? "Seleccionar Paquetes"
                      : `${selectedPaquetes.length} seleccionado(s)`}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandList>
                      <CommandInput placeholder="Buscar paquete..." />
                      <CommandEmpty>No se encontraron paquetes.</CommandEmpty>
                      <CommandGroup>
                        {paquetes.map((paquete) => (
                          <CommandItem
                            key={paquete}
                            value={paquete}
                            onSelect={() => {
                              setSelectedPaquetes((prev) =>
                                prev.includes(paquete) ? prev.filter((p) => p !== paquete) : [...prev, paquete],
                              )
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedPaquetes.includes(paquete) ? "opacity-100" : "opacity-0",
                              )}
                            />
                            {paquete}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Específicas</label>
              <Popover open={openEspecificas} onOpenChange={setOpenEspecificas}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-between bg-transparent"
                    disabled={especificas.length === 0}
                  >
                    {selectedEspecificas.length === 0
                      ? "Seleccionar Específicas"
                      : `${selectedEspecificas.length} seleccionado(s)`}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandList>
                      <CommandInput placeholder="Buscar específica..." />
                      <CommandEmpty>No se encontraron específicas.</CommandEmpty>
                      <CommandGroup>
                        {especificas.map((especifica) => (
                          <CommandItem
                            key={especifica}
                            value={especifica}
                            onSelect={() => {
                              setSelectedEspecificas((prev) =>
                                prev.includes(especifica)
                                  ? prev.filter((e) => e !== especifica)
                                  : [...prev, especifica],
                              )
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedEspecificas.includes(especifica) ? "opacity-100" : "opacity-0",
                              )}
                            />
                            {especifica}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="flex items-end">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="tiempo-Alistamiento"
                  checked={showTiempoAlistamiento}
                  onCheckedChange={setShowTiempoAlistamiento}
                />
                <label htmlFor="tiempo-Alistamiento" className="text-sm font-medium">
                  Mostrar Alistamiento
                </label>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="shadow-md" ref={ganttCardRef}>
        <CardHeader className="flex justify-between items-center sticky top-0 bg-white z-10 shadow-sm">
          <CardTitle>Diagrama de Gantt</CardTitle>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoomLevel((prev) => Math.max(prev - 0.3, 0.5))}
              disabled={zoomLevel <= 0.5}
            >
              <ZoomOut className="h-4 w-4 mr-2" />
              Alejar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setZoomLevel((prev) => Math.min(prev + 0.3, 3))}
              disabled={zoomLevel >= 3}
            >
              <ZoomIn className="h-4 w-4 mr-2" />
              Acercar
            </Button>
            <div className="flex items-center px-3 text-sm text-gray-500">{Math.round(zoomLevel * 100)}%</div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div
            ref={ganttContainerRef}
            className="p-6 overflow-x-auto overflow-y-hidden"
            style={{
              maxWidth: "100%",
              width: "100%",
            }}
          >
            {filteredData.length === 0 ? (
              <div className="text-center py-8">
                <CalendarDays className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">No hay datos para los filtros seleccionados</p>
                <p className="text-sm text-gray-400 mt-2">
                  {!showTiempoAlistamiento
                    ? "Activa 'Mostrar Alistamiento' para ver más datos o ajusta los filtros"
                    : "Ajusta los filtros para ver el diagrama"}
                </p>
              </div>
            ) : (
              <div
                className="space-y-4"
                style={{ minWidth: `${Math.max(containerWidth, containerWidth * zoomLevel)}px` }}
              >
                <div className="flex">
                  <div className="w-64 flex-shrink-0"></div>
                  <div
                    className="flex text-center text-sm font-medium border-b pb-2"
                    style={{ width: `${containerWidth * zoomLevel}px` }}
                  >
                    {Array.from({ length: 11 }, (_, i) => (
                      <div key={i} className="flex-1" style={{ minWidth: `${(containerWidth * zoomLevel) / 11}px` }}>
                        {7 + i}:00
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  {operadoresData.map((operadorData, index) => (
                    <div key={index} className="flex items-center">
                      <div className="w-64 flex-shrink-0 pr-4">
                        <div className="text-sm font-medium">{operadorData.operador}</div>
                        <div className="text-xs text-gray-500">
                          Eficiencia: {calcularEficienciaOperador(operadorData.tareas)}%
                        </div>
                      </div>
                      <div
                        className="relative h-10 bg-gradient-to-r from-gray-100 to-gray-50 rounded shadow-sm"
                        style={{ width: `${containerWidth * zoomLevel}px` }}
                      >
                        {operadorData.tareas.map((tarea: ExecutionResult, tareaIndex: number) => {
                          const inicio = new Date(tarea.Inicio)
                          const fin = new Date(tarea.Fin)
                          const inicioHora = inicio.getHours() + inicio.getMinutes() / 60
                          const finHora = fin.getHours() + fin.getMinutes() / 60
                          const totalWidth = containerWidth * zoomLevel
                          const left = ((inicioHora - 7) / 11) * totalWidth // Updated to 11 hours
                          const width = ((finHora - inicioHora) / 11) * totalWidth // Updated to 11 hours
                          const esAlistamiento = isAlistamiento(tarea)
                          const isHighlighted = shouldHighlight(tarea)

                          return (
                            <div
                              key={tareaIndex}
                              className={`absolute h-8 top-1 rounded text-white text-xs flex items-center justify-center shadow-sm transition-all duration-200 cursor-pointer hover:ring-2 hover:ring-white hover:ring-opacity-70 ${getColorForTarea(tarea)} ${
                                isHighlighted ? "opacity-100 ring-2 ring-white ring-opacity-50" : "opacity-30"
                              } ${esAlistamiento ? "border-2 border-amber-300" : ""}`}
                              style={{
                                left: `${Math.max(0, left)}px`,
                                width: `${Math.max(2, width)}px`,
                              }}
                              onClick={() => handlePaqueteClick(tarea)}
                              title={
                                esAlistamiento
                                  ? `Alistamiento - ${inicio.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })} - ${fin.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })} | Duración: ${Math.round((fin.getTime() - inicio.getTime()) / 60000)} min`
                                  : `${tarea.Paquete} - ${tarea.Especifica} (${tarea.Eficiencia}%) 
${inicio.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })} - ${fin.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`
                              }
                            >
                              <span
                                className="truncate px-1 font-medium text-white"
                                style={{
                                  fontSize: zoomLevel < 0.8 ? "10px" : zoomLevel > 1.5 ? "14px" : "12px",
                                }}
                              >
                                {esAlistamiento ? "Alistamiento" : tarea.Paquete}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      <Dialog open={showPaqueteDialog} onOpenChange={setShowPaqueteDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div
                className={`w-4 h-4 rounded ${selectedPaqueteInfo ? getColorForTarea(selectedPaqueteInfo) : "bg-gray-400"}`}
              ></div>
              Información del{" "}
              {isAlistamiento(selectedPaqueteInfo || ({} as ExecutionResult)) ? "Alistamiento" : "Paquete"}
            </DialogTitle>
          </DialogHeader>
          {selectedPaqueteInfo && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Paquete</label>
                  <p className="text-sm font-semibold">
                    {isAlistamiento(selectedPaqueteInfo) ? "Alistamiento" : selectedPaqueteInfo.Paquete}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Tiempo</label>
                  <p className="text-sm font-semibold">
                    {formatDuration(selectedPaqueteInfo.Inicio, selectedPaqueteInfo.Fin)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Eficiencia</label>
                  <p className="text-sm font-semibold">{selectedPaqueteInfo.Eficiencia}%</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Específica</label>
                  <p className="text-sm font-semibold">
                    {selectedPaqueteInfo.Especifica === "Alistamiento" ? "N/A" : selectedPaqueteInfo.Especifica}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Descripción</label>
                  <p className="text-sm font-semibold">
                    {selectedPaqueteInfo.Descripcion === "Alistamiento" ? "N/A" : selectedPaqueteInfo.Descripcion}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Tarifado</label>
                  <p className="text-sm font-semibold">{selectedPaqueteInfo.Tarifado || "N/A"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Min. Producción</label>
                  <p className="text-sm font-semibold">{selectedPaqueteInfo.MinProd} min</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Min. Trabajo</label>
                  <p className="text-sm font-semibold">{selectedPaqueteInfo.MinTrab} min</p>
                </div>
              </div>
              <div className="pt-2 border-t">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>
                    Inicio:{" "}
                    {new Date(selectedPaqueteInfo.Inicio).toLocaleTimeString("es-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <span>
                    Fin:{" "}
                    {new Date(selectedPaqueteInfo.Fin).toLocaleTimeString("es-ES", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}