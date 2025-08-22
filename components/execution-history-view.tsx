"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useToast } from "@/components/ui/use-toast"
import {
  Eye,
  BarChart,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Search,
  RefreshCw,
  Database,
  CheckCircle,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"

// Tipo para las ejecuciones
type Execution = {
  date: string
  execution_id: string
  line: string
  max_generations: number
  operator_efficiency: number
  success: boolean // Agregar este campo
  user_desc: string
  username: string
  weight_leisure_time: string
  weight_sum_cmax_order: string
  weight_sum_minutes_produced: string
  weight_sum_minutes_produced_from_finished_packages: string
}

export function ExecutionHistoryView() {
  const [executions, setExecutions] = useState<Execution[]>([])
  const [filteredExecutions, setFilteredExecutions] = useState<Execution[]>([])
  const [isLoadingExecutions, setIsLoadingExecutions] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [loadingExecutionId, setLoadingExecutionId] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  // Paginación
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15
  const [totalPages, setTotalPages] = useState(1)

  // Cargar historial de ejecuciones
  const fetchExecutions = async () => {
    setIsLoadingExecutions(true)
    try {
      const response = await fetch("http://128.0.17.6:4001/api/ejecuciones")
      if (!response.ok) {
        throw new Error("Error al obtener el historial de ejecuciones")
      }
      const data = await response.json()

      // Ordenar por fecha, más recientes primero
      const sortedData = [...data].sort((a, b) => {
        const dateA = new Date(a.date).getTime()
        const dateB = new Date(b.date).getTime()
        return dateB - dateA // Orden descendente (más recientes primero)
      })

      setExecutions(sortedData)
      setFilteredExecutions(sortedData)
      setTotalPages(Math.ceil(sortedData.length / itemsPerPage))
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar el historial de ejecuciones",
        variant: "destructive",
      })
    } finally {
      setIsLoadingExecutions(false)
    }
  }

  useEffect(() => {
    fetchExecutions()
  }, [toast])

  // Filtrar ejecuciones basado en el término de búsqueda
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredExecutions(executions)
    } else {
      const filtered = executions.filter(
        (execution) =>
          execution.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
          execution.line.includes(searchTerm) ||
          execution.execution_id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      setFilteredExecutions(filtered)
    }
    setCurrentPage(1) // Reset to first page when searching
    setTotalPages(Math.ceil(filteredExecutions.length / itemsPerPage))
  }, [searchTerm, executions])

  // Actualizar total de páginas cuando cambian las ejecuciones filtradas
  useEffect(() => {
    setTotalPages(Math.ceil(filteredExecutions.length / itemsPerPage))
  }, [filteredExecutions])

  // Formatear fecha
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const day = date.getUTCDate().toString().padStart(2, "0")
      const month = (date.getUTCMonth() + 1).toString().padStart(2, "0")
      const year = date.getUTCFullYear()
      const hours = date.getUTCHours().toString().padStart(2, "0")
      const minutes = date.getUTCMinutes().toString().padStart(2, "0")
      const seconds = date.getUTCSeconds().toString().padStart(2, "0")
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`
    } catch (e) {
      return dateString
    }
  }

  // Formatear eficiencia
  const formatEfficiency = (value: number) => {
    return (value * 100).toFixed(2) + "%"
  }

  // Renderizar badge de estado de ejecución
  const getStatusBadge = (success: boolean) => {
    return success ? (
      <div className="flex items-center gap-2">
        <CheckCircle className="h-4 w-4 text-green-500" />
        <Badge variant="default" className="bg-green-100 text-green-800 border-green-200 hover:bg-green-100">
          Exitosa
        </Badge>
      </div>
    ) : (
      <div className="flex items-center gap-2">
        <XCircle className="h-4 w-4 text-red-500" />
        <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-200 hover:bg-red-100">
          Fallida
        </Badge>
      </div>
    )
  }

  // Ver detalles de una ejecución - SIMPLIFICADO: solo redirige con el ID
  const handleViewExecution = (execution: Execution) => {
    setLoadingExecutionId(execution.execution_id)

    toast({
      title: "Cargando resultados",
      description: "Redirigiendo a la página de resultados...",
    })

    // Redirigir directamente con el execution_id en la URL
    // La página de resultados se encargará de obtener los datos
    router.push(`/resultados?execution_id=${execution.execution_id}&line=${execution.line}`)
  }

  // Cambiar de página
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page)
    }
  }

  // Obtener elementos de la página actual
  const getCurrentPageItems = () => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredExecutions.slice(startIndex, endIndex)
  }

  // Manejar actualización
  const handleRefresh = () => {
    fetchExecutions()
  }

  return (
    <div className="space-y-6">
      {/* Header con búsqueda y refresh */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="h-5 w-5 text-gray-500" />
          <Input
            placeholder="Buscar por usuario, línea o ID de ejecución..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="text-base"
          />
        </div>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={isLoadingExecutions}
          className="text-base bg-transparent"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingExecutions ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      </div>

      {/* Tabla de ejecuciones */}
      <div className="overflow-x-auto">
        <Table>
          <TableCaption>
            {filteredExecutions.length > 0
              ? `Mostrando ${Math.min(itemsPerPage, getCurrentPageItems().length)} de ${filteredExecutions.length} ejecuciones`
              : "No hay ejecuciones registradas"}
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="text-base">Fecha</TableHead>
              <TableHead className="text-base">Línea</TableHead>
              <TableHead className="text-base">Usuario</TableHead>
              <TableHead className="text-base">Estado</TableHead>
              <TableHead className="text-base">Generaciones</TableHead>
              <TableHead className="text-base">Eficiencia</TableHead>
              <TableHead colSpan={3} className="text-center text-base">
                Pesos
              </TableHead>
              <TableHead className="text-right text-base">Acciones</TableHead>
            </TableRow>
            <TableRow>
              <TableHead colSpan={6}></TableHead>
              <TableHead className="whitespace-nowrap text-center text-sm font-medium">P-efic</TableHead>
              <TableHead className="whitespace-nowrap text-center text-sm font-medium">T-ocioso</TableHead>
              <TableHead className="whitespace-nowrap text-center text-sm font-medium">P-paq_term</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingExecutions ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8">
                  <div className="flex flex-col items-center justify-center">
                    <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-blue-500 rounded-full mb-2"></div>
                    <span className="text-gray-500 dark:text-gray-400 text-base">Cargando ejecuciones...</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : getCurrentPageItems().length > 0 ? (
              getCurrentPageItems().map((execution) => (
                <TableRow key={execution.execution_id}>
                  <TableCell className="font-medium text-base">
                    <div className="flex items-center">
                      <Clock className="mr-2 h-4 w-4 text-gray-500" />
                      {formatDate(execution.date)}
                    </div>
                  </TableCell>
                  <TableCell className="text-base">{execution.line}</TableCell>
                  <TableCell className="text-base">{execution.username}</TableCell>
                  <TableCell className="text-base">{getStatusBadge(execution.success)}</TableCell>
                  <TableCell className="text-base">
                    <div className="flex items-center">
                      <Layers className="mr-2 h-4 w-4 text-purple-500" />
                      {execution.max_generations.toLocaleString()}
                    </div>
                  </TableCell>
                  <TableCell className="text-base">
                    <div className="flex items-center">
                      <BarChart className="mr-2 h-4 w-4 text-blue-500" />
                      {formatEfficiency(execution.operator_efficiency)}
                    </div>
                  </TableCell>
                  {/* <TableCell className="text-center text-base">{execution.weight_sum_cmax_order}</TableCell> */}
                  <TableCell className="text-center text-base">{execution.weight_sum_minutes_produced}</TableCell>
                  <TableCell className="text-center text-base">{execution.weight_leisure_time}</TableCell>
                  <TableCell className="text-center text-base">
                    {execution.weight_sum_minutes_produced_from_finished_packages}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewExecution(execution)}
                      disabled={loadingExecutionId === execution.execution_id}
                      className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 text-base"
                    >
                      {loadingExecutionId === execution.execution_id ? (
                        <div className="flex items-center">
                          <div className="animate-spin mr-2 h-4 w-4 border-t-2 border-b-2 border-blue-600 rounded-full"></div>
                          Cargando...
                        </div>
                      ) : (
                        <div className="flex items-center">
                          <Eye className="mr-2 h-4 w-4" />
                          Ver
                        </div>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <Database className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <div className="text-base">
                    {searchTerm
                      ? "No se encontraron ejecuciones que coincidan con la búsqueda"
                      : "No hay ejecuciones registradas"}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Paginación */}
      {filteredExecutions.length > itemsPerPage && (
        <div className="flex items-center justify-between space-x-2 py-4">
          <div className="text-base text-muted-foreground">
            Página {currentPage} de {totalPages}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className="text-base"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Página anterior</span>
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageToShow = currentPage - 2 + i

              if (currentPage < 3) {
                pageToShow = i + 1
              }

              if (currentPage > totalPages - 2) {
                pageToShow = totalPages - 4 + i
              }

              if (pageToShow > 0 && pageToShow <= totalPages) {
                return (
                  <Button
                    key={pageToShow}
                    variant={currentPage === pageToShow ? "default" : "outline"}
                    size="sm"
                    onClick={() => goToPage(pageToShow)}
                    className={`text-base ${currentPage === pageToShow ? "bg-blue-600" : ""}`}
                  >
                    {pageToShow}
                  </Button>
                )
              }
              return null
            })}
            <Button
              variant="outline"
              size="sm"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="text-base"
            >
              <ChevronRight className="h-4 w-4" />
              <span className="sr-only">Página siguiente</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
