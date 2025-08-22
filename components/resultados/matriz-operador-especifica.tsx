"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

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

interface MatrizOperadorEspecificaProps {
  data: ExecutionResult[]
  additionalData?: any
  selectedDate: string
}

export function MatrizOperadorEspecifica({ data, additionalData, selectedDate }: MatrizOperadorEspecificaProps) {
  // Agrupar datos por operador (excluyendo "Alistamiento" y filtrando por fecha)
  const operadoresData = useMemo(() => {
    const filteredData = data.filter((item) => {
      // Filtrar por fecha seleccionada
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]

      return (
        item.OperadorID &&
        item.OperadorID.toLowerCase() !== "alistamiento" &&
        item.Operador &&
        item.Operador.toLowerCase() !== "alistamiento" &&
        itemDate === selectedDate // Filtro por fecha
      )
    })

    const grouped = filteredData.reduce(
      (acc, item) => {
        if (!acc[item.OperadorID]) {
          acc[item.OperadorID] = {
            operadorId: item.OperadorID,
            operador: item.Operador,
            especificas: {},
            totalTiempo: 0,
            totalOperaciones: 0,
          }
        }

        const especificaKey = item.Especifica
        if (!acc[item.OperadorID].especificas[especificaKey]) {
          acc[item.OperadorID].especificas[especificaKey] = {
            especifica: item.Especifica,
            descripcion: item.Descripcion,
            tiempo: 0,
            operaciones: 0,
          }
        }

        acc[item.OperadorID].especificas[especificaKey].tiempo += item.MinTrab
        acc[item.OperadorID].especificas[especificaKey].operaciones += 1
        acc[item.OperadorID].totalTiempo += item.MinTrab
        acc[item.OperadorID].totalOperaciones += 1

        return acc
      },
      {} as Record<string, any>,
    )

    return Object.values(grouped)
  }, [data, selectedDate])

  const totalOperadores = operadoresData.length

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
              Matriz Operador-Específica
            </CardTitle>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">Número de Operadores: {totalOperadores}</p>
            <p className="text-sm text-blue-600 font-medium">
              Fecha:{" "}
              {new Date(selectedDate + "T00:00:00").toLocaleDateString("es-ES", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>
        </CardHeader>
      </Card>

      {/* Operadores */}
      <div className="space-y-6">
        {operadoresData.map((operadorData, index) => (
          <Card key={index} className="shadow-md">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">ID: {operadorData.operadorId}</CardTitle>
                  <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent mt-1">
                    {operadorData.operador}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">Operaciones: {operadorData.totalOperaciones}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Tiempo Total: {operadorData.totalTiempo.toFixed(2)} mins</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(operadorData.especificas).map((especifica: any, especificaIndex: number) => {
                  const porcentaje =
                    operadorData.totalTiempo > 0 ? (especifica.tiempo / operadorData.totalTiempo) * 100 : 0

                  return (
                    <div
                      key={especificaIndex}
                      className="border rounded-lg p-4 bg-gradient-to-r from-gray-50 to-white shadow-sm"
                    >
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-semibold bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
                            Específica: {especifica.especifica}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">{especifica.descripcion}</p>
                        </div>

                        <div>
                          <p className="text-sm font-medium">Tiempo: {especifica.tiempo.toFixed(2)} mins</p>
                          <Progress value={porcentaje} className="mt-2" />
                          <p className="text-right text-sm text-gray-600 mt-1">{porcentaje.toFixed(2)}%</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
