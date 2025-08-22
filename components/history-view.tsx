"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, AlertTriangle, CheckCircle, Trash2, RefreshCw, UserPlus, ChevronDown } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { getHistoryRecords, clearHistory, addHistoryRecord } from "@/lib/history-service"

// API base URLs actualizadas
const API_BASE = "http://128.0.17.6:4001"
const API_BASE_ESPECIFICAS = "http://128.0.17.6:4001"

export function HistoryView() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [filterTable, setFilterTable] = useState<string>("all")
  const [localLoading, setLocalLoading] = useState(false)
  const [historyData, setHistoryData] = useState([])
  const [redoingAction, setRedoingAction] = useState<string | null>(null)
  const { toast } = useToast()
  const { lineNumber, reloadData, data } = useData()

  // Paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage] = useState(10)
  const [lineId, setLineId] = useState<string | null>(null) 

  // Cargar datos de historial desde localStorage
  useEffect(() => {
    const loadHistoryData = () => {
      setLocalLoading(true)

      try {

        // recuperar el Id de linea desde query params
        const queryParams = new URLSearchParams(window.location.search)
        const paramLineId = queryParams.get("lineId")
        setLineId(paramLineId || "")

        // Obtener registros del historial desde localStorage
        const records = getHistoryRecords() || []

        // Convertir los timestamps a objetos Date
        const formattedRecords = records.map((record) => ({
          ...record,
          timestamp: new Date(record.timestamp),
        }))

        setHistoryData(formattedRecords)
      } catch (error) {
        console.error("Error al cargar el historial:", error)
        setHistoryData([]) // Establecer un array vacío en caso de error
        toast({
          title: "Error",
          description: "No se pudo cargar el historial de cambios",
          variant: "destructive",
        })
      } finally {
        setLocalLoading(false)
      }
    }

    loadHistoryData()

    // Escuchar eventos de actualización del historial
    const handleHistoryUpdate = () => loadHistoryData()
    window.addEventListener("history-updated", handleHistoryUpdate)

    return () => {
      window.removeEventListener("history-updated", handleHistoryUpdate)
    }
  }, [toast])

  // Filtrar datos basados en términos de búsqueda y filtros
  const filteredData = historyData.filter((record) => {
    // Filtrar por tipo de cambio
    if (filterType !== "all" && record.type !== filterType) {
      return false
    }

    // Filtrar por tabla
    if (filterTable !== "all" && record.table !== filterTable) {
      return false
    }

    // Filtrar por término de búsqueda
    return (
      record.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.recordId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      record.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.details && record.details.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  })

  // Ordenar por fecha (más reciente primero)
  const sortedData = [...filteredData].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())

  // Calcular paginación
  const totalPages = Math.ceil(sortedData.length / rowsPerPage)
  const indexOfLastRow = currentPage * rowsPerPage
  const indexOfFirstRow = indexOfLastRow - rowsPerPage
  const currentRows = sortedData.slice(indexOfFirstRow, indexOfLastRow)

  // Navegación de páginas
  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
  }

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1))
  }

  // Resetear a la primera página cuando cambian los filtros
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, filterType, filterTable])

  // Obtener tablas únicas para el filtro
  const uniqueTables = Array.from(new Set(historyData.map((record) => record.table)))

  // Función para renderizar el badge según el tipo de cambio
  const renderTypeBadge = (type) => {
    switch (type) {
      case "add":
        return <Badge className="bg-green-500 hover:bg-green-600">Agregado</Badge>
      case "delete":
        return <Badge className="bg-red-500 hover:bg-red-600">Eliminado</Badge>
      case "update":
        return <Badge className="bg-amber-500 hover:bg-amber-600">Modificado</Badge>
      case "recover":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Recuperado</Badge>
      default:
        return <Badge>Desconocido</Badge>
    }
  }

  // Función para formatear la fecha
  const formatDate = (date) => {
    return format(date, "dd MMM yyyy HH:mm", { locale: es })
  }

  // Función para exportar el historial a CSV
  const exportToCSV = () => {
    try {
      // Crear encabezados CSV
      const headers = ["Fecha", "Tipo", "Tabla", "ID", "Descripción", "Detalles", "Usuario"]

      // Convertir datos a filas CSV
      const rows = sortedData.map((record) => [
        formatDate(record.timestamp),
        record.type,
        record.table,
        record.recordId,
        record.description,
        record.details || "",
        record.user,
      ])

      // Combinar encabezados y filas
      const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n")

      // Crear blob y descargar
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.setAttribute("href", url)
      link.setAttribute("download", `historial_cambios_${format(new Date(), "yyyy-MM-dd")}.csv`)
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      toast({
        title: "Exportación exitosa",
        description: "El historial ha sido exportado a CSV correctamente",
        variant: "success",
      })
    } catch (error) {
      console.error("Error al exportar a CSV:", error)
      toast({
        title: "Error",
        description: "No se pudo exportar el historial a CSV",
        variant: "destructive",
      })
    }
  }

  // Función para limpiar el historial
  const handleClearHistory = () => {
    if (confirm("¿Está seguro que desea eliminar todo el historial? Esta acción no se puede deshacer.")) {
      clearHistory()
      toast({
        title: "Historial eliminado",
        description: "El historial ha sido eliminado correctamente",
        variant: "success",
      })
    }
  }

  // Función para extraer información de paquetes del detalle
  const extractPaquetesFromDetails = (details) => {
    if (!details) return []

    // Buscar si hay información sobre paquetes en los detalles
    const paquetesMatch = details.match(/en (\d+) paquetes/)
    if (paquetesMatch && paquetesMatch[1]) {
      // Si hay paquetes mencionados pero no tenemos los IDs específicos,
      // intentamos buscar en los datos actuales
      return []
    }

    return []
  }

  // Función para extraer variante del detalle
  const extractVarianteFromDetails = (details) => {
    if (!details) return null

    const varianteMatch = details.match(/con variante (\d+)/)
    if (varianteMatch && varianteMatch[1]) {
      return Number(varianteMatch[1])
    }

    return null
  }

  // Función para rehacer una acción del historial
  const handleRedoAction = async (record) => {
    try {
      setRedoingAction(record.id)

      // Extraer información necesaria del registro
      const { type, table, recordId, details } = record

      // Realizar la acción contraria según el tipo y la tabla
      switch (table) {
        case "operadores":
          if (type === "add") {
            // Si se agregó, ahora eliminamos
            const response = await fetch(`${API_BASE}/api/operarios/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: false }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "operadores",
              recordId,
              "Operario eliminado (rehecho)",
              `Se eliminó el operario ${recordId} que había sido agregado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado el operario ${recordId} que había sido agregado`,
              variant: "success",
            })
          } else if (type === "delete") {
            // Si se eliminó, ahora recuperamos
            const response = await fetch(`${API_BASE}/api/operarios/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: true }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "recover",
              "operadores",
              recordId,
              "Operario recuperado (rehecho)",
              `Se recuperó el operario ${recordId} que había sido eliminado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha recuperado el operario ${recordId} que había sido eliminado`,
              variant: "success",
            })
          } else if (type === "recover") {
            // Si se recuperó, ahora eliminamos
            const response = await fetch(`${API_BASE}/api/operarios/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: false }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "operadores",
              recordId,
              "Operario eliminado (rehecho)",
              `Se eliminó el operario ${recordId} que había sido recuperado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado el operario ${recordId} que había sido recuperado`,
              variant: "success",
            })
          }
          break

        case "especificas":
          if (type === "delete" || type === "recover") {
            // Buscar la específica en los datos para obtener el tarifado
            let tarifadoId = ""
            const specificActive = type === "delete" // true para recover, false para delete
            
            const specificData = data.ticket_especificas.find((te) => te.id_especifica === recordId)
            if (data && data.ticket_especificas) {
              if (specificData) {
                tarifadoId = specificData.id_tarifado || ""
              }
            }

            if (!tarifadoId) {
              throw new Error("No se pudo determinar el tarifado de la específica")
            }

            console.log("specificData", specificData)

            // Usar el nuevo endpoint para actualizar específicas
            const response = await fetch(
              `${API_BASE_ESPECIFICAS}/api/tickets/${lineId}/actualizar/${specificData.id_especifica}`,
              {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: specificActive }),
              },
            )

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              type === "delete" ? "recover" : "delete",
              "especificas",
              recordId,
              `Específica ${type === "recover" ? "eliminada" : "recuperada"} (rehecho)`,
              `Se volvió a ${type === "recover" ? "eliminar" : "recuperar"} la específica ${recordId}`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha vuelto a ${type === "recover" ? "eliminar" : "recuperar"} la específica ${recordId}`,
              variant: "success",
            })
          } else if (type === "update") {
            // Verificar si es un cambio de específica o de variante
            if (details?.includes("Se cambió la específica")) {
              // Para cambios de específica, necesitamos extraer los IDs del detalle
              const specificMatch = details?.match(/específica (\S+) (?:.*?) por (\S+)/)
              const tarifadoMatch = details?.match(/con tarifado (\S+)/)

              if (specificMatch && specificMatch[1] && specificMatch[2] && tarifadoMatch && tarifadoMatch[1]) {
                const oldSpecificId = specificMatch[1]
                const newSpecificId = specificMatch[2]
                const tarifadoId = tarifadoMatch[1]

                // Extraer variante y paquetes de los detalles
                const variante = extractVarianteFromDetails(details)
                const paquetes = extractPaquetesFromDetails(details)

                // Preparar el cuerpo de la solicitud
                const requestBody: any = {
                  id_especifica_nueva: oldSpecificId,
                }

                // Agregar variante si existe
                if (variante !== null) {
                  requestBody.variante = variante
                }

                console.log("requestBody", requestBody)

                // Invertir el cambio: cambiar de newSpecificId a oldSpecificId usando el nuevo endpoint
                const response = await fetch(
                  `${API_BASE_ESPECIFICAS}/api/especificas/cambiar/${newSpecificId}`,
                  {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(requestBody),
                  },
                )

                if (!response.ok) {
                  const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                  throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
                }

                // Registrar en el historial
                addHistoryRecord(
                  "update",
                  "especificas",
                  newSpecificId,
                  "Específica cambiada (rehecho)",
                  `Se volvió a cambiar la específica ${newSpecificId} por ${oldSpecificId}${
                    variante !== null ? ` con variante ${variante}` : ""
                  }${paquetes.length > 0 ? ` en ${paquetes.length} paquetes` : ""} con tarifado ${tarifadoId}`,
                )

                toast({
                  title: "Acción rehecha",
                  description: `Se ha vuelto a cambiar la específica ${newSpecificId} por ${oldSpecificId}`,
                  variant: "success",
                })
              }
            } else {
              // Para actualizaciones de variante, necesitamos extraer la variante del detalle
              const variantMatch = details?.match(/variante (\d+)/)
              if (variantMatch && variantMatch[1]) {
                // Aquí deberíamos obtener la variante anterior, pero como no tenemos esa información,
                // simplemente cambiamos a otra variante (por ejemplo, 0 si era otra, o 1 si era 0)
                const currentVariant = Number.parseInt(variantMatch[1])
                const newVariant = currentVariant === 0 ? 1 : 0

                // Buscar el tarifado de la específica
                let tarifadoId = ""
                if (data && data.ticket_especificas) {
                  const specificData = data.ticket_especificas.find((te) => te.id_especifica === recordId)
                  if (specificData) {
                    tarifadoId = specificData.id_tarifado || ""
                  }
                }

                if (!tarifadoId) {
                  throw new Error("No se pudo determinar el tarifado de la específica")
                }

                const response = await fetch(
                  `${API_BASE_ESPECIFICAS}/api/especificas/${lineId}/actualizar/${tarifadoId}/${recordId}`,
                  {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      activo: true,
                      variante: newVariant,
                    }),
                  },
                )

                if (!response.ok) {
                  const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                  throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
                }

                // Registrar en el historial
                addHistoryRecord(
                  "update",
                  "especificas",
                  recordId,
                  "Variante actualizada (rehecho)",
                  `Se cambió la variante de la específica ${recordId} de ${currentVariant} a ${newVariant}`,
                )

                toast({
                  title: "Acción rehecha",
                  description: `Se ha cambiado la variante de la específica ${recordId} de ${currentVariant} a ${newVariant}`,
                  variant: "success",
                })
              }
            }
          }
          break

        case "estilos_cliente":
          if (type === "delete") {
            // Si se eliminó, ahora recuperamos
            const response = await fetch(`${API_BASE}/api/estilos_cliente/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: true }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "recover",
              "estilos_cliente",
              recordId,
              "Estilo cliente recuperado (rehecho)",
              `Se recuperó el estilo cliente ${recordId} que había sido eliminado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha recuperado el estilo cliente ${recordId} que había sido eliminado`,
              variant: "success",
            })
          } else if (type === "recover") {
            // Si se recuperó, ahora eliminamos
            const response = await fetch(`${API_BASE}/api/estilos_cliente/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: false }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "estilos_cliente",
              recordId,
              "Estilo cliente eliminado (rehecho)",
              `Se eliminó el estilo cliente ${recordId} que había sido recuperado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado el estilo cliente ${recordId} que había sido recuperado`,
              variant: "success",
            })
          }
          break

        case "estilos_nettalco":
          if (type === "delete") {
            // Si se eliminó, ahora recuperamos
            const response = await fetch(`${API_BASE}/api/estilos_nettalco/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: true }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "recover",
              "estilos_nettalco",
              recordId,
              "Estilo Nettalco recuperado (rehecho)",
              `Se recuperó el estilo Nettalco ${recordId} que había sido eliminado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha recuperado el estilo Nettalco ${recordId} que había sido eliminado`,
              variant: "success",
            })
          } else if (type === "recover") {
            // Si se recuperó, ahora eliminamos
            const response = await fetch(`${API_BASE}/api/estilos_nettalco/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: false }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "estilos_nettalco",
              recordId,
              "Estilo Nettalco eliminado (rehecho)",
              `Se eliminó el estilo Nettalco ${recordId} que había sido recuperado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado el estilo Nettalco ${recordId} que había sido recuperado`,
              variant: "success",
            })
          }
          break

        case "paquetes":
          if (type === "delete") {
            // Si se eliminó, ahora recuperamos
            const response = await fetch(`${API_BASE}/api/paquetes/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: true }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "recover",
              "paquetes",
              recordId,
              "Paquete recuperado (rehecho)",
              `Se recuperó el paquete ${recordId} que había sido eliminado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha recuperado el paquete ${recordId} que había sido eliminado`,
              variant: "success",
            })
          } else if (type === "recover") {
            // Si se recuperó, ahora eliminamos
            const response = await fetch(`${API_BASE}/api/paquetes/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ activo: false }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "paquetes",
              recordId,
              "Paquete eliminado (rehecho)",
              `Se eliminó el paquete ${recordId} que había sido recuperado`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado el paquete ${recordId} que había sido recuperado`,
              variant: "success",
            })
          }
          break

        case "ordenes_costura":
          if (type === "delete") {
            // Si se eliminó, ahora recuperamos
            // Extraer la prioridad del detalle si está disponible, o usar 1 por defecto
            const priorityMatch = details?.match(/prioridad (\d+)/)
            const priority = priorityMatch && priorityMatch[1] ? Number.parseInt(priorityMatch[1]) : 1

            const response = await fetch(`${API_BASE}/api/ordenes_costura/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prioridad: priority,
                activo: true,
              }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "recover",
              "ordenes_costura",
              recordId,
              "Orden de costura recuperada (rehecho)",
              `Se recuperó la orden de costura ${recordId} que había sido eliminada`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha recuperado la orden de costura ${recordId} que había sido eliminada`,
              variant: "success",
            })
          } else if (type === "recover") {
            // Si se recuperó, ahora eliminamos
            const priorityMatch = details?.match(/prioridad (\d+)/)
            const priority = priorityMatch && priorityMatch[1] ? Number.parseInt(priorityMatch[1]) : 1

            const response = await fetch(`${API_BASE}/api/ordenes_costura/${lineId}/${recordId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                prioridad: priority,
                activo: false,
              }),
            })

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
              throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
            }

            // Registrar en el historial
            addHistoryRecord(
              "delete",
              "ordenes_costura",
              recordId,
              "Orden de costura eliminada (rehecho)",
              `Se eliminó la orden de costura ${recordId} que había sido recuperada`,
            )

            toast({
              title: "Acción rehecha",
              description: `Se ha eliminado la orden de costura ${recordId} que había sido recuperada`,
              variant: "success",
            })
          }
          break

        case "operador_especifica":
          // Para operador_especifica, el recordId suele tener el formato "operadorId-especificaId"
          if (recordId.includes("-")) {
            const [operadorId, especificaId, variant] = recordId.split("-")
            const especificaIdWithVariant = especificaId + '-' + variant

            if (type === "add") {
              // Si se agregó, ahora eliminamos
              const response = await fetch(
                `${API_BASE}/api/operador_especificas/${lineId}/${operadorId}/${especificaIdWithVariant}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    eficiencia: 0.8, // Valor por defecto
                    activo: false,
                  }),
                },
              )

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
              }

              // Registrar en el historial
              addHistoryRecord(
                "delete",
                "operador_especifica",
                recordId,
                "Relación operario-específica eliminada (rehecho)",
                `Se eliminó la relación operario-específica ${operadorId}-${especificaId} que había sido agregada`,
              )

              toast({
                title: "Acción rehecha",
                description: `Se ha eliminado la relación operario-específica ${operadorId}-${especificaId} que había sido agregada`,
                variant: "success",
              })
            } else if (type === "delete") {
              // Si se eliminó, ahora recuperamos
              const response = await fetch(
                `${API_BASE}/api/operador_especificas/${lineId}/${operadorId}/${especificaId}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    eficiencia: 0.8, // Valor por defecto
                    activo: true,
                  }),
                },
              )

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
              }

              // Registrar en el historial
              addHistoryRecord(
                "recover",
                "operador_especifica",
                recordId,
                "Relación operario-específica recuperada (rehecho)",
                `Se recuperó la relación operario-específica ${operadorId}-${especificaId} que había sido eliminada`,
              )

              toast({
                title: "Acción rehecha",
                description: `Se ha recuperado la relación operario-específica ${operadorId}-${especificaId} que había sido eliminada`,
                variant: "success",
              })
            } else if (type === "recover") {
              // Si se recuperó, ahora eliminamos
              const response = await fetch(
                `${API_BASE}/api/operador_especificas/${lineId}/${operadorId}/${especificaId}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    eficiencia: 0.8, // Valor por defecto
                    activo: false,
                  }),
                },
              )

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
              }

              // Registrar en el historial
              addHistoryRecord(
                "delete",
                "operador_especifica",
                recordId,
                "Relación operario-específica eliminada (rehecho)",
                `Se eliminó la relación operario-específica ${operadorId}-${especificaId} que había sido recuperada`,
              )

              toast({
                title: "Acción rehecha",
                description: `Se ha eliminado la relación operario-específica ${operadorId}-${especificaId} que había sido recuperada`,
                variant: "success",
              })
            } else if (type === "update") {
              // Para actualizaciones de eficiencia, necesitaríamos conocer el valor anterior
              // Como no tenemos esa información, simplemente establecemos un valor diferente
              // Extraer la eficiencia del detalle
              const efficiencyMatch = details?.match(/eficiencia a (\d+)%/)
              const efficiencyPercent = efficiencyMatch && efficiencyMatch[1] ? Number.parseInt(efficiencyMatch[1]) : 80
              // Cambiar a un valor diferente (por ejemplo, 100% si era otro valor, o 80% si era 100%)
              const newEfficiencyPercent = efficiencyPercent === 100 ? 80 : 100
              const newEfficiency = newEfficiencyPercent / 100

              const response = await fetch(
                `${API_BASE}/api/operador_especificas/${lineId}/${operadorId}/${especificaId}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    eficiencia: newEfficiency,
                    activo: true,
                  }),
                },
              )

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
              }

              // Registrar en el historial
              addHistoryRecord(
                "update",
                "operador_especifica",
                recordId,
                "Eficiencia actualizada (rehecho)",
                `Se cambió la eficiencia de la relación operario-específica ${operadorId}-${especificaId} de ${efficiencyPercent}% a ${newEfficiencyPercent}%`,
              )

              toast({
                title: "Acción rehecha",
                description: `Se ha cambiado la eficiencia de la relación operario-específica ${operadorId}-${especificaId} de ${efficiencyPercent}% a ${newEfficiencyPercent}%`,
                variant: "success",
              })
            }
          }
          break

        case "tickets":
          if (type === "update" && details?.includes("cambió la específica")) {
            // Para cambios de específica, necesitamos extraer los IDs del detalle
            const specificMatch = details?.match(/específica (\S+) por (\S+)/)
            if (specificMatch && specificMatch[1] && specificMatch[2]) {
              // Invertir el cambio: cambiar de newSpecificId a oldSpecificId
              const oldSpecificId = specificMatch[1]
              const newSpecificId = specificMatch[2]

              // Extraer variante y paquetes de los detalles
              const variante = extractVarianteFromDetails(details)
              const paquetes = extractPaquetesFromDetails(details)

              // Preparar el cuerpo de la solicitud
              const requestBody: any = {
                id_especifica: oldSpecificId,
              }

              const response = await fetch(
                `${API_BASE}/api/tickets/${lineId}/especificas/cambiar/${newSpecificId}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(requestBody),
                },
              )

              if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
                throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
              }

              // Registrar en el historial
              addHistoryRecord(
                "update",
                "tickets",
                `${newSpecificId}->${oldSpecificId}`,
                "Específica cambiada (rehecho)",
                `Se volvió a cambiar la específica ${newSpecificId} por ${oldSpecificId}`,
              )

              toast({
                title: "Acción rehecha",
                description: `Se ha vuelto a cambiar la específica ${newSpecificId} por ${oldSpecificId}`,
                variant: "success",
              })
            }
          }
          break

        default:
          toast({
            title: "No implementado",
            description: `La acción de rehacer para la tabla ${table} aún no está implementada`,
            variant: "warning",
          })
          break
      }

      // Actualizar errores después de rehacer la acción
      await fetch(`${API_BASE}/api/errores/${lineId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Ensure data is refreshed after any redo action
      const refreshResponse = await fetch(`http://128.0.17.6:4001/api/datos/${lineId}`)
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json()
        // localStorage.setItem("jsonData", JSON.stringify(refreshData))
      }

      // Recargar datos después de rehacer la acción
      await reloadData()
    } catch (error) {
      console.error("Error al rehacer la acción:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al rehacer la acción",
        variant: "destructive",
      })
    } finally {
      setRedoingAction(null)
    }
  }

  // Función para determinar si una acción puede ser rehecha
  const canRedoAction = (record) => {
    const { type, table } = record

    // Lista de combinaciones de tipo y tabla que pueden ser rehechas
    const redoableActions = [
      { type: "add", table: "operadores" },
      { type: "delete", table: "operadores" },
      { type: "recover", table: "operadores" },
      { type: "delete", table: "especificas" },
      { type: "recover", table: "especificas" },
      { type: "update", table: "especificas" },
      { type: "delete", table: "estilos_cliente" },
      { type: "recover", table: "estilos_cliente" },
      { type: "delete", table: "estilos_nettalco" },
      { type: "recover", table: "estilos_nettalco" },
      { type: "delete", table: "paquetes" },
      { type: "recover", table: "paquetes" },
      { type: "delete", table: "ordenes_costura" },
      { type: "recover", table: "ordenes_costura" },
      { type: "add", table: "operador_especifica" },
      { type: "delete", table: "operador_especifica" },
      { type: "recover", table: "operador_especifica" },
      { type: "update", table: "operador_especifica" },
      { type: "update", table: "tickets" },
    ]

    return redoableActions.some((action) => action.type === type && action.table === table)
  }

  if (localLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-2"></div>
          <p>Cargando historial...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Barra de búsqueda y filtros */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-gray-500" />
          <Input
            placeholder="Buscar en historial..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* Filtro por tipo de cambio */}
          <div className="flex items-center gap-2">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                <SelectItem value="add">Agregados</SelectItem>
                <SelectItem value="delete">Eliminados</SelectItem>
                <SelectItem value="update">Modificados</SelectItem>
                <SelectItem value="recover">Recuperados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por tabla */}
          <div className="flex items-center gap-2">
            <Select value={filterTable} onValueChange={setFilterTable}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filtrar por tabla" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las tablas</SelectItem>
                {uniqueTables.map((table) => (
                  <SelectItem key={table} value={table}>
                    {table}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Botones de exportar y limpiar */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={exportToCSV}
              className="flex items-center gap-1"
              disabled={sortedData.length === 0}
            >
              <span>Exportar CSV</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearHistory}
              className="flex items-center gap-1 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              disabled={historyData.length === 0}
            >
              <Trash2 className="h-4 w-4" />
              <span>Limpiar</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Título de la vista de historial */}
      <div className="text-xl font-bold mb-4 text-center">Historial de Cambios</div>

      {/* Lista de registros de historial */}
      {currentRows.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No se encontraron registros en el historial.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4">
            {currentRows.map((record) => {
              // Determinar el icono según el tipo de cambio
              let Icon = AlertTriangle
              let iconColor = "text-gray-500"

              switch (record.type) {
                case "add":
                  Icon = UserPlus
                  iconColor = "text-green-500"
                  break
                case "delete":
                  Icon = Trash2
                  iconColor = "text-red-500"
                  break
                case "update":
                  Icon = RefreshCw
                  iconColor = "text-amber-500"
                  break
                case "recover":
                  Icon = CheckCircle
                  iconColor = "text-blue-500"
                  break
              }

              // Verificar si la acción puede ser rehecha
              const canRedo = canRedoAction(record)

              return (
                <Card key={record.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      {/* Icono del tipo de cambio */}
                      <div className={`mt-1 ${iconColor}`}>
                        <Icon className="h-5 w-5" />
                      </div>

                      {/* Contenido principal */}
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{record.description}</span>
                            {renderTypeBadge(record.type)}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <span>{formatDate(record.timestamp)}</span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="font-medium">Tabla:</span> <Badge variant="outline">{record.table}</Badge>
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">ID:</span> {record.recordId}
                          </div>
                          {record.details && (
                            <div className="text-sm">
                              <span className="font-medium">Detalles:</span> {record.details}
                            </div>
                          )}
                          <div className="text-sm text-gray-500">
                            <span className="font-medium">Usuario:</span> {record.user}
                          </div>

                          {/* Botón de rehacer acción */}
                          {canRedo && (
                            <div className="mt-3">
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex items-center gap-1 bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100 hover:text-purple-700"
                                onClick={() => handleRedoAction(record)}
                                disabled={redoingAction === record.id}
                              >
                                {redoingAction === record.id ? (
                                  <>
                                    <div className="animate-spin h-4 w-4 border-2 border-purple-600 border-t-transparent rounded-full mr-1"></div>
                                    <span>Rehaciendo...</span>
                                  </>
                                ) : (
                                  <>
                                    <RefreshCw className="h-4 w-4" />
                                    <span>Rehacer acción</span>
                                  </>
                                )}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Paginación */}
          {sortedData.length > rowsPerPage && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-500">
                Mostrando {indexOfFirstRow + 1}-{Math.min(indexOfLastRow, sortedData.length)} de {sortedData.length}{" "}
                registros
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1"
                >
                  <ChevronDown className="h-4 w-4 rotate-90" />
                  <span>Anterior</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-1"
                >
                  <span>Siguiente</span>
                  <ChevronDown className="h-4 w-4 -rotate-90" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
