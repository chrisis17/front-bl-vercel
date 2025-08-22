"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ChevronDown, Search, AlertCircle, Trash2, Edit, RefreshCw, Plus, Check, X } from "lucide-react"
import { useTableContext } from "@/components/table-context"
import { useToast } from "@/components/ui/use-toast"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { apiService } from "@/lib/api-service"
import { ChangeVariantDialog } from "@/components/dialogs/change-variant-dialog"
import { useData } from "@/lib/data-context"
import { AddOperatorDialog } from "@/components/dialogs/add-operator-dialog"
import { AddOperatorSpecificDialog } from "@/components/dialogs/add-operator-specific-dialog"
import { ChangeSpecificDialog } from "@/components/dialogs/change-specific-dialog"
import { DeleteSpecificTicketsDialog } from "@/components/dialogs/delete-specific-tickets-dialog"
import { RecoverSpecificDialog } from "@/components/dialogs/recover-specific-dialog"
import { useHistory } from "@/lib/history-context"

// Color mapping dictionary
const coloresHex = {
    'SEA STRIPE': '#1E90FF',
    'BLUEY ON C': '#00BFFF',
    'CLAS RED V': '#FF0000',
    'ENGLISH NA': '#014B7C',
    'CLAS GRE S': '#808080',
    'SILVRBRCHF': '#C0C0C0',
    'SLCLTH/CLS': '#708090',
    'DARKBLACK/': '#000000',
    'NVY BIRDSE': '#000080',
    'IV RI B ST': '#F5F5DC',
    'RNGLYBLMLT': '#FFD700',
    'CINZA MEDI': '#A9A9A9',
    'MARINHO': '#000080',
    'DE NA B ST': '#1E90FF',
    'MIDNIGHTBL': '#191970',
    'MARTINE ST': '#8B0000',
    'GRINCH MUL': '#00FF00',
    'SNP/JN-MUL': '#FFA500',
    'TANK': '#808000',
    'FARINE': '#F5F5DC',
    'RESE/BLANC': '#FFFFFF',
    'BLANC': '#FFFFFF',
    'BORDEAUX': '#800020',
    'NOIR': '#000000',
    'RUISSEAU': '#4682B4',
    'NATUREL': '#F5F5DC',
    'MARINE': '#000080',
    'VIENNOIS': '#D2B48C',
    'NIDUS': '#F0E68C',
    'FLAMANT': '#FFC0CB',
    'NOIR/BLANC': '#000000',
    'TURQUIN': '#40E0D0',
    'MACHE': '#556B2F',
    'PIEUVRE CH': '#800080',
    'ROUGE': '#FF0000',
    'BONNIE': '#FF69B4',
    'ECLIPS JCH': '#4B0082',
    'GITANE': '#708090',
    'LACST SESA': '#00FFFF',
    'BLACK': '#000000',
    'SEAGREENMS': '#2E8B57',
    'ORANGEMAIN': '#FFA500',
    'CSTLAQUADS': '#00CED1',
    'CROCUSWAND': '#9370DB',
    'MSSOLIVEBE': '#6B8E23',
    'VAPORE/MAR': '#4682B4',
    'COCCINE/MA': '#FF6347',
    'VERT': '#008000',
    'LAKE/CREAM': '#F0F8FF',
    'SHADE TEAL': '#008080',
    'SEA GREEN': '#2E8B57',
    'DPSTBWN HT': '#A0522D',
    'CLASSICNAV': '#000080',
    'BLUE-GRNS': '#0D98BA',
    'MRN/FRN': '#800000',
    'BLANC/VERT': '#FFFFFF',
    'THYM/FARIN': '#F5F5DC',
    'DUSTY TEAL': '#5F9EA0',
    'FRASIER BL': '#1E90FF',
    'CLASSIC RE': '#FF0000',
    'SLVRBRCHHT': '#C0C0C0',
    'DPBLHTHR': '#00008B',
    'PINEGRNHTH': '#01796F',
    'CARB NVY H': '#000080',
    'FDBLCKHTH': '#000000',
    'CLASSIC GR': '#808080',
    'BLNC/PNRM': '#FFFFFF',
    'MUTED PLUM': '#6A5ACD',
    'CREAM': '#FFFDD0',
    'ABIMES': '#00008B',
    'PARISIAN G': '#50C878',
    'FAR/CRO/RU': '#F5F5DC',
    'CIN/BLO/LA': '#A9A9A9',
    'WHITE': '#FFFFFF',
    'WARM STRIP': '#FF8C00',
    'DPRSWDSCTD': '#8B4513',
    'DRKTWLGHBL': '#483D8B',
    'BUTTER': '#FDFF00',
    'LAKE': '#ADD8E6',
    'DRKTWLLGHT': '#483D8B',
    'RAVEN BLUE': '#4169E1',
    'LAPIS TEAL': '#008080',
    'NATURALVIS': '#F5F5DC',
    'PKPURPLEHK': '#9370DB',
    'PANORAMA': '#87CEEB',
    'PHOENIX': '#FF4500',
    'LAPONIE': '#E6E6FA',
    'DARK PLUM': '#8B008B',
    'ENGLISH NS': '#014B7C',
    'SUGAR PLUM': '#DDA0DD',
    'LT GRY HTH': '#D3D3D3',
    'BURGUNDY I': '#800020',
    'LARKSPUR': '#CCCCFF',
    'SNP/HYD/LP': '#9370DB',
    'SINOPLE': '#008000',
    'GOIABA MED': '#CD853F',
    'MARROM ESC': '#800000',
    'VERDE AGUA': '#7FFFD4',
    'LAVANDA ME': '#E6E6FA',
    'THYM': '#F5F5DC',
    'ARGENT CHI': '#C0C0C0',
    'ENGLISH RO': '#FF0000',
    'HYDRANGEA': '#C8A2C8',
    'RDCHSTNTFI': '#B22222',
    'ORA': '#FFA500',
    'DEEPBLUESN': '#00008B',
    'ALPNASTRMG': '#1E90FF',
    'RSTCPRP/CB': '#9370DB',
    'RUSTIC PRP': '#800080',
    'TFF HTHR': '#D2B48C',
    'FROZEN ELS': '#B0E0E6',
    'VAPOREUX': '#F0FFFF',
    'JAUNE': '#FFFF00',
    'ALPINES CH': '#1E90FF',
    'CAVALIERE': '#800000',
    'MARN/PORTO': '#800020',
    'ARGENTCH': '#C0C0C0',
    'RVNBLU/WHI': '#4169E1',
    'ABYSSE': '#00008B',
    'APHYLLA': '#008080',
    'DARK BLACK': '#000000',
    'AMBRORNGS': '#FF8C00',
    'FUSHIA': '#FF00FF',
    'LAST BLOSS': '#FFB6C1',
    'MIAMI': '#00FFFF',
    'ROYAL PLUM': '#8B008B',
    'DP TURQUOI': '#40E0D0',
    'FARIN/TAN': '#F5F5DC',
    'BLEU FRANC': '#318CE7',
    'DEEP WINE': '#722F37',
    'TSTDCNTHTH': '#D2B48C',
    'DPSTGRNFRI': '#006400',
    'CLSCNVMLTS': '#000080',
    'FGGY BL HT': '#B0E0E6',
    'INDG HTHR': '#4B0082'
}

