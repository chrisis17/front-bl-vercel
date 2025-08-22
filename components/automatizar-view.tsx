"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Plus, Trash2, Send, Settings, Zap, History } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/components/ui/use-toast"

interface LineaConfig {
  id: string
  linea: string
  sum_min_trab: number
  tiempo_ocio: number
  sum_min_prod_paqs_terminados: number
  generaciones: number
}

interface AutomatizacionData {
  fecha_auto: string
  generaciones: number
  hay_error: boolean
  id_datos: string
  linea: string
  sum_min_prod_paqs_terminados: string
  sum_min_trab: string
  tiempo_ocio: string
}

export function AutomatizarView() {
  const [lineas, setLineas] = useState<LineaConfig[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()
  const [automatizaciones, setAutomatizaciones] = useState<AutomatizacionData[]>([])
  const [isLoadingAutomatizaciones, setIsLoadingAutomatizaciones] = useState(true)
  const [lineasEnProceso, setLineasEnProceso] = useState<Set<string>>(new Set())

  // Generar ID único para cada línea
  const generateId = () => Math.random().toString(36).substr(2, 9)

  // Obtener automatizaciones del día actual
  const obtenerAutomatizaciones = async () => {
    setIsLoadingAutomatizaciones(true)
    try {
      const response = await fetch("http://128.0.17.6:4001/api/ejecuciones/automatizados", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`)
      }

      const data: AutomatizacionData[] = await response.json()

      // Filtrar solo las automatizaciones del día actual
      const hoy = new Date().toDateString()
      const automatizacionesHoy = data.filter((auto) => {
        const fechaAuto = new Date(auto.fecha_auto).toDateString()
        return fechaAuto === hoy
      })

      // Ordenar por fecha (más recientes primero)
      automatizacionesHoy.sort((a, b) => new Date(b.fecha_auto).getTime() - new Date(a.fecha_auto).getTime())

      setAutomatizaciones(automatizacionesHoy)
    } catch (error) {
      console.error("Error al obtener automatizaciones:", error)
      toast({
        title: "Error",
        description: "No se pudieron cargar las automatizaciones",
        variant: "destructive",
      })
    } finally {
      setIsLoadingAutomatizaciones(false)
    }
  }

  // Cargar automatizaciones al montar el componente
  useEffect(() => {
    obtenerAutomatizaciones()
  }, [])

  // Redirigir a página de grafo con errores
  const verGrafoConErrores = (idDatos: string, linea: string) => {
    router.push(`/grafo?lineId=${idDatos}&line=${linea}`)
  }

  // Agregar nueva línea con valores por defecto
  const agregarLinea = () => {
    const nuevaLinea: LineaConfig = {
      id: generateId(),
      linea: "",
      sum_min_trab: 5,
      tiempo_ocio: 3,
      sum_min_prod_paqs_terminados: 1,
      generaciones: 20000,
    }
    setLineas([...lineas, nuevaLinea])
    setError(null)
  }

  // Eliminar línea
  const eliminarLinea = (id: string) => {
    setLineas(lineas.filter((linea) => linea.id !== id))
  }

  // Actualizar campo de una línea específica
  const actualizarLinea = (id: string, campo: keyof Omit<LineaConfig, "id">, valor: string | number) => {
    setLineas(
      lineas.map((linea) =>
        linea.id === id
          ? {
              ...linea,
              [campo]: campo === "linea" ? valor : Number(valor),
            }
          : linea,
      ),
    )
    setError(null)
  }

  // Validar datos antes de enviar
  const validarDatos = (): string | null => {
    if (lineas.length === 0) {
      return "Debe agregar al menos una línea"
    }

    for (const linea of lineas) {
      if (!linea.linea.trim()) {
        return "Todas las líneas deben tener un número válido"
      }
      if (!/^\d+$/.test(linea.linea.trim())) {
        return "El número de línea debe ser un valor numérico"
      }
      if (
        linea.sum_min_trab <= 0 ||
        linea.tiempo_ocio <= 0 ||
        linea.sum_min_prod_paqs_terminados <= 0 ||
        linea.generaciones <= 0
      ) {
        return "Todos los valores deben ser mayores a 0"
      }
      if (linea.sum_min_trab > 10 || linea.tiempo_ocio > 10 || linea.sum_min_prod_paqs_terminados > 10) {
        return "Los valores de Eficiencia, Tiempo Ocioso y Paquetes Terminados no pueden ser mayores a 10"
      }
    }

    // Verificar líneas duplicadas
    const numerosLinea = lineas.map((l) => l.linea.trim())
    const duplicados = numerosLinea.filter((item, index) => numerosLinea.indexOf(item) !== index)
    if (duplicados.length > 0) {
      return `Líneas duplicadas encontradas: ${duplicados.join(", ")}`
    }

    return null
  }

  // Enviar datos al endpoint con nueva lógica línea por línea
  const enviarDatos = async () => {
    const errorValidacion = validarDatos()
    if (errorValidacion) {
      setError(errorValidacion)
      return
    }

    setIsSubmitting(true)
    setError(null)

    // Obtener userId del localStorage
    const userId = localStorage.getItem("user_id")
    if (!userId) {
      setError("No se pudo obtener el ID de usuario")
      setIsSubmitting(false)
      return
    }

    try {
      const erroresEncontrados = []
      let lineasProcesadas = 0

      // Procesar cada línea individualmente
      for (const linea of lineas) {
        try {
          // Marcar línea como en proceso
          setLineasEnProceso((prev) => new Set(prev.add(linea.id)))

          let idDatos = null

          // Verificar si la línea ya existe en las automatizaciones del día
          const lineaExistente = automatizaciones.find((auto) => auto.linea === linea.linea.trim())

          if (lineaExistente) {
            // Si ya existe, usar el id_datos existente
            idDatos = lineaExistente.id_datos
            console.log(`Línea ${linea.linea} ya existe, usando id_datos: ${idDatos}`)
          } else {
            // Si no existe, preprocesar primero
            console.log(`Preprocesando línea ${linea.linea}...`)

            console.log(`http://128.0.17.6:4001/api/datos/preprocesar/${linea.linea}`)
            console.log("json enviado:", { id_usuario: Number.parseInt(userId) })

            const preprocessResponse = await fetch(
              `http://128.0.17.6:4001/api/datos/preprocesar/${linea.linea}`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  id_usuario: Number.parseInt(userId),
                }),
              },
            )

            if (!preprocessResponse.ok) {
              throw new Error(`Error al preprocesar línea ${linea.linea}: ${preprocessResponse.status}`)
            }

            const preprocessResult = await preprocessResponse.json()
            idDatos = preprocessResult.id
            console.log(`Línea ${linea.linea} preprocesada, id_datos: ${idDatos}`)
          }

          // Ahora enviar la línea individual a automatizar
          const automatizarPayload = {
            linea: linea.linea.trim(),
            sum_min_trab: linea.sum_min_trab,
            tiempo_ocio: linea.tiempo_ocio,
            sum_min_prod_paqs_terminados: linea.sum_min_prod_paqs_terminados,
            generaciones: linea.generaciones,
            id_usuario: Number.parseInt(userId),
            id_datos: idDatos,
          }

          console.log(`Enviando línea ${linea.linea} a automatizar:`, automatizarPayload)

          const automatizarResponse = await fetch("http://128.0.17.6:4001/api/ejecuciones/automatizados", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(automatizarPayload),
          })

          if (!automatizarResponse.ok) {
            throw new Error(`Error al automatizar línea ${linea.linea}: ${automatizarResponse.status}`)
          }

          const automatizarResult = await automatizarResponse.json()
          console.log(`Línea ${linea.linea} automatizada exitosamente:`, automatizarResult)

          lineasProcesadas++

          // Quitar línea del estado de proceso
          setLineasEnProceso((prev) => {
            const newSet = new Set(prev)
            newSet.delete(linea.id)
            return newSet
          })
        } catch (lineaError) {
          erroresEncontrados.push(`Línea ${linea.linea}: ${lineaError.message}`)
          console.error(`Error procesando línea ${linea.linea}:`, lineaError)

          // Quitar línea del estado de proceso incluso si hay error
          setLineasEnProceso((prev) => {
            const newSet = new Set(prev)
            newSet.delete(linea.id)
            return newSet
          })
        }
      }

      if (erroresEncontrados.length > 0) {
        setError(`Errores encontrados: ${erroresEncontrados.join("; ")}`)
        toast({
          title: "Procesamiento completado con errores",
          description: `${lineasProcesadas} líneas procesadas correctamente, ${erroresEncontrados.length} con errores.`,
          variant: "destructive",
        })
      } else {
        toast({
          title: "Ejecución iniciada",
          description: `Se han procesado ${lineasProcesadas} líneas para automatización.`,
        })

        // Limpiar formulario solo si todo fue exitoso
        setLineas([])
      }

      // Recargar automatizaciones para mostrar los nuevos datos
      obtenerAutomatizaciones()
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error al procesar las líneas"
      setError(errorMessage)
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
      setLineasEnProceso(new Set()) // Limpiar todas las líneas en proceso
    }
  }

  return (
    <div className="space-y-6">
      {/* Header con botón de enviar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex items-center gap-2">
          <Zap className="h-6 w-6 text-blue-500" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Configuración de Líneas</h3>
            <p className="text-sm text-gray-500">Configure múltiples líneas para ejecución automática</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={agregarLinea} variant="outline" className="text-base bg-transparent">
            <Plus className="h-4 w-4 mr-2" />
            Agregar Línea
          </Button>
          <Button
            onClick={enviarDatos}
            disabled={isSubmitting || lineas.length === 0}
            className="bg-green-600 hover:bg-green-700 text-base"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin mr-2 h-4 w-4 border-t-2 border-b-2 border-white rounded-full"></div>
                Enviando...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Enviar ({lineas.length})
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error de validación</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-gray-500">Líneas configuradas</p>
                <p className="text-2xl font-bold">{lineas.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-gray-500">Promedio generaciones</p>
                <p className="text-2xl font-bold">
                  {lineas.length > 0
                    ? Math.round(lineas.reduce((sum, l) => sum + l.generaciones, 0) / lineas.length)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-purple-500" />
              <div>
                <p className="text-sm text-gray-500">Promedio eficiencia</p>
                <p className="text-2xl font-bold">
                  {lineas.length > 0
                    ? (lineas.reduce((sum, l) => sum + l.sum_min_trab, 0) / lineas.length).toFixed(1)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-orange-500" />
              <div>
                <p className="text-sm text-gray-500">Promedio tiempo ocioso</p>
                <p className="text-2xl font-bold">
                  {lineas.length > 0
                    ? (lineas.reduce((sum, l) => sum + l.tiempo_ocio, 0) / lineas.length).toFixed(1)
                    : 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Automatizaciones del día actual */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="h-5 w-5 text-blue-500" />
            Automatizaciones de Hoy
            <Badge variant="outline" className="ml-2">
              {automatizaciones.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingAutomatizaciones ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-blue-500 rounded-full"></div>
              <span className="ml-2 text-gray-500">Cargando automatizaciones...</span>
            </div>
          ) : automatizaciones.length > 0 ? (
            <div className="grid gap-4">
              {automatizaciones.map((auto, index) => (
                <Card
                  key={`${auto.id_datos}-${index}`}
                  className={`border-l-4 ${
                    auto.hay_error === false
                      ? "border-l-green-500 bg-green-50 dark:bg-green-900/10"
                      : "border-l-red-500 bg-red-50 dark:bg-red-900/10"
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-6">
                        <div className="flex flex-col">
                          <Badge variant="outline" className="text-sm w-fit mb-2">
                            Línea {auto.linea}
                          </Badge>
                          <p className="text-xs text-gray-500">{new Date(auto.fecha_auto).toLocaleTimeString()}</p>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500 text-xs">Generaciones</p>
                            <p className="font-semibold">{auto.generaciones}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs">Eficiencia</p>
                            <p className="font-semibold">{auto.sum_min_trab}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs">T. Ocioso</p>
                            <p className="font-semibold">{auto.tiempo_ocio}</p>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs">Paq. Term.</p>
                            <p className="font-semibold">{auto.sum_min_prod_paqs_terminados}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {auto.hay_error === false ? (
                          <Badge className="bg-green-100 text-green-800 border-green-200 hover:bg-green-200">
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              Sin errores
                            </div>
                          </Badge>
                        ) : (
                          <>
                            <Badge className="bg-red-100 text-red-800 border-red-200 hover:bg-red-200">
                              <div className="flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" />
                                Con errores
                              </div>
                            </Badge>
                            <Button
                              size="sm"
                              onClick={() => verGrafoConErrores(auto.id_datos, auto.linea)}
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              Ver Grafo
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-lg font-medium mb-2">No hay automatizaciones hoy</p>
              <p className="text-sm">Las automatizaciones aparecerán aquí una vez que envíes líneas</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lista de líneas configuradas */}
      {lineas.length > 0 ? (
        <div className="space-y-4">
          {lineas.map((linea, index) => (
            <Card key={linea.id} className="border-l-4 border-l-blue-500">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Badge variant="outline" className="text-sm">
                      #{index + 1}
                    </Badge>
                    Configuración de Línea
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => eliminarLinea(linea.id)}
                    disabled={lineasEnProceso.has(linea.id)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-50"
                  >
                    {lineasEnProceso.has(linea.id) ? (
                      <div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-blue-500 rounded-full"></div>
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* Número de línea */}
                  <div className="space-y-2">
                    <Label htmlFor={`linea-${linea.id}`} className="text-sm font-medium">
                      Número de Línea
                    </Label>
                    <Input
                      id={`linea-${linea.id}`}
                      type="text"
                      placeholder="Ej: 41"
                      value={linea.linea}
                      onChange={(e) => actualizarLinea(linea.id, "linea", e.target.value)}
                      className="text-base"
                    />
                  </div>

                  {/* Sum min trabajo (Eficiencia) */}
                  <div className="space-y-2">
                    <Label htmlFor={`sum_min_trab-${linea.id}`} className="text-sm font-medium">
                      Eficiencia
                    </Label>
                    <Input
                      id={`sum_min_trab-${linea.id}`}
                      type="number"
                      min="1"
                      max="10"
                      value={linea.sum_min_trab}
                      onChange={(e) => actualizarLinea(linea.id, "sum_min_trab", e.target.value)}
                      className="text-base"
                    />
                  </div>

                  {/* Tiempo ocio (Tiempo Ocioso) */}
                  <div className="space-y-2">
                    <Label htmlFor={`tiempo_ocio-${linea.id}`} className="text-sm font-medium">
                      Tiempo Ocioso
                    </Label>
                    <Input
                      id={`tiempo_ocio-${linea.id}`}
                      type="number"
                      min="1"
                      max="10"
                      value={linea.tiempo_ocio}
                      onChange={(e) => actualizarLinea(linea.id, "tiempo_ocio", e.target.value)}
                      className="text-base"
                    />
                  </div>

                  {/* Sum min prod paqs terminados (Paq. Terminados) */}
                  <div className="space-y-2">
                    <Label htmlFor={`sum_min_prod_paqs_terminados-${linea.id}`} className="text-sm font-medium">
                      Paq. Terminados
                    </Label>
                    <Input
                      id={`sum_min_prod_paqs_terminados-${linea.id}`}
                      type="number"
                      min="1"
                      max="10"
                      value={linea.sum_min_prod_paqs_terminados}
                      onChange={(e) => actualizarLinea(linea.id, "sum_min_prod_paqs_terminados", e.target.value)}
                      className="text-base"
                    />
                  </div>

                  {/* Generaciones */}
                  <div className="space-y-2">
                    <Label htmlFor={`generaciones-${linea.id}`} className="text-sm font-medium">
                      Generaciones
                    </Label>
                    <Input
                      id={`generaciones-${linea.id}`}
                      type="number"
                      min="1"
                      value={linea.generaciones}
                      onChange={(e) => actualizarLinea(linea.id, "generaciones", e.target.value)}
                      className="text-base"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <Settings className="h-16 w-16 text-gray-400" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No hay líneas configuradas</h3>
                <p className="text-gray-500 mb-4">
                  Comience agregando una línea para configurar la ejecución automática
                </p>
                <Button onClick={agregarLinea} className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar Primera Línea
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
