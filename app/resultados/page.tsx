"use client"

import { useState, useEffect, useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BalanceLinea } from "@/components/resultados/balance-linea"
import { DiagramaGantt } from "@/components/resultados/diagrama-gantt"
import { MatrizOperadorEspecifica } from "@/components/resultados/matriz-operador-especifica"
import { TablaDatos } from "@/components/resultados/tabla-datos"
import { PaquetesTerminados } from "@/components/resultados/paquetes-terminados"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Home, ArrowLeft, TrendingUp, CalendarDays, ChevronDown, Check, Target, Menu } from "lucide-react"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { cn } from "@/lib/utils"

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
}

interface ExecutionInfo {
  executionId: string
  lineNumber: string
  efficiency: number
  username: string
  date: string
}

export default function ResultadosPage() {
  const [data, setData] = useState<ExecutionResult[]>([])
  const [executionInfo, setExecutionInfo] = useState<ExecutionInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>("")
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [additionalData, setAdditionalData] = useState<any>(null)

  // Estado global para el filtro de fecha
  //const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0])
  const [selectedDate, setSelectedDate] = useState<string>("")

  // Estados para información del usuario y línea
  const [eficienciaFromAPI, setEficienciaFromAPI] = useState<number | null>(null)
  const [lineNumber, setLineNumber] = useState<string>("")
  const [userName, setUserName] = useState<string>("Usuario")

  // Estado para controlar el menú móvil
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  

  // Función para detectar si es tiempo de Alistamiento
  const isAlistamiento = (item: ExecutionResult) => {
    return (
      item.Descripcion === "Alistamiento" &&
      item.Especifica === "Alistamiento" &&
      item.EstiloCliente === "Alistamiento" &&
      item.EstiloNettalco === "Alistamiento" &&
      item.Paquete === "Alistamiento"
    )
  }

  // Obtener fechas únicas disponibles en los datos
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(data.map((item) => new Date(item.Inicio).toISOString().split("T")[0]))).sort()
    return dates
  }, [data])

  // Obtener eficiencia y información del usuario
  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        // Obtener el ID de ejecución desde query params
        const queryParams = new URLSearchParams(window.location.search)
        const idEjecucion = queryParams.get("execution_id")
        const paramLineNumber = queryParams.get("line") || ""
        setLineNumber(paramLineNumber)

        // Obtener username del localStorage
        const storedUserName = typeof window !== "undefined" ? localStorage.getItem("username") || "Usuario" : "Usuario"
        setUserName(storedUserName)

        if (idEjecucion) {
          const response = await fetch(`http://128.0.17.6:4001/api/ejecuciones/${idEjecucion}/eficiencia`)
          if (response.ok) {
            const data = await response.json()
            setEficienciaFromAPI(data * 100) // Convertir a porcentaje
          }
        }
      } catch (error) {
        console.error("Error fetching user info:", error)
      }
    }

    if (availableDates.length > 0 && !selectedDate) {
      setSelectedDate(availableDates[0]) // Selecciona automáticamente la primera fecha disponible
    }

    fetchUserInfo()
  }, [availableDates, selectedDate])

  // Función para cargar datos desde el API usando execution_id
  const loadDataFromAPI = async (executionId: string) => {
    try {
      setLoading(true)
      setError("")

      console.log("Cargando datos para execution_id:", executionId)

      // NUEVO: Llamar al endpoint de datos adicionales PRIMERO
      const datosResponse = await fetch(`http://128.0.17.6:4001/api/ejecuciones/${executionId}/datos`)
      let datosAdicionales = null

      if (datosResponse.ok) {
        datosAdicionales = await datosResponse.json()
        console.log("Datos adicionales obtenidos:", datosAdicionales)
        setAdditionalData(datosAdicionales)
      } else {
        console.warn("No se pudieron obtener los datos adicionales")
      }

      // Primero obtener información de la ejecución desde el historial
      const executionsResponse = await fetch("http://128.0.17.6:4001/api/ejecuciones")
      let executionDetails = null

      if (executionsResponse.ok) {
        const executions = await executionsResponse.json()
        executionDetails = executions.find((exec: any) => exec.execution_id === executionId)
        console.log("Detalles de la ejecución encontrados:", executionDetails)
      }

      // Luego obtener los datos del Gantt
      const ganttResponse = await fetch(`http://128.0.17.6:4001/api/gantts/${executionId}`)

      if (!ganttResponse.ok) {
        throw new Error(`Error al obtener los datos: ${ganttResponse.status}`)
      }

      const ganttData = await ganttResponse.json()
      console.log("Datos del Gantt recibidos:", ganttData)

      if (!ganttData || !Array.isArray(ganttData) || ganttData.length === 0) {
        throw new Error("No se recibieron datos válidos de la ejecución")
      }

      // CORREGIDO: Filtrar solo registros realmente inválidos, MANTENER los Alistamientos
      const filteredData = ganttData.filter((item: ExecutionResult) => {
        // Solo excluir si NO tiene operador válido o fechas válidas
        return (
          item.Operador &&
          item.Operador.trim() !== "" &&
          item.OperadorID &&
          item.OperadorID.trim() !== "" &&
          item.Inicio &&
          item.Fin
        )
        // REMOVIDO: Los filtros que excluían registros con "Alistamiento" porque esos son Alistamientos válidos
      })

      console.log("Datos filtrados (incluyendo Alistamientos):", filteredData.length, "elementos")

      // Separar y contar Alistamientos vs tareas normales para debug
      const Alistamientos = filteredData.filter(isAlistamiento)
      const tareasNormales = filteredData.filter((item) => !isAlistamiento(item))

      console.log("Alistamientos encontrados:", Alistamientos.length)
      console.log("Tareas normales encontradas:", tareasNormales.length)
      console.log("Ejemplos de Alistamientos:", Alistamientos.slice(0, 3))

      setData(filteredData)

      console.log("aqui veamos que tiene executionDetails", executionDetails)

      // Establecer información de la ejecución
      if (executionDetails) {
        setExecutionInfo({
          executionId: executionDetails.execution_id,
          lineNumber: executionDetails.line,
          efficiency: executionDetails.operator_efficiency,
          username: executionDetails.username,
          date: executionDetails.date,
        })

        // Actualizar información del usuario
        setUserName(executionDetails.username || "Usuario")
        setLineNumber(executionDetails.line || "")
      } else {
        // Fallback si no se encuentra la información
        setExecutionInfo({
          executionId: executionId,
          lineNumber: "N/A",
          efficiency: 0,
          username: "N/A",
          date: new Date().toISOString(),
        })
      }
    } catch (error) {
      console.error("Error al cargar datos:", error)
      setError(error instanceof Error ? error.message : "Error al cargar los datos")
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al cargar los datos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Obtener execution_id de la URL
    const executionIdFromUrl = searchParams.get("execution_id")

    console.log("execution_id desde URL:", executionIdFromUrl)

    if (executionIdFromUrl) {
      // Si hay execution_id en la URL, cargar desde API
      loadDataFromAPI(executionIdFromUrl)
    }
  }, [searchParams, toast])

  const handleGoHome = () => {
    router.push("/")
  }

  const handleGoBack = () => {
    router.back()
  }

  const handleRefresh = () => {
    const executionIdFromUrl = searchParams.get("execution_id")
    loadDataFromAPI(executionIdFromUrl)
  }

  const handleExportData = () => {
    const exportData = {
      executionInfo,
      data,
    }
    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `resultados_ejecucion_${executionInfo?.executionId || "export"}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleGoToDashboard = () => {
    if (additionalData && additionalData.id) {
      router.push(`/dashboard?lineId=${additionalData.id}`)
    } else {
      toast({
        title: "Error",
        description: "No se pudo obtener el ID de línea para el dashboard",
        variant: "destructive",
      })
    }
  }

  // Formatear fecha para mostrar
  const formatDate = (dateString: string) => {
    const date = new Date(dateString + "T00:00:00")
    return date.toLocaleDateString("es-ES", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  // Datos sin Alistamientos para estadísticas (Balance de Línea, etc.)
  const dataSinAlistamientos = useMemo(() => {
    return data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return itemDate === selectedDate && !isAlistamiento(item)
    })
  }, [data, selectedDate])

  // Obtener información de línea y eficiencia desde el contexto global o props
  const globalEfficiency = eficienciaFromAPI !== null ? eficienciaFromAPI : 0

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg">Cargando resultados...</p>
        </div>
      </div>
    )
  }

  if (error || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen px-4">
        <div className="text-center max-w-md">
          <p className="text-lg mb-4 text-red-600">{error || "No hay datos de ejecución disponibles"}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button variant="outline" onClick={handleGoBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver
            </Button>
            <Button onClick={handleGoHome}>
              <Home className="mr-2 h-4 w-4" />
              Inicio
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Responsive */}
      <div className="bg-white shadow-sm border-b">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left side - Mobile responsive */}
            <div className="flex items-center gap-2 sm:gap-4">
              <Button variant="outline" size="sm" onClick={handleGoBack} className="flex-shrink-0 bg-transparent">
                <ArrowLeft className="h-4 w-4 sm:mr-2" />
                <span className="hidden sm:inline">Volver</span>
              </Button>
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">
                <span className="hidden sm:inline">Resultados de Ejecución</span>
                <span className="sm:hidden">Resultados</span>
              </h1>
            </div>

            {/* Right side - Mobile responsive */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGoToDashboard}
                className="hidden sm:flex bg-transparent"
              >
                <TrendingUp className="mr-2 h-4 w-4" />
                Dashboard
              </Button>
              <Button size="sm" onClick={handleGoHome} className="hidden sm:flex">
                <Home className="mr-2 h-4 w-4" />
                Inicio
              </Button>

              {/* Mobile menu button */}
              <div className="sm:hidden">
                <Popover open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Menu className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 p-2" align="end">
                    <div className="flex flex-col gap-2">
                      <Button variant="ghost" size="sm" onClick={handleGoToDashboard} className="justify-start">
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Dashboard
                      </Button>
                      <Button variant="ghost" size="sm" onClick={handleGoHome} className="justify-start">
                        <Home className="mr-2 h-4 w-4" />
                        Inicio
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {/* Header con información del usuario, línea y eficiencia - Responsive */}
        <div className="bg-gradient-to-r from-blue-600 via-blue-500 to-blue-400 text-white p-4 sm:p-6 rounded-lg shadow-lg mb-4 sm:mb-6">
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
              <div className="text-center sm:text-left">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold">Bienvenid@, {userName}</h2>
                <p className="text-blue-100 text-sm sm:text-base lg:text-lg">
                  Analicemos en detalle tu balance de línea
                </p>
              </div>

              {/* Métricas importantes - Responsive */}
              <div className="flex justify-center sm:justify-start items-center gap-4 sm:gap-6">
                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 sm:p-4 text-center flex-1 sm:flex-none">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Target className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="text-xs sm:text-sm font-medium">Línea</span>
                  </div>
                  <div className="text-xl sm:text-2xl lg:text-3xl font-bold">{lineNumber}</div>
                </div>

                <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3 sm:p-4 text-center flex-1 sm:flex-none">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="text-xs sm:text-sm font-medium">Eficiencia</span>
                  </div>
                  <div className="text-xl sm:text-2xl lg:text-3xl font-bold">{globalEfficiency.toFixed(1)}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filtro Global de Fecha - Responsive */}
        <Card className="shadow-md mb-4 sm:mb-6">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <CalendarDays className="h-4 w-4 sm:h-5 sm:w-5" />
              Filtro Global de Fecha
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="text-sm font-medium whitespace-nowrap">Fecha de Análisis:</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full sm:w-[200px] justify-between bg-transparent"
                      disabled={availableDates.length === 0}
                    >
                      {availableDates.length > 0 && selectedDate
                        ? new Date(selectedDate + "T00:00:00").toLocaleDateString("es-ES", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })
                        : "Cargando fechas..."}
                      <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-0">
                    <Command>
                      <CommandList>
                        <CommandInput placeholder="Buscar fecha..." />
                        <CommandEmpty>No se encontraron fechas.</CommandEmpty>
                        <CommandGroup>
                          {availableDates.map((date) => (
                            <CommandItem key={date} value={date} onSelect={() => setSelectedDate(date)}>
                              <Check
                                className={cn("mr-2 h-4 w-4", selectedDate === date ? "opacity-100" : "opacity-0")}
                              />
                              {new Date(date + "T00:00:00").toLocaleDateString("es-ES", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                              })}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Información de la fecha seleccionada - Responsive */}
              {selectedDate && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-blue-800 text-sm sm:text-base">{formatDate(selectedDate)}</span>
                  </div>
                  <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300 w-fit">
                    {dataSinAlistamientos.length} registros encontrados
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabs Responsivos */}
        <Tabs defaultValue="balance" className="w-full">
          {/* TabsList con scroll horizontal en móviles */}
          <div className="w-full overflow-x-auto">
            <TabsList className="grid w-full min-w-[600px] grid-cols-5 mb-4 sm:mb-6">
              <TabsTrigger value="balance" className="text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4">
                <span className="hidden md:inline">Balance de Línea</span>
                <span className="md:hidden">Balance</span>
              </TabsTrigger>
              <TabsTrigger value="gantt" className="text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4">
                <span className="hidden md:inline">Diagrama de Gantt</span>
                <span className="md:hidden">Gantt</span>
              </TabsTrigger>
              <TabsTrigger value="paquetes" className="text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4">
                <span className="hidden md:inline">Paquetes Terminados</span>
                <span className="md:hidden">Paquetes</span>
              </TabsTrigger>
              <TabsTrigger value="matriz" className="text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4">
                <span className="hidden md:inline">Matriz Op-Esp</span>
                <span className="md:hidden">Matriz</span>
              </TabsTrigger>
              <TabsTrigger value="tabla" className="text-xs sm:text-sm md:text-base px-2 sm:px-3 md:px-4">
                <span className="hidden md:inline">Tabla de Datos</span>
                <span className="md:hidden">Tabla</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="balance" className="mt-0">
            <BalanceLinea data={data} additionalData={additionalData} selectedDate={selectedDate} />
          </TabsContent>

          <TabsContent value="gantt" className="mt-0">
            <DiagramaGantt data={data} selectedDate={selectedDate} />
          </TabsContent>

          <TabsContent value="paquetes" className="mt-0">
            <PaquetesTerminados data={data} additionalData={additionalData} selectedDate={selectedDate} />
          </TabsContent>

          <TabsContent value="matriz" className="mt-0">
            <MatrizOperadorEspecifica data={data} additionalData={additionalData} selectedDate={selectedDate} />
          </TabsContent>

          <TabsContent value="tabla" className="mt-0">
            <TablaDatos data={data} additionalData={additionalData} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