export function DataTable() {
  const [searchTerm, setSearchTerm] = useState("")
  const { selectedTable } = useTableContext()
  const [tableData, setTableData] = useState([])
  const [sortField, setSortField] = useState(null)
  const [sortDirection, setSortDirection] = useState("asc")
  const [showInactive, setShowInactive] = useState(false)
  const [localLoading, setLocalLoading] = useState(false)
  const { toast } = useToast()
  const { addHistoryRecord } = useHistory()
  const [changeVariantDialogOpen, setChangeVariantDialogOpen] = useState(false)
  const [addOperatorDialogOpen, setAddOperatorDialogOpen] = useState(false)
  const [addOperatorSpecificDialogOpen, setAddOperatorSpecificDialogOpen] = useState(false)
  const [changeSpecificDialogOpen, setChangeSpecificDialogOpen] = useState(false)
  const [deleteSpecificTicketsDialogOpen, setDeleteSpecificTicketsDialogOpen] = useState(false)
  const [recoverSpecificDialogOpen, setRecoverSpecificDialogOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)
  const [editingEfficiency, setEditingEfficiency] = useState("")
  const [editingPriority, setEditingPriority] = useState("")
  const [selectedRecordId, setSelectedRecordId] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage] = useState(10)
  const [lineId, setLineId] = useState<string | null>(null)
  const { data, loading, lineNumber, reloadData } = useData()
  const [totalActiveMinutes, setTotalActiveMinutes] = useState(0)
  const [totalMinutes, setTotalMinutes] = useState(0)
  const [totalOperators, setTotalOperators] = useState(0)

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const storedLineId = queryParams.get("lineId")
    setLineId(storedLineId)

    if (!selectedTable || !data) {
      setTableData([])
      return
    }

    const rawTableData = data[selectedTable]
    if (!rawTableData) {
      setTableData([])
      return
    }

    let processedData = []
    if (Array.isArray(rawTableData)) {
      processedData = rawTableData.map((item) => ({ ...item }))
    } else if (typeof rawTableData === "object" && rawTableData !== null) {
      processedData = Object.entries(rawTableData).map(([key, value]) => {
        if (typeof value === "object" && value !== null) {
          return { id: key, ...value }
        }
        return { id: key, value }
      })
    }

    setTableData(processedData)

    // Calculate total minutes produced from ordenes_costura
    const ordenesCosturaData = data["ordenes_costura"]
    if (ordenesCosturaData) {
      let ordenesProcessedData = []
      if (Array.isArray(ordenesCosturaData)) {
        ordenesProcessedData = ordenesCosturaData.map((item) => ({ ...item }))
      } else if (typeof ordenesCosturaData === "object" && ordenesCosturaData !== null) {
        ordenesProcessedData = Object.entries(ordenesCosturaData).map(([key, value]) => {
          if (typeof value === "object" && value !== null) {
            return { id: key, ...value }
          }
          return { id: key, value }
        })
      }
      const activeMinutes = ordenesProcessedData
        .filter((item) => item.active !== undefined ? item.active : item.activo)
        .reduce((sum, item) => sum + (Number(item.min_prod) || 0), 0)
      const allMinutes = ordenesProcessedData
        .reduce((sum, item) => sum + (Number(item.min_prod) || 0), 0)
      setTotalActiveMinutes(activeMinutes)
      setTotalMinutes(allMinutes)
    } else {
      setTotalActiveMinutes(0)
      setTotalMinutes(0)
    }

    // Calculate total operators from operadores table
    const operadoresData = data["operadores"]
    if (operadoresData) {
      const totalOps = Array.isArray(operadoresData)
        ? operadoresData.length
        : Object.keys(operadoresData).length
      setTotalOperators(totalOps)
    } else {
      setTotalOperators(0)
    }

    // Set default sorting for ordenes_costura
    if (selectedTable === "ordenes_costura") {
      setSortField("min_prod")
      setSortDirection("desc")
    } else {
      setSortField(null)
      setSortDirection("asc")
    }
  }, [selectedTable, data])

  const allKeys =
    tableData.length > 0 ? Object.keys(tableData[0]).filter((key) => key !== "activo" && key !== "active") : []

  const getDisplayColumns = () => {
    if (selectedTable === "tickets") {
      const columnOrder = [
        { key: "ORDEN_COSTURA", display: "ORDEN COSTURA" },
        { key: "PAQUETE", display: "PAQ" },
        { key: "ESPECIFICA", display: <>ESPECIFICA<br />VARIANTE</>  },
        { key: "DESCRIPCION", display: "DESCRIPCION" },
        { key: "ESTILO_NETTALCO", display: <>ESTILO<br />NETTALCO</> },
        { key: "ESTILO_CLIENTE", display: <>ESTILO<br />CLIENTE</> },
        { key: "TARIFADO", display: "TARIFADO" },
        { key: "FECHA_DESPACHO", display: <>FECHA<br />DESPACHO</> },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "operador_especifica") {
      const columnOrder = [
        { key: "id_operador", display: "OPERADOR" },
        { key: "nombre", display: "NOMBRE" },
        { key: "id_especifica", display: <>ESPECIFICA<br />VARIANTE</>  },
        { key: "descripcion", display: "DESCRIPCION" },
        { key: "eficiencia", display: "EFICIENCIA" },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "especificas") {
      const columnOrder = [
        { key: "id_especifica", display: "ESP VAR" },
        { key: "descripcion", display: "DESCRIPCION" },
        { key: "tiempo_estandar", display: "TIEMPO ESTANDAR" },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "operadores") {
      const columnOrder = [
        { key: "id_operador", display: "OPERADOR" },
        { key: "nombre", display: "NOMBRE" },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "estilos_cliente") {
      const columnOrder = [
        { key: "id_estilo_cliente", display: "ESTILO CLIENTE" },
        { key: "cliente", display: "CLIENTE" },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "estilos_nettalco") {
      const columnOrder = [
        { key: "id_estilo_nettalco", display: <>ESTILO<br />NETTALCO</>  },
        { key: "id_estilo_cliente", display: <>ESTILO<br />CLIENTE</>  },
        { key: "cliente", display: "CLIENTE" },
        { key: "id_tarifado", display: "TARIFADO" },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "ordenes_costura") {
      const columnOrder = [
        { key: "id_orden_costura", display: "ORDEN COSTURA" },
        { key: "color", display: "COLOR" },
        { key: "prioridad", display: "PRIORIDAD" },
        { key: "fecha_despacho", display: <>FECHA<br />DESPACHO</>  },
        { key: "id_estilo_cliente", display: <>ESTILO<br />CLIENTE</>  },
        { key: "id_estilo_nettalco", display: <>ESTILO<br />NETTALCO</>  },
        { key: "min_prod", display: <>MINUTOS<br />PRODUCIDOS</>  },
        { key: "numero_prendas", display: <>NUMERO<br />PRENDAS</>  },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "paquetes") {
      const columnOrder = [
        { key: "prioridad", display: "PRIORIDAD" },
        { key: "id_paquete", display: "PAQUETE" },
        { key: "id_orden_costura", display: "ORDEN COSTURA" },
        { key: "id_tarifado", display: "TARIFADO" },
        { key: "color", display: "COLOR" },
        { key: "numero_prendas", display: "PRENDAS" },
        { key: "fecha_despacho", display: <>FECHA<br />DESPACHO</> },
      ]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    } else if (selectedTable === "tarifados") {
      const columnOrder = [{ key: "id_tarifado", display: "TARIFADO" }]
      return columnOrder.filter((col) => allKeys.includes(col.key))
    }
    return allKeys.map((key) => ({ key, display: key }))
  }

  const displayColumns = getDisplayColumns()

  const filteredData = tableData.filter((item) => {
    const isActive = item.active !== undefined ? item.active : item.activo
    if (!showInactive && isActive === false) {
      return false
    }
    return Object.values(item).some(
      (value) => value && value.toString().toLowerCase().includes(searchTerm.toLowerCase()),
    )
  })

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortField) return 0
    const aValue = a[sortField]
    const bValue = b[sortField]
    if (typeof aValue === "number" && typeof bValue === "number") {
      return sortDirection === "asc" ? aValue - bValue : bValue - aValue
    }
    const aString = String(aValue || "").toLowerCase()
    const bString = String(bValue || "").toLowerCase()
    return sortDirection === "asc" ? aString.localeCompare(bString) : bString.localeCompare(aString)
  })

  const totalPages = Math.ceil(sortedData.length / rowsPerPage)
  const indexOfLastRow = currentPage * rowsPerPage
  const indexOfFirstRow = indexOfLastRow - rowsPerPage
  const currentRows = sortedData.slice(indexOfFirstRow, indexOfLastRow)

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
  }

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1))
  }

  useEffect(() => {
    setCurrentPage(1)
  }, [selectedTable, searchTerm, showInactive])

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const handleDelete = async (row) => {
    try {
      setLocalLoading(true)
      switch (selectedTable) {
        case "estilos_cliente":
          await apiService.estilosCliente.update(lineId, row.id, false)
          break
        case "estilos_nettalco":
          await apiService.estilosNettalco.update(lineId, row.id, false)
          break
        case "operadores":
          await apiService.operarios.update(lineId, row.id, false)
          break
        case "paquetes":
          if (row.id_paquete) {
            await apiService.paquetes.update(lineId, row.id_paquete, false, row.prioridad)
          } else {
            throw new Error("Datos de paquete incompletos")
          }
          break
        case "ordenes_costura":
          const priority = row?.prioridad || 1
          await apiService.ordenesCostura.update(lineId, row.id, priority, false)
          break
        case "operador_especifica":
          if (row.id_operador && row.id_especifica) {
            await apiService.operariosEspecificos.update(
              lineId,
              row.id_operador,
              row.id_especifica,
              row.eficiencia,
              false,
            )
          } else {
            throw new Error("Datos de operador-específica incompletos")
          }
          break
        case "especificas":
          let tarifadoId = ""
          if (data && data.ticket_especificas) {
            const specificData = data.ticket_especificas.find((te) => te.id_especifica === row.id)
            if (specificData) {
              tarifadoId = specificData.id_tarifado || ""
            }
          }
          if (!tarifadoId) {
            throw new Error("No se pudo determinar el tarifado de la específica")
          }
          await fetch(`http://128.0.17.6:4001/api/especificas/${lineId}/actualizar/${tarifadoId}/${row.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activo: false }),
          })
          break
        case "tickets":
          await fetch(`http://128.0.17.6:4001/api/tickets/${lineId}/ticket/${row.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activo: false }),
          })
          await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          })
          break
        default:
          throw new Error(`No se puede eliminar registros de la tabla ${selectedTable}`)
      }
      toast({
        title: "Registro desactivado",
        description: `El registro ha sido marcado como inactivo.`,
        variant: "destructive",
      })
      await reloadData()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al actualizar el estado del registro",
        variant: "destructive",
      })
    } finally {
      setLocalLoading(false)
    }
  }

  const handleRecover = async (row) => {
    try {
      setLocalLoading(true)
      switch (selectedTable) {
        case "estilos_cliente":
          await apiService.estilosCliente.update(lineId, row.id, true)
          break
        case "estilos_nettalco":
          await apiService.estilosNettalco.update(lineId, row.id, true)
          break
        case "tickets":
          await fetch(`http://128.0.17.6:4001/api/tickets/${lineId}/ticket/${row.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activo: true }),
          })
          await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          })
          break
        case "operadores":
          await apiService.operarios.update(lineId, row.id, true)
          break
        case "paquetes":
          if (row.id_paquete) {
            await apiService.paquetes.update(lineId, row.id_paquete, true, row.prioridad)
          } else {
            throw new Error("Datos de paquete incompletos")
          }
          break
        case "ordenes_costura":
          const priority = row?.prioridad || 1
          await apiService.ordenesCostura.update(lineId, row.id, priority, true)
          break
        case "operador_especifica":
          if (row.id_operador && row.id_especifica) {
            await apiService.operariosEspecificos.update(
              lineId,
              row.id_operador,
              row.id_especifica,
              row.eficiencia,
              true,
            )
          } else {
            throw new Error("Datos de operador-específica incompletos")
          }
          break
        case "especificas":
          let tarifadoId = ""
          if (data && data.ticket_especificas) {
            const specificData = data.ticket_especificas.find((te) => te.id_especifica === row.id)
            if (specificData) {
              tarifadoId = specificData.id_tarifado || ""
            }
          }
          if (!tarifadoId) {
            throw new Error("No se pudo determinar el tarifado de la específica")
          }
          await fetch(`http://128.0.17.6:4001/api/especificas/${lineId}/actualizar/${tarifadoId}/${row.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ activo: true }),
          })
          break
        default:
          throw new Error(`No se puede recuperar registros de la tabla ${selectedTable}`)
      }
      toast({
        title: "Registro recuperado",
        description: `El registro ha sido reactivado.`,
        variant: "success",
      })
      await reloadData()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al recuperar el registro",
        variant: "destructive",
      })
    } finally {
      setLocalLoading(false)
    }
  }

  const handleEdit = async (row) => {
    if (selectedTable === "operador_especifica") {
      const uniqueRowId = `${row.id_operador}-${row.id_especifica}`
      setEditingRow(uniqueRowId)
      const efficiencyPercent = Math.round(row.eficiencia * 100).toString()
      setEditingEfficiency(efficiencyPercent)
    } else if (selectedTable === "paquetes") {
      setEditingRow(row.id_paquete)
      setEditingPriority(row.prioridad?.toString() || "")
    } else {
      toast({
        title: "Editar registro",
        description: `Editando registro #${row.id}`,
        variant: "warning",
      })
    }
  }

  const handleSaveEdit = async (row) => {
    try {
      setLocalLoading(true)
      let success = false
      let message = ""
      if (selectedTable === "operador_especifica") {
        if (row.id_operador && row.id_especifica) {
          const efficiencyValue = Number.parseFloat(editingEfficiency) / 100
          if (isNaN(efficiencyValue) || efficiencyValue <= 0 || efficiencyValue > 5) {
            toast({
              title: "Error",
              description: "La eficiencia debe ser un número entre 1% y 500%",
              variant: "destructive",
            })
            return
          }
          await apiService.operariosEspecificos.update(
            lineId,
            row.id_operador,
            row.id_especifica,
            efficiencyValue,
            true,
          )
          success = true
          message = `La eficiencia ha sido actualizada a ${editingEfficiency}%.`
        } else {
          throw new Error("Datos de operador-específica incompletos")
        }
      } else if (selectedTable === "paquetes") {
        const newPriority = Number.parseInt(editingPriority, 10)
        if (isNaN(newPriority) || newPriority < 1) {
          toast({
            title: "Error de validación",
            description: "La prioridad debe ser un número válido mayor a 0.",
            variant: "destructive",
          })
          return
        }
        await apiService.paquetes.update(
          lineId,
          row.id_paquete,
          true,
          newPriority,
        )
        success = true
        message = `La prioridad del paquete ha sido actualizada a ${newPriority}.`
      } else {
        toast({
          title: "Error",
          description: "Edición no soportada para esta tabla.",
          variant: "destructive",
        })
        return
      }
      if (success) {
        toast({
          title: "Edición guardada",
          description: message,
          variant: "success",
        })
        await reloadData()
      }
      setEditingRow(null)
      setEditingEfficiency("")
      setEditingPriority("")
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al actualizar",
        variant: "destructive",
      })
    } finally {
      setLocalLoading(false)
    }
  }

  const handleCancelEdit = () => {
    setEditingRow(null)
    setEditingEfficiency("")
    setEditingPriority("")
  }

  const handleChange = async (recordId) => {
    setSelectedRecordId(recordId)
    setChangeVariantDialogOpen(true)
  }

  const handleSuccess = async () => {
    await reloadData()
  }

  const getAvailableActions = (tableName) => {
    const actions = {
      delete: false,
      edit: false,
      change: false,
    }
    switch (tableName) {
      case "estilos_cliente":
      case "estilos_nettalco":
      case "operadores":
      case "ordenes_costura":
      case "tickets":
        actions.delete = true
        break
      case "operador_especifica":
        actions.delete = true
        actions.edit = true
        break
      case "especificas":
        actions.delete = true
        break
      case "paquetes":
        actions.delete = true
        actions.edit = true
        break
      default:
        break
    }
    return actions
  }

  const availableActions = getAvailableActions(selectedTable)
  const showActionsColumn = availableActions.delete || availableActions.edit || availableActions.change

  const renderTableSpecificButtons = () => {
    switch (selectedTable) {
      case "operadores":
        return (
          <Button
            onClick={() => setAddOperatorDialogOpen(true)}
            className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar Operario</span>
          </Button>
        )
      case "operador_especifica":
        return (
          <Button
            onClick={() => setAddOperatorSpecificDialogOpen(true)}
            className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Agregar Operario-Específica</span>
          </Button>
        )
      case "especificas":
        return null
      case "tickets":
        return (
          <div className="flex flex-col md:flex-row gap-2">
            <Button
              onClick={() => setDeleteSpecificTicketsDialogOpen(true)}
              className="flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="h-4 w-4" />
              <span>Eliminar Específica</span>
            </Button>
            <Button
              onClick={() => setRecoverSpecificDialogOpen(true)}
              className="flex items-center gap-1 bg-green-600 hover:bg-green-700 text-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Recuperar Específica</span>
            </Button>
          </div>
        )
      default:
        return null
    }
  }

  const renderCellValue = (row, column) => {
    if (selectedTable === "ordenes_costura" && column.key === "color") {
      const colorName = row[column.key]?.toString() || ""
      const hexColor = coloresHex[colorName] || "#000000" // Default to black if color not found
      return (
        <div className="flex items-center gap-2">
          {/* <div
            className="w-6 h-6 rounded"
            style={{ backgroundColor: hexColor }}
            title={colorName}
          ></div> */}
          <span>{colorName}</span>
        </div>
      )
    }
    if (selectedTable === "ordenes_costura" && column.key === "min_prod") {
      const value = Number(row[column.key])
      return isNaN(value) ? "—" : value.toFixed(2)
    }
    if (selectedTable === "operador_especifica" && column.key === "eficiencia") {
      const uniqueRowId = `${row.id_operador}-${row.id_especifica}`
      if (editingRow === uniqueRowId) {
        return (
          <div className="flex items-center">
            <Input
              type="number"
              value={editingEfficiency}
              onChange={(e) => setEditingEfficiency(e.target.value)}
              className="w-20 mr-2"
              min="1"
              max="500"
            />
            <span className="mr-2">%</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSaveEdit(row)}
              className="h-8 w-8 text-green-600 mr-1"
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleCancelEdit} className="h-8 w-8 text-red-600">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )
      }
      const efficiencyValue = row[column.key]
      if (typeof efficiencyValue === "number") {
        return `${Math.round(efficiencyValue * 100)}%`
      }
    }
    if (selectedTable === "paquetes" && column.key === "prioridad") {
      if (editingRow === row.id_paquete) {
        return (
          <div className="flex items-center">
            <Input
              type="number"
              value={editingPriority}
              onChange={(e) => setEditingPriority(e.target.value)}
              className="w-20 mr-2"
              min="1"
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleSaveEdit(row)}
              className="h-8 w-8 text-green-600 mr-1"
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleCancelEdit} className="h-8 w-8 text-red-600">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )
      }
      return row[column.key]?.toString() || "—"
    }
    return row[column.key]?.toString() || "—"
  }

  const formatTableName = (tableName) => {
    return tableName
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ")
  }

  if (loading || localLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-2"></div>
          <p>Cargando datos de la tabla...</p>
        </div>
      </div>
    )
  }

  if (!selectedTable) {
    return (
      <div className="text-center py-8 text-gray-500">Por favor seleccione una tabla, para poder ver sus datos</div>
    )
  }

  if (tableData.length === 0) {
    return <div className="text-center py-8 text-gray-500">No hay datos disponibles para la tabla {selectedTable}</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-gray-500" />
          <Input
            placeholder="Buscar datos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>
        <div className="flex items-center space-x-2">
          <Switch id="show-inactive" checked={showInactive} onCheckedChange={setShowInactive} />
          <Label htmlFor="show-inactive">Mostrar inactivos</Label>
        </div>
      </div>

      {renderTableSpecificButtons()}

      <div className="bg-gray-100 p-3 rounded-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex-1">
          <div className="text-sm font-semibold">
            Total Minutos Producidos (Activos): {totalActiveMinutes.toFixed(2)}
          </div>
          <div className="text-xs text-gray-600">
            Total Minutos (Incluyendo Inactivos): {totalMinutes.toFixed(2)}
          </div>
          <div className="mt-1">
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className="bg-blue-600 h-1.5 rounded-full"
                style={{ width: totalMinutes > 0 ? `${(totalActiveMinutes / totalMinutes) * 100}%` : "0%" }}
              ></div>
            </div>
            <div className="text-xs text-gray-600 mt-1">
              {totalMinutes > 0 ? ((totalActiveMinutes / totalMinutes) * 100).toFixed(2) : "0.00"}% de minutos activos
            </div>
          </div>
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold">
            Minutos por Operario: {totalOperators > 0 ? (totalActiveMinutes / totalOperators).toFixed(2) : "0.00"}
          </div>
          <div className="text-xs text-gray-600">
            Total Operarios: {totalOperators}
          </div>
        </div>
      </div>

      <div className="text-xl font-bold mb-4 text-center">{formatTableName(selectedTable)}</div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              {showActionsColumn && selectedTable !== "especificas" && <TableHead>ACCIONES</TableHead>}
              {displayColumns.map((column) => (
                <TableHead key={column.key} className="whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <span>{column.display}</span>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => handleSort(column.key)}>
                      <ChevronDown
                        className={`h-4 w-4 ${
                          sortField === column.key && sortDirection === "desc" ? "rotate-180 transform" : ""
                        }`}
                      />
                    </Button>
                  </div>
                </TableHead>
              ))}
              <TableHead>ESTADO</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currentRows.length > 0 ? (
              currentRows.map((row, rowIndex) => {
                const isActive = row.active !== undefined ? row.active : row.activo;
                return (
                  <TableRow
                    key={rowIndex}
                    className={
                      isActive
                        ? rowIndex % 2 === 0
                          ? "bg-white" // White for even rows
                          : "bg-gray-100" // Light gray for odd rows
                        : "bg-gray-200 dark:bg-gray-800/50" // Inactive row style
                    }
                  >
                    
                    {showActionsColumn && (
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {availableActions.edit && isActive && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEdit(row)}
                              className="h-8 w-8 bg-amber-50 text-amber-600 hover:bg-amber-100 hover:text-amber-700 rounded-full"
                              title="Editar"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          )}
                          {availableActions.delete && (
                            <>
                              {isActive ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDelete(row)}
                                  className="h-8 w-8 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 rounded-full"
                                  title="Eliminar"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRecover(row)}
                                  className="h-8 w-8 bg-green-50 text-green-600 hover:bg-green-100 hover:text-green-700 rounded-full"
                                  title="Recuperar"
                                >
                                  <RefreshCw className="h-8 w-8" />
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </TableCell>
                    )}
                    {displayColumns.map((column) => (
                      <TableCell key={`${rowIndex}-${column.key}`} className={!isActive ? "text-gray-500" : ""}>
                        {renderCellValue(row, column)}
                      </TableCell>
                    ))}
                    <TableCell>
                      {!isActive ? (
                        <div className="flex items-center text-gray-500">
                          <AlertCircle className="h-4 w-4 mr-1" />
                          <span>No Activo</span>
                        </div>
                      ) : (
                        <span className="text-green-600">Activo</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={displayColumns.length + (showActionsColumn ? 2 : 1)} className="h-24 text-center">
                  No se encontraron resultados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {sortedData.length > rowsPerPage && (
        <div className="flex items-center justify-between mt-4">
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
              className="flex items-center gap-1 bg-transparent"
            >
              <ChevronDown className="h-4 w-4 rotate-90" />
              <span>Anterior</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1 bg-transparent"
            >
              <span>Siguiente</span>
              <ChevronDown className="h-4 w-4 -rotate-90" />
            </Button>
          </div>
        </div>
      )}

      <ChangeVariantDialog
        open={changeVariantDialogOpen}
        onOpenChange={setChangeVariantDialogOpen}
        recordId={selectedRecordId}
        onSuccess={handleSuccess}
      />
      <AddOperatorDialog
        open={addOperatorDialogOpen}
        onOpenChange={setAddOperatorDialogOpen}
        onSuccess={handleSuccess}
      />
      <AddOperatorSpecificDialog
        open={addOperatorSpecificDialogOpen}
        onOpenChange={setAddOperatorSpecificDialogOpen}
        onSuccess={handleSuccess}
      />
      <ChangeSpecificDialog
        open={changeSpecificDialogOpen}
        onOpenChange={setChangeSpecificDialogOpen}
        onSuccess={handleSuccess}
      />
      <DeleteSpecificTicketsDialog
        open={deleteSpecificTicketsDialogOpen}
        onOpenChange={setDeleteSpecificTicketsDialogOpen}
        onSuccess={handleSuccess}
      />
      <RecoverSpecificDialog
        open={recoverSpecificDialogOpen}
        onOpenChange={setRecoverSpecificDialogOpen}
        onSuccess={handleSuccess}
      />
    </div>
  )
}