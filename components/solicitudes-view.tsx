"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertCircle,
  RefreshCw,
  Search,
  Calendar,
  User,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"

interface Solicitud {
  fecha: string
  id_datos: string
  id_solicitud: number
  id_tarifado: string
  linea: string
  revisado: number
  usuario: string
}

export function SolicitudesView() {
  // Ahora el estado `solicitudes` solo guarda las solicitudes pendientes
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [filteredSolicitudes, setFilteredSolicitudes] = useState<Solicitud[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [refreshing, setRefreshing] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  // Paginación
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 15
  const [totalPages, setTotalPages] = useState(1)

  // Estados para las estadísticas
  const [totalPendientes, setTotalPendientes] = useState(0)
  const [totalRevisadas, setTotalRevisadas] = useState(0)

  const loadSolicitudes = async () => {
    try {
      setError(null)
      const response = await fetch("http://128.0.17.6:4001/api/solicitudes")

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`)
      }

      const data: Solicitud[] = await response.json()

      // Contar solicitudes totales (pendientes y revisadas) para las estadísticas
      const pendientes = data.filter(s => s.revisado === 0)
      const revisadas = data.filter(s => s.revisado === 1)
      setTotalPendientes(pendientes.length)
      setTotalRevisadas(revisadas.length)
      
      // Filtrar para mostrar solo las solicitudes pendientes
      const pendientesSorted = [...pendientes].sort((a, b) => {
        const dateA = new Date(a.fecha).getTime()
        const dateB = new Date(b.fecha).getTime()
        return dateB - dateA // Orden descendente (más recientes primero)
      })

      setSolicitudes(pendientesSorted)
      setFilteredSolicitudes(pendientesSorted)
      setTotalPages(Math.ceil(pendientesSorted.length / itemsPerPage))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar las solicitudes")
      console.error("Error loading solicitudes:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadSolicitudes()
    setRefreshing(false)
  }

  useEffect(() => {
    loadSolicitudes()
  }, [])

  // Filtrar solicitudes basado en el término de búsqueda
  useEffect(() => {
    const filtered = solicitudes.filter(
      (solicitud) =>
        solicitud.usuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
        solicitud.linea.includes(searchTerm) ||
        solicitud.id_tarifado.includes(searchTerm) ||
        solicitud.id_solicitud.toString().includes(searchTerm),
    )
    setFilteredSolicitudes(filtered)
    setCurrentPage(1) // Reset to first page when searching
  }, [searchTerm, solicitudes])

  // Actualizar total de páginas cuando cambian las solicitudes filtradas
  useEffect(() => {
    setTotalPages(Math.ceil(filteredSolicitudes.length / itemsPerPage))
  }, [filteredSolicitudes])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date)
  }

  const getRevisadoBadge = (revisado: number) => {
    return revisado === 1 ? (
      <Badge variant="default" className="bg-green-500 text-base">
        Revisado
      </Badge>
    ) : (
      <Badge variant="secondary" className="text-base">
        Pendiente
      </Badge>
    )
  }

  const handleAction = (solicitud: Solicitud) => {
    // Construir la URL con los query parameters
    const queryParams = new URLSearchParams({
      idSolicitud: solicitud.id_solicitud.toString(),
      lineId: solicitud.id_datos,
      line: solicitud.linea,
      tarifado: solicitud.id_tarifado,
    })

    // Redirigir a la página del grafo con los query params
    router.push(`/grafo?${queryParams.toString()}`)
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
    return filteredSolicitudes.slice(startIndex, endIndex)
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header con búsqueda y refresh */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <Search className="h-5 w-5 text-gray-500" />
          <Input
            placeholder="Buscar por usuario, línea, tarifado o ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="text-base"
          />
        </div>
        <Button variant="outline" onClick={handleRefresh} disabled={refreshing} className="text-base">
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          Actualizar
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-500">Revisadas</p>
                <p className="text-3xl font-bold">{totalRevisadas}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-gray-500">Pendientes</p>
                <p className="text-3xl font-bold">{totalPendientes}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabla de solicitudes */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-base">ID Solicitud</TableHead>
              <TableHead className="text-base">Fecha</TableHead>
              <TableHead className="text-base">Usuario</TableHead>
              <TableHead className="text-base">Línea</TableHead>
              <TableHead className="text-base">Tarifado</TableHead>
              <TableHead className="text-base">Estado</TableHead>
              <TableHead className="text-base">ID Datos</TableHead>
              <TableHead className="text-base">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {getCurrentPageItems().length > 0 ? (
              getCurrentPageItems().map((solicitud) => (
                <TableRow key={solicitud.id_solicitud}>
                  <TableCell className="font-medium text-base">{solicitud.id_solicitud}</TableCell>
                  <TableCell className="text-base">{formatDate(solicitud.fecha)}</TableCell>
                  <TableCell className="text-base">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-500" />
                      {solicitud.usuario}
                    </div>
                  </TableCell>
                  <TableCell className="text-base">
                    <Badge variant="outline" className="text-base">
                      Línea {solicitud.linea}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-base">{solicitud.id_tarifado}</TableCell>
                  <TableCell>{getRevisadoBadge(solicitud.revisado)}</TableCell>
                  <TableCell className="text-sm text-gray-500 max-w-32 truncate">{solicitud.id_datos}</TableCell>
                  <TableCell>
                    <Button variant="outline" size="sm" onClick={() => handleAction(solicitud)} className="text-base">
                      <Settings className="h-4 w-4 mr-2" />
                      Resolver
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-base">
                  {searchTerm
                    ? "No se encontraron solicitudes que coincidan con la búsqueda"
                    : "No hay solicitudes pendientes"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Paginación */}
      {filteredSolicitudes.length > itemsPerPage && (
        <div className="flex items-center justify-between space-x-2 py-4">
          <div className="text-base text-muted-foreground">
            Página {currentPage} de {totalPages} • Mostrando {getCurrentPageItems().length} de{" "}
            {filteredSolicitudes.length} solicitudes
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