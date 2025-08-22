"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Download, FileText, Search, ChevronDown } from "lucide-react"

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

interface TablaDatosProps {
  data: ExecutionResult[]
}

export function TablaDatos({ data }: TablaDatosProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const rowsPerPage = 10

  // Filtrar datos según el término de búsqueda (excluyendo "Alistamiento")
  const filteredData = useMemo(() => {
    return data
      // .filter(
      //   (item) =>
      //     item.Descripcion &&
      //     item.Descripcion.toLowerCase() !== "Alistamiento" &&
      //     item.Operador &&
      //     item.Operador.toLowerCase() !== "Alistamiento" &&
      //     item.OperadorID &&
      //     item.OperadorID.toLowerCase() !== "Alistamiento",
      // )
      .filter((item) =>
        Object.values(item).some((value) => value.toString().toLowerCase().includes(searchTerm.toLowerCase())),
      )
  }, [data, searchTerm])

  // Ordenar datos
  const sortedData = useMemo(() => {
    if (!sortField) return filteredData

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortField as keyof ExecutionResult]
      const bValue = b[sortField as keyof ExecutionResult]

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortDirection === "asc" ? aValue - bValue : bValue - aValue
      }

      const aString = String(aValue || "").toLowerCase()
      const bString = String(bValue || "").toLowerCase()

      if (sortDirection === "asc") {
        return aString.localeCompare(bString)
      } else {
        return bString.localeCompare(aString)
      }
    })
  }, [filteredData, sortField, sortDirection])

  // Paginación
  const totalPages = Math.ceil(sortedData.length / rowsPerPage)
  const indexOfLastRow = currentPage * rowsPerPage
  const indexOfFirstRow = indexOfLastRow - rowsPerPage
  const currentRows = sortedData.slice(indexOfFirstRow, indexOfLastRow)

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
  }

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1))
  }

  const exportToCSV = () => {
    const headers = [
      "OC",
      "Paquete",
      "Específica",
      "Descripción",
      "Código Operador",
      "Operador",
      "Inicio",
      "Fin",
      "Min. Prod",
      "Min. Trab",
      "Eficiencia",
    ]

    const csvContent = [
      headers.join(","),
      ...sortedData.map((row) =>
        [
          row.OrdenCostura,
          row.Paquete,
          row.Especifica,
          `"${row.Descripcion}"`,
          row.OperadorID,
          `"${row.Operador}"`,
          row.Inicio,
          row.Fin,
          row.MinProd,
          row.MinTrab,
          row.Eficiencia,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "tabla_datos.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  const formatTime = (timeString: string) => {
    const date = new Date(timeString)
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
              Tabla de Datos
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={exportToCSV}
                className="bg-gradient-to-r from-gray-50 to-white"
              >
                <Download className="h-4 w-4 mr-2" />
                CSV
              </Button>
              {/* <Button variant="outline" size="sm" className="bg-gradient-to-r from-gray-50 to-white">
                <FileText className="h-4 w-4 mr-2" />
                Excel
              </Button> */}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Búsqueda */}
      <Card className="shadow-md">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-gray-500" />
            <Input
              placeholder="Buscar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tabla */}
      <Card className="shadow-md">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-600 hover:to-blue-500">
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("OrdenCostura")}>
                    <div className="flex items-center gap-1">
                      OC
                      <ChevronDown
                        className={`h-4 w-4 ${
                          sortField === "OrdenCostura" && sortDirection === "desc" ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("Paquete")}>
                    <div className="flex items-center gap-1">
                      Paquete
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "Paquete" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("Especifica")}>
                    <div className="flex items-center gap-1">
                      Específica
                      <ChevronDown
                        className={`h-4 w-4 ${
                          sortField === "Especifica" && sortDirection === "desc" ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="text-white">Descripción</TableHead>
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("OperadorID")}>
                    <div className="flex items-center gap-1">
                      Código Operador
                      <ChevronDown
                        className={`h-4 w-4 ${
                          sortField === "OperadorID" && sortDirection === "desc" ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="text-white" onClick={() => handleSort("Operador")}>
                    <div className="flex items-center gap-1">
                      Operador
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "Operador" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="text-white" onClick={() => handleSort("Inicio")}>
                    <div className="flex items-center gap-1">
                      Inicio
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "Inicio" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="text-white" onClick={() => handleSort("Fin")}>
                    <div className="flex items-center gap-1">
                      Fin
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "Fin" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("MinProd")}>
                    <div className="flex items-center gap-1">
                      Min. Prod
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "MinProd" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("MinTrab")}>
                    <div className="flex items-center gap-1">
                      Min. Trab
                      <ChevronDown
                        className={`h-4 w-4 ${sortField === "MinTrab" && sortDirection === "desc" ? "rotate-180" : ""}`}
                      />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer text-white" onClick={() => handleSort("Eficiencia")}>
                    <div className="flex items-center gap-1">
                      Eficiencia
                      <ChevronDown
                        className={`h-4 w-4 ${
                          sortField === "Eficiencia" && sortDirection === "desc" ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentRows.map((row, index) => (
                  <TableRow key={index} className="hover:bg-blue-50">
                    <TableCell className="font-medium">{row.OrdenCostura}</TableCell>
                    <TableCell>{row.Paquete}</TableCell>
                    <TableCell className="text-blue-600 font-medium">{row.Especifica}</TableCell>
                    <TableCell className="max-w-xs truncate" title={row.Descripcion}>
                      {row.Descripcion}
                    </TableCell>
                    <TableCell className="text-blue-600 font-medium">{row.OperadorID}</TableCell>
                    <TableCell>{row.Operador}</TableCell>
                    <TableCell>{formatTime(row.Inicio)}</TableCell>
                    <TableCell>{formatTime(row.Fin)}</TableCell>
                    <TableCell>{row.MinProd.toFixed(2)}</TableCell>
                    <TableCell>{row.MinTrab.toFixed(2)}</TableCell>
                    <TableCell className="font-medium">{row.Eficiencia}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500">
            Mostrando {indexOfFirstRow + 1}-{Math.min(indexOfLastRow, sortedData.length)} de {sortedData.length}{" "}
            registros
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={goToPrevPage} disabled={currentPage === 1}>
              Anterior
            </Button>
            <Button variant="outline" size="sm" onClick={goToNextPage} disabled={currentPage === totalPages}>
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
