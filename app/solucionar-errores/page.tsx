"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertCircle, ArrowLeft, Plus, Trash2, Send, User, Calendar, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast"

interface EspecificaError {
  descripcion: string
  id_especifica: string
  id_estilo_nettalco: string
  id_orden_costura: string
  id_tarifado: number
}

interface Operador {
  id_operador: string
  nombre: string
}

interface OperarioAsignado {
  id: string
  id_operario: string
  nombre: string
  eficiencia: number
}

interface EspecificaConOperarios {
  id_especifica: string
  descripcion: string
  operarios: OperarioAsignado[]
}

export default function SolucionarErroresPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Datos del error
  const [linea, setLinea] = useState("")
  const [fecha, setFecha] = useState("")
  const [lineId, setLineId] = useState<string | null>(null)
  const [especificasError, setEspecificasError] = useState<EspecificaError[]>([])
  const [operadores, setOperadores] = useState<Record<string, Operador>>({})
  const [especificasConOperarios, setEspecificasConOperarios] = useState<EspecificaConOperarios[]>([])

  useEffect(() => {
    const loadErrorDetails = async () => {
      const id = searchParams.get("id")
      const lineaParam = searchParams.get("linea")
      const fechaParam = searchParams.get("fecha")
      setLineId(id)

      if (!id || !lineaParam || !fechaParam) {
        toast({
          title: "Error",
          description: "Faltan parámetros necesarios",
          variant: "destructive",
        })
        router.push("/home")
        return
      }

      try {
        setLinea(lineaParam)
        setFecha(fechaParam)

        // Hacer la llamada al API para obtener los detalles
        const response = await fetch(`http://128.0.17.6:4001/api/datos/preliminares/${id}`)

        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`)
        }

        const data = await response.json()

        setEspecificasError(data.errores?.especificas_sin_operario || [])
        setOperadores(data.operadores || {})

        // Obtener específicas únicas
        const especificasUnicas =
          data.errores?.especificas_sin_operario?.reduce((acc: EspecificaError[], current: EspecificaError) => {
            const existe = acc.find((item) => item.id_especifica === current.id_especifica)
            if (!existe) {
              acc.push(current)
            }
            return acc
          }, []) || []

        // Inicializar específicas con operarios vacíos
        const especificasIniciales = especificasUnicas.map((especifica: EspecificaError) => ({
          id_especifica: especifica.id_especifica,
          descripcion: especifica.descripcion,
          operarios: [],
        }))

        setEspecificasConOperarios(especificasIniciales)
        setLoading(false)
      } catch (err) {
        toast({
          title: "Error",
          description: err instanceof Error ? err.message : "Error al cargar los detalles del error",
          variant: "destructive",
        })
        router.push("/home")
      }
    }

    loadErrorDetails()
  }, [searchParams, router, toast])

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("es-ES", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const generateId = () => Math.random().toString(36).substr(2, 9)

  const agregarOperario = (idEspecifica: string) => {
    setEspecificasConOperarios((prev) =>
      prev.map((especifica) =>
        especifica.id_especifica === idEspecifica
          ? {
              ...especifica,
              operarios: [
                ...especifica.operarios,
                {
                  id: generateId(),
                  id_operario: "",
                  nombre: "",
                  eficiencia: 80,
                },
              ],
            }
          : especifica,
      ),
    )
  }

  const eliminarOperario = (idEspecifica: string, idOperario: string) => {
    setEspecificasConOperarios((prev) =>
      prev.map((especifica) =>
        especifica.id_especifica === idEspecifica
          ? {
              ...especifica,
              operarios: especifica.operarios.filter((op) => op.id !== idOperario),
            }
          : especifica,
      ),
    )
  }

  const actualizarOperario = (
    idEspecifica: string,
    idOperario: string,
    campo: "id_operario" | "eficiencia",
    valor: string | number,
  ) => {
    setEspecificasConOperarios((prev) =>
      prev.map((especifica) =>
        especifica.id_especifica === idEspecifica
          ? {
              ...especifica,
              operarios: especifica.operarios.map((op) => {
                if (op.id === idOperario) {
                  if (campo === "id_operario") {
                    // Cuando cambia el operario, también actualizar el nombre
                    const operadorSeleccionado = operadores[valor as string]
                    return {
                      ...op,
                      id_operario: valor as string,
                      nombre: operadorSeleccionado?.nombre || "",
                    }
                  } else {
                    return { ...op, [campo]: valor }
                  }
                }
                return op
              }),
            }
          : especifica,
      ),
    )
  }

  const validarDatos = (): string | null => {
    for (const especifica of especificasConOperarios) {
      if (especifica.operarios.length === 0) {
        return `La específica "${especifica.descripcion}" debe tener al menos un operario asignado`
      }

      for (const operario of especifica.operarios) {
        if (!operario.id_operario) {
          return `Debe seleccionar un operario para la específica "${especifica.descripcion}"`
        }
        if (operario.eficiencia <= 0 || operario.eficiencia > 100) {
          return `La eficiencia debe estar entre 1% y 100% para la específica "${especifica.descripcion}"`
        }
      }
    }
    return null
  }

  const handleSolucionar = async () => {
    // const errorValidacion = validarDatos()
    // if (errorValidacion) {
    //   setError(errorValidacion)
    //   return
    // }

    setSubmitting(true)
    setError(null)

    try {
      // Construir el payload según el formato requerido
      const payload = especificasConOperarios
        .filter((especifica) => especifica.operarios.length > 0)
        .map((especifica) => ({
          especifica: {
        id_especifica: especifica.id_especifica,
        descripcion: especifica.descripcion,
          },
          operarios: especifica.operarios.map((operario) => ({
        id_operador: operario.id_operario,
        nombre: operario.nombre,
        eficiencia: (operario.eficiencia / 100), // Convertir porcentaje a decimal
          })),
        }))

      console.log("Enviando payload:", payload)

      const response = await fetch(`http://128.0.17.6:4001/api/operador_especificas/preliminares/${lineId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()
      console.log("Respuesta del servidor:", result)

      toast({
        title: "Errores solucionados",
        description: `Operarios Asignados Correctamente.`,
      })

      // Regresar al home después del éxito
      router.push("/home")
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error al solucionar los errores"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/4"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" onClick={() => router.push("/home")} className="text-base bg-transparent">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Regresar al Home
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Solucionar Errores</h1>
            <p className="text-gray-600 dark:text-gray-300">Asignar operarios a las específicas con errores</p>
          </div>
        </div>

        {/* Información del error */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Información del Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-lg px-3 py-1">
                  Línea {linea}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm">{formatDate(fecha)}</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <span className="text-sm">{especificasConOperarios.length} específicas con errores</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Botón de solucionar */}
        <div className="flex justify-end mb-6">
          <Button
            onClick={handleSolucionar}
            disabled={submitting}
            className="bg-green-600 hover:bg-green-700 text-base"
          >
            {submitting ? (
              <>
                <div className="animate-spin mr-2 h-4 w-4 border-t-2 border-b-2 border-white rounded-full"></div>
                Solucionando...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Solucionar Errores
              </>
            )}
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error de validación</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Lista de específicas */}
        <div className="space-y-6">
          {especificasConOperarios.map((especifica, index) => (
            <Card key={especifica.id_especifica} className="border-l-4 border-l-red-500">
              <CardHeader>
                <CardTitle className="text-lg flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-sm">
                      #{index + 1}
                    </Badge>
                    <div className="flex flex-col">
                      <span>{especifica.descripcion}</span>
                      <span className="text-sm text-gray-500 font-normal">ID: {especifica.id_especifica}</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => agregarOperario(especifica.id_especifica)}
                    className="text-blue-600 hover:text-blue-800 hover:bg-blue-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Operario
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {especifica.operarios.length > 0 ? (
                    especifica.operarios.map((operario) => (
                      <div
                        key={operario.id}
                        className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800"
                      >
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Operario</Label>
                          <Select
                            value={operario.id_operario}
                            onValueChange={(value) =>
                              actualizarOperario(especifica.id_especifica, operario.id, "id_operario", value)
                            }
                          >
                            <SelectTrigger className="text-base">
                              <SelectValue placeholder="Seleccionar operario" />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.values(operadores).map((op) => (
                                <SelectItem key={op.id_operador} value={op.id_operador}>
                                  {op.id_operador} - {op.nombre}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Eficiencia (%)</Label>
                          <Input
                            type="number"
                            min="1"
                            max="100"
                            value={operario.eficiencia}
                            onChange={(e) =>
                              actualizarOperario(
                                especifica.id_especifica,
                                operario.id,
                                "eficiencia",
                                Number(e.target.value),
                              )
                            }
                            className="text-base"
                          />
                        </div>

                        <div className="flex items-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => eliminarOperario(especifica.id_especifica, operario.id)}
                            className="text-red-600 hover:text-red-800 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <User className="h-12 w-12 mx-auto mb-2 opacity-50" />
                      <p className="text-base">No hay operarios asignados</p>
                      <p className="text-sm">Haga clic en "Agregar Operario" para comenzar</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
