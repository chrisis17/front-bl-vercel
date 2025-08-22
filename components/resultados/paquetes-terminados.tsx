"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Package, TrendingUp, Download, AlertCircle } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { calcularPaquetesTerminados, isAlistamiento } from "@/lib/paquetes-utils"

interface ExecutionResult {
  Descripcion: string
  Eficiencia: string
  EficienciaCotizada: number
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
  TSTD: number
  Orden: number
  Tarifado: string
}

interface PaqueteTerminado {
  paqueteId: string
  tarifado: string
  estiloNettalco: string
  estiloCliente: string
  numeroPrendas: number
  ultimaEspecifica: string
  fechaTerminado: string
  horaTerminado: string
}

interface PaquetesTerminadosProps {
  data: ExecutionResult[]
  additionalData?: any
  selectedDate: string
}

export function PaquetesTerminados({ data, additionalData, selectedDate }: PaquetesTerminadosProps) {
  const [selectedEstilosNettalco, setSelectedEstilosNettalco] = useState<string[]>([])

  // Función para detectar si es tiempo de Alistamiento
  // const isAlistamiento = (item: ExecutionResult) => {
  //   return item.EstiloNettalco === "Alistamiento" || item.Ticket === "Alistamiento"
  // }

  // Obtener fechas únicas disponibles en los datos
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(data.map((item) => new Date(item.Inicio).toISOString().split("T")[0]))).sort()
    return dates
  }, [data])

  // Obtener estilos Nettalco únicos (excluyendo Alistamientos)
  const estilosNettalco = useMemo(() => {
    const dataDelDia = data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return itemDate === selectedDate && !isAlistamiento(item)
    })

    const unique = Array.from(new Set(dataDelDia.map((item) => item.EstiloNettalco)))
    return unique.filter((estilo) => estilo && estilo.toLowerCase() !== "Alistamiento")
  }, [data, selectedDate])

  // Calcular paquetes terminados con lógica mejorada
  const paquetesTerminados = useMemo(() => {
    return calcularPaquetesTerminados(data, additionalData, selectedDate, selectedEstilosNettalco)
  }, [data, additionalData, selectedDate, selectedEstilosNettalco])

  // Calcular totales
  const totalPrendas = paquetesTerminados.reduce((sum, paquete) => sum + paquete.numeroPrendas, 0)
  const totalPaquetes = paquetesTerminados.length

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

  // Función para exportar a CSV
  const exportToCSV = () => {
    const headers = [
      "Paquete ID",
      "Tarifado",
      "Estilo Nettalco",
      "Estilo Cliente",
      "Número de Prendas",
      "Última Específica",
      "Fecha Terminado",
      "Hora Terminado",
    ]

    const csvContent = [
      headers.join(","),
      ...paquetesTerminados.map((paquete) =>
        [
          paquete.paqueteId,
          paquete.tarifado,
          paquete.estiloNettalco,
          paquete.estiloCliente,
          paquete.numeroPrendas,
          paquete.ultimaEspecifica,
          paquete.fechaTerminado,
          paquete.horaTerminado,
        ].join(","),
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `paquetes_terminados_${selectedDate}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      {/* <Card className="shadow-md">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Paquetes Terminados - {formatDate(selectedDate)}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportToCSV} disabled={paquetesTerminados.length === 0}>
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card> */}

      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Paquetes</p>
                <p className="text-3xl font-bold text-blue-600">{totalPaquetes}</p>
              </div>
              <Package className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Prendas</p>
                <p className="text-3xl font-bold text-green-600">{totalPrendas}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Promedio por Paquete</p>
                <p className="text-3xl font-bold text-purple-600">
                  {totalPaquetes > 0 ? Math.round(totalPrendas / totalPaquetes) : 0}
                </p>
              </div>
              <AlertCircle className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabla de Paquetes */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Detalle de Paquetes Terminados</CardTitle>
        </CardHeader>

        {/* <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Estilos Nettalco </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-between" disabled={estilosNettalco.length === 0}>
                    {selectedEstilosNettalco.length === 0
                      ? "Todos los estilos"
                      : `${selectedEstilosNettalco.length} seleccionado(s)`}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandList>
                      <CommandInput placeholder="Buscar estilo..." />
                      <CommandEmpty>No se encontraron estilos.</CommandEmpty>
                      <CommandGroup>
                        {estilosNettalco.map((estilo) => (
                          <CommandItem
                            key={estilo}
                            value={estilo}
                            onSelect={() => {
                              setSelectedEstilosNettalco((prev) =>
                                prev.includes(estilo) ? prev.filter((e) => e !== estilo) : [...prev, estilo],
                              )
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedEstilosNettalco.includes(estilo) ? "opacity-100" : "opacity-0",
                              )}
                            />
                            {estilo}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardContent> */}
        
        <CardContent>
          {paquetesTerminados.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay paquetes terminados</h3>
              <p className="text-gray-500">No se encontraron paquetes terminados para la fecha seleccionada</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-600 hover:to-blue-500">
                    <TableHead className="text-white">Paquete ID</TableHead>
                    <TableHead className="text-white">Tarifado</TableHead>
                    <TableHead className="text-white">Estilo Nettalco</TableHead>
                    <TableHead className="text-white">Estilo Cliente</TableHead>
                    <TableHead className="text-white">Última Específica</TableHead>
                    <TableHead className="text-white">Hora Terminado</TableHead>
                    <TableHead className="text-white text-right">Número de Prendas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paquetesTerminados.map((paquete, index) => (
                    <TableRow key={index} className="hover:bg-blue-50">
                      <TableCell className="font-medium text-blue-600">{paquete.paqueteId}</TableCell>
                      <TableCell>{paquete.tarifado}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300">
                          {paquete.estiloNettalco}
                        </Badge>
                      </TableCell>
                      <TableCell>{paquete.estiloCliente}</TableCell>
                      <TableCell className="text-purple-600 font-medium">{paquete.ultimaEspecifica}</TableCell>
                      <TableCell>{paquete.horaTerminado}</TableCell>
                      <TableCell className="text-right font-bold text-green-600">{paquete.numeroPrendas}</TableCell>
                    </TableRow>
                  ))}
                  {/* Fila de totales */}
                  <TableRow className="bg-gray-100 font-bold">
                    <TableCell colSpan={6} className="text-right">
                      TOTAL:
                    </TableCell>
                    <TableCell className="text-right text-green-600 text-lg">{totalPrendas}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
