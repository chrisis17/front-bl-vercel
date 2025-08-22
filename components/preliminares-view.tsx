"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertCircle, RefreshCw, Search, Calendar, Sun, Moon, AlertTriangle, CheckCircle, Settings } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"

interface Preliminar {
  es_dia: number
  fecha: string
  hay_errores: boolean
  id_datos: string
  linea: string
}

export function PreliminaresView() {
  const [preliminares, setPreliminarres] = useState<Preliminar[]>([])
  const [filteredPreliminares, setFilteredPreliminares] = useState<Preliminar[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [refreshing, setRefreshing] = useState(false)
  const [selectedDate, setSelectedDate] = useState("")
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const [solucionandoId, setSolucionandoId] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()

  // Obtener fecha actual en formato YYYY-MM-DD
  const getCurrentDate = () => {
    const today = new Date()
    return today.toISOString().split("T")[0]
  }

  const loadPreliminares = async () => {
    try {
      setError(null)
      const response = await fetch("http://128.0.17.6:4001/api/datos/preliminares")

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()

      // Extraer fechas únicas para el dropdown
      const dates = [...new Set(data.map((item: Preliminar) => item.fecha.split(" ")[0]))].sort().reverse()
      setAvailableDates(dates)

      // Si no hay fecha seleccionada, usar la fecha actual o la más reciente
      if (!selectedDate) {
        const currentDate = getCurrentDate()
        const dateToSelect = dates.includes(currentDate) ? currentDate : dates[0]
        setSelectedDate(dateToSelect)
      }

      setPreliminarres(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar los datos preliminares")
      console.error("Error loading preliminares:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadPreliminares()
    setRefreshing(false)
  }

  useEffect(() => {
    loadPreliminares()
  }, [])

  // Filtrar preliminares basado en fecha seleccionada y término de búsqueda
  useEffect(() => {
    if (!selectedDate) return

    let filtered = preliminares.filter((item) => item.fecha.startsWith(selectedDate))

    if (searchTerm.trim()) {
      filtered = filtered.filter((item) => item.linea.includes(searchTerm.trim()))
    }

    // Ordenar por línea
    filtered.sort((a, b) => Number.parseInt(a.linea) - Number.parseInt(b.linea))

    setFilteredPreliminares(filtered)
  }, [searchTerm, preliminares, selectedDate])

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date)
  }

  const getErrorBadge = (hayErrores: boolean) => {
    return hayErrores ? (
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-red-500" />
        <Badge variant="destructive" className="bg-red-100 text-red-800 border-red-200">
          Con errores
        </Badge>
      </div>
    ) : (
      <div className="flex items-center gap-2">
        <CheckCircle className="h-4 w-4 text-green-500" />
        <Badge variant="default" className="bg-green-100 text-green-800 border-green-200">
          Sin errores
        </Badge>
      </div>
    )
  }

  const handleSolucionar = async (preliminar: Preliminar) => {
    setSolucionandoId(preliminar.id_datos)

    // Navegar solo con el ID, la página de destino hará la llamada al API
    router.push(`/solucionar-errores?id=${preliminar.id_datos}&linea=${preliminar.linea}&fecha=${preliminar.fecha}`)

    setSolucionandoId(null)
  }

  // Separar datos por es_dia
  const datosMañana = filteredPreliminares.filter((item) => item.es_dia === 1)
  const datosTarde = filteredPreliminares.filter((item) => item.es_dia === 0)

  const renderDataGroup = (datos: Preliminar[], title: string, icon: React.ReactNode) => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
        <Badge variant="outline" className="text-sm">
          {datos.length} registros
        </Badge>
      </div>

      {datos.length > 0 ? (
        <div className="space-y-3">
          {datos.map((item, index) => (
            <Card key={`${item.id_datos}-${index}`} className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{item.linea}</div>
                      <div className="text-xs text-gray-500">Línea</div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="text-sm text-gray-600 dark:text-gray-300">{formatTime(item.fecha)}</span>
                      </div>
                      {getErrorBadge(item.hay_errores)}
                    </div>
                  </div>

                  {item.hay_errores && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSolucionar(item)}
                      disabled={solucionandoId === item.id_datos}
                      className="text-orange-600 hover:text-orange-800 hover:bg-orange-50"
                    >
                      {solucionandoId === item.id_datos ? (
                        <>
                          <div className="animate-spin mr-2 h-4 w-4 border-t-2 border-b-2 border-orange-600 rounded-full"></div>
                          Cargando...
                        </>
                      ) : (
                        <>
                          <Settings className="h-4 w-4 mr-2" />
                          Solucionar
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <div className="text-base">
            {searchTerm
              ? "No se encontraron registros que coincidan con la búsqueda"
              : "No hay registros para este período"}
          </div>
        </div>
      )}
    </div>
  )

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
      {/* Header con controles */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          {/* Selector de fecha */}
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-gray-500" />
            <Select value={selectedDate} onValueChange={setSelectedDate}>
              <SelectTrigger className="w-48 text-base">
                <SelectValue placeholder="Seleccionar fecha" />
              </SelectTrigger>
              <SelectContent>
                {availableDates.map((date) => (
                  <SelectItem key={date} value={date}>
                    {date}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Buscador */}
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <Search className="h-5 w-5 text-gray-500" />
            <Input
              placeholder="Buscar por número de línea..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-base"
            />
          </div>
        </div>

        <Button variant="outline" onClick={handleRefresh} disabled={refreshing} className="text-base bg-transparent">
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-yellow-500" />
              <div>
                <p className="text-sm text-gray-500">Mañana</p>
                <p className="text-2xl font-bold">{datosMañana.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Moon className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-500">Tarde</p>
                <p className="text-2xl font-bold">{datosTarde.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-500">Sin errores</p>
                <p className="text-2xl font-bold">{filteredPreliminares.filter((item) => !item.hay_errores).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <p className="text-sm text-gray-500">Con errores</p>
                <p className="text-2xl font-bold">{filteredPreliminares.filter((item) => item.hay_errores).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vista dividida */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Datos de la mañana */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sun className="h-5 w-5 text-yellow-500" />
              Datos de la Mañana
            </CardTitle>
          </CardHeader>
          <CardContent>{renderDataGroup(datosMañana, "", <></>)}</CardContent>
        </Card>

        {/* Datos de la tarde */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Moon className="h-5 w-5 text-blue-500" />
              Datos de la Tarde
            </CardTitle>
          </CardHeader>
          <CardContent>{renderDataGroup(datosTarde, "", <></>)}</CardContent>
        </Card>
      </div>
    </div>
  )
}
