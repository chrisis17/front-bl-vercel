"use client"

import { useState, useEffect, useMemo, useCallback, forwardRef, useImperativeHandle, useRef } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Save, Loader2, Package, Search, CheckSquare, Square, X, AlertTriangle, LayoutGrid, Plus, ChevronsUpDown, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { GrafoVisualizador } from "@/components/grafo-visualizador"

// Agregar estos imports al inicio del archivo
import { UserPlus, UserMinus, User } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
// Agregar después de las importaciones existentes
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

// Tipos de datos
interface Conexion {
  activo: boolean
  id_especifica: string
  id_especifica_siguiente: string
  id_tarifado: string
  id_estilo_cliente?: string
  color?: string // Nuevo campo para identificar nodos adicionales
  id_orden_costura?: string
}

interface Paquete {
  activo: boolean
  id_orden_costura: string
  id_paquete: string
  id_tarifado: string
  numero_prendas: number
  seleccionado?: boolean
}

interface ErrorEspecifica {
  activo: boolean
  descripcion: string
  id_especifica: string
  id_tarifado: string
  id_orden_costura?: string
}

interface Errores {
  especificas_fuera_tarifado: ErrorEspecifica[]
  especificas_sin_operario: ErrorEspecifica[]
  especificas_sin_tiempo_asignado: ErrorEspecifica[] // Nuevo tipo de error
}

interface Especifica {
  activo: boolean
  descripcion: string
  id_especifica: string
  tiempo_estandar: number
}

interface Tarifado {
  activo: boolean
  id_estilo_cliente: string
  id_tarifado: string
}

interface Operador {
  activo: boolean
  id_operador: string
  nombre: string
}

// Agregar interfaz para operador-específica
interface OperadorEspecifica {
  activo: boolean
  id_operador: string
  id_especifica: string
  eficiencia: number
}

interface VarianteEspecifica {
  id_especifica: string
  descripcion: string
  variante: number
  tiempo_estandar: number
}

interface ApiResponse {
  id: string
  tarifado_especifica_siguiente: Conexion[]
  paquetes: {
    [key: string]: Paquete
  }
  errores: Errores
  especificas: {
    [key: string]: Especifica
  }
  tarifados: {
    [key: string]: Tarifado
  }
  operadores: {
    [key: string]: Operador
  }
  // Agregar operador_especificas al ApiResponse
  operador_especificas?: {
    [key: string]: OperadorEspecifica
  }
}

// Interfaces para el historial - RESTAURADAS
interface CambioHistorial {
  tipo:
    | "eliminar_especifica"
    | "agregar_especifica"
    | "agregar_arista"
    | "eliminar_arista"
    | "cambiar_especifica"
    | "agregar_operario_especifica"
    | "eliminar_operario_especifica"
  id_especifica?: string
  id_especifica_siguiente?: string
  id_especifica_nuevo?: string
  descripcion?: string
  tiempo_estandar?: number
  operarios?: string[]
}

interface HistorialLocal {
  id_tarifado: string
  paquetes: string[]
  cambios: CambioHistorial[]
}

interface GrafoContainerProps {
  onErroresLoaded?: (cantidadErrores: number, mostrarErroresFunc: () => void) => void
}




// Interfaz para las funciones expuestas via ref
export interface GrafoContainerRef {
  buscarPaquete: (idPaquete: string) => void
}

export const GrafoContainer = forwardRef<GrafoContainerRef, GrafoContainerProps>(({ onErroresLoaded }, ref) => {
  const [estiloCliente, setEstiloCliente] = useState<string>("todos")
  const [tarifado, setTarifado] = useState<string>("")
  const [estilosClienteDisponibles, setEstilosClienteDisponibles] = useState<Array<{ id: string; nombre: string }>>([])
  const [tarifadosDisponibles, setTarifadosDisponibles] = useState<Array<{ id: string; nombre: string }>>([])
  const [tarifadosData, setTarifadosData] = useState<{ [key: string]: Tarifado }>({})
  const [paquetes, setPaquetes] = useState<Paquete[]>([])
  const [paquetesFiltrados, setPaquetesFiltrados] = useState<Paquete[]>([])
  const [mostrarGrafo, setMostrarGrafo] = useState<boolean>(false)
  const [editandoPaquetes, setEditandoPaquetes] = useState<boolean>(true)
  const [conexiones, setConexiones] = useState<Conexion[]>([])
  const [datosApi, setDatosApi] = useState<Conexion[]>([])
  const [cargandoDatos, setCargandoDatos] = useState<boolean>(false)
  const [errorApi, setErrorApi] = useState<string>("")
  const [busquedaPaquete, setBusquedaPaquete] = useState<string>("")
  const [errores, setErrores] = useState<Errores | null>(null)
  const [mostrandoErrores, setMostrandoErrores] = useState<boolean>(false)
  const [paquetesMap, setPaquetesMap] = useState<Map<string, Paquete>>(new Map())
  const [especificas, setEspecificas] = useState<{ [key: string]: Especifica }>({})
  const [operadores, setOperadores] = useState<{ [key: string]: Operador }>({})
  const [apiId, setApiId] = useState<string>("")
  const [lineId, setLineId] = useState<string | null>(null)
  const [busquedaTarifado, setBusquedaTarifado] = useState("")
  const hasAutoScrolled = useRef(false);
  const [stopEffect, setStopEffect] = useState(false)


  // Agregar estado para operador_especificas
  const [operadorEspecificas, setOperadorEspecificas] = useState<{ [key: string]: OperadorEspecifica }>({})

  // Estado para controlar si hay cambios sin guardar
  const [hayCambiosSinGuardar, setHayCambiosSinGuardar] = useState<boolean>(false)

  // Estado para validación del grafo
  const [grafoEsValido, setGrafoEsValido] = useState<boolean>(true)

  // Estado para el guardado
  const [guardandoCambios, setGuardandoCambios] = useState<boolean>(false)

  // Estado para el historial local - RESTAURADO
  const [historialLocal, setHistorialLocal] = useState<HistorialLocal | null>(null)

  // Agregar después de los otros estados
  const [dialogoOperadorAbierto, setDialogoOperadorAbierto] = useState<boolean>(false)
  const [especificaPreseleccionada, setEspecificaPreseleccionada] = useState<string>("")

  // Agregar un nuevo estado para controlar la carga automática
  const [cargaAutomaticaCompletada, setCargaAutomaticaCompletada] = useState<boolean>(false)

  // Ref para comunicarse con el GrafoVisualizador
  const grafoVisualizadorRef = useRef<{
    agregarNodoAdicional: (motivo: string) => void
    agregarNodoEspecifica: (variante: VarianteEspecifica) => void
    reorganizarGrafo: () => void
    mostrarPopupAdicional: () => void
  } | null>(null)

  // Agregar después de las otras declaraciones de useRef
  const grafoContainerRef = useRef<HTMLDivElement>(null)

  // Función para inicializar el historial - RESTAURADA
  const inicializarHistorial = useCallback(() => {
    if (!tarifado) return

    const paquetesSeleccionados = paquetesFiltrados.filter((p) => p.seleccionado).map((p) => p.id_paquete)

    const nuevoHistorial: HistorialLocal = {
      id_tarifado: tarifado,
      paquetes: paquetesSeleccionados,
      cambios: [],
    }

    setHistorialLocal(nuevoHistorial)
  }, [tarifado, paquetesFiltrados])

  // Función para registrar un cambio en el historial - RESTAURADA
  const registrarCambio = useCallback(
    (cambio: CambioHistorial) => {
      if (!historialLocal) return

      const nuevoHistorial = {
        ...historialLocal,
        cambios: [...historialLocal.cambios, cambio],
      }

      setHistorialLocal(nuevoHistorial)
      setHayCambiosSinGuardar(true)

    },
    [historialLocal],
  )

  // Funciones específicas para registrar cada tipo de cambio - RESTAURADAS
  const registrarEliminarEspecifica = useCallback(
    (idEspecifica: string) => {
      registrarCambio({
        tipo: "eliminar_especifica",
        id_especifica: idEspecifica,
      })
    },
    [registrarCambio],
  )

  const registrarAgregarEspecifica = useCallback(
    (idEspecifica: string, descripcion: string, tiempoEstandar: number) => {
      registrarCambio({
        tipo: "agregar_especifica",
        id_especifica: idEspecifica,
        descripcion: descripcion,
        tiempo_estandar: tiempoEstandar,
      })
    },
    [registrarCambio],
  )

  const registrarAgregarArista = useCallback(
    (idEspecifica: string, idEspecificaSiguiente: string) => {
      registrarCambio({
        tipo: "agregar_arista",
        id_especifica: idEspecifica,
        id_especifica_siguiente: idEspecificaSiguiente,
      })
    },
    [registrarCambio],
  )

  const registrarEliminarArista = useCallback(
    (idEspecifica: string, idEspecificaSiguiente: string) => {
      registrarCambio({
        tipo: "eliminar_arista",
        id_especifica: idEspecifica,
        id_especifica_siguiente: idEspecificaSiguiente,
      })
    },
    [registrarCambio],
  )

  const registrarCambiarEspecifica = useCallback(
    (idEspecifica: string, idEspecificaNuevo: string, descripcion: string, tiempoEstandar: number) => {
      registrarCambio({
        tipo: "cambiar_especifica",
        id_especifica: idEspecifica,
        id_especifica_nuevo: idEspecificaNuevo,
        descripcion: descripcion,
        tiempo_estandar: tiempoEstandar,
      })
    },
    [registrarCambio],
  )

  const registrarAgregarOperario = useCallback(
    (idEspecifica: string, operarios: string[]) => {
      registrarCambio({
        tipo: "agregar_operario_especifica",
        id_especifica: idEspecifica,
        operarios: operarios,
      })
    },
    [registrarCambio],
  )

  const registrarEliminarOperario = useCallback(
    (idEspecifica: string, operarios: string[]) => {
      registrarCambio({
        tipo: "eliminar_operario_especifica",
        id_especifica: idEspecifica,
        operarios: operarios,
      })
    },
    [registrarCambio],
  )

  // Filtrar tarifados según el estilo cliente seleccionado
  const tarifadosFiltradosPorEstilo = useMemo(() => {
    if (estiloCliente === "todos") {
      return tarifadosDisponibles
    }

    // Filtrar tarifados que pertenecen al estilo cliente seleccionado
    return tarifadosDisponibles.filter((tarifado) => {
      const tarifadoData = tarifadosData[tarifado.id]
      return tarifadoData && tarifadoData.id_estilo_cliente === estiloCliente
    })
  }, [estiloCliente, tarifadosDisponibles, tarifadosData])

  const tarifadosFiltradosPorEstiloYBusqueda = useMemo(() => {
    let filtrados = tarifadosDisponibles

    if (estiloCliente !== "todos") {
      filtrados = filtrados.filter((tarifado) => {
        const tarifadoData = tarifadosData[tarifado.id]
        return tarifadoData && tarifadoData.id_estilo_cliente === estiloCliente
      })
    }

    if (busquedaTarifado) {
      const termino = busquedaTarifado.toLowerCase()
      filtrados = filtrados.filter((tarifado) => tarifado.nombre.toLowerCase().includes(termino))
    }

    return filtrados
  }, [estiloCliente, tarifadosDisponibles, tarifadosData, busquedaTarifado])

  // Filtrar paquetes según la búsqueda
  const paquetesFiltradosPorBusqueda = useMemo(() => {
    if (!busquedaPaquete.trim()) return paquetesFiltrados

    const busquedaLower = busquedaPaquete.toLowerCase()
    return paquetesFiltrados.filter(
      (paquete) =>
        paquete.id_paquete.toLowerCase().includes(busquedaLower) ||
        paquete.id_orden_costura.toLowerCase().includes(busquedaLower),
    )
  }, [paquetesFiltrados, busquedaPaquete])

  // Función para mostrar errores (memoizada para evitar recreaciones)
  const mostrarErrores = useCallback(() => {
    setMostrandoErrores(true)
  }, [])

  // Calcular cantidad total de errores
  const cantidadTotalErrores = useMemo(() => {
    if (!errores) return 0
    return (
      (errores.especificas_fuera_tarifado?.length || 0) +
      (errores.especificas_sin_operario?.length || 0) +
      (errores.especificas_sin_tiempo_asignado?.length || 0)
    )
  }, [errores])

  // Función para buscar paquete - SOLO se ejecuta cuando se llama explícitamente
  const buscarPaquete = useCallback(
    (idPaquete: string) => {
      // Validar que el input no esté vacío
      if (!idPaquete || !idPaquete.trim()) {
        return // No hacer nada si está vacío
      }

      // Buscar el paquete en el Map para acceso más rápido
      const paqueteEncontrado = paquetesMap.get(idPaquete.trim())

      if (paqueteEncontrado) {
        // Encontrar el estilo cliente del tarifado del paquete
        const tarifadoData = tarifadosData[paqueteEncontrado.id_tarifado]
        if (tarifadoData) {
          setEstiloCliente(tarifadoData.id_estilo_cliente)
        }

        // Cambiar al tarifado del paquete encontrado
        setTarifado(paqueteEncontrado.id_tarifado)

        // Filtrar paquetes por el tarifado del paquete encontrado
        const paquetesDeTarifado = paquetes
          .filter((paquete) => paquete.id_tarifado === paqueteEncontrado.id_tarifado)
          .map((paquete) => ({
            ...paquete,
            seleccionado: paquete.id_paquete === idPaquete.trim(), // Marcar solo el paquete buscado
          }))

        setPaquetesFiltrados(paquetesDeTarifado)
        setMostrarGrafo(false)
        setEditandoPaquetes(true)
        setBusquedaPaquete("") // Limpiar búsqueda interna
      } else {
        alert(`No se encontró el paquete ${idPaquete}`)
      }
    },
    [paquetes, paquetesMap, tarifadosData],
  )

  // Exponer la función buscarPaquete via ref
  useImperativeHandle(
    ref,
    () => ({
      buscarPaquete,
    }),
    [buscarPaquete],
  )

  // Función para manejar cambios en el grafo
  const handleGrafoChange = useCallback(() => {
    setHayCambiosSinGuardar(true)
  }, [])

  // Función para manejar validación del grafo
  const handleValidacionGrafo = useCallback((esValido: boolean) => {
    setGrafoEsValido(esValido)
  }, [])

  // Función para reorganizar el grafo
  const reorganizarGrafo = () => {
    if (grafoVisualizadorRef.current?.reorganizarGrafo) {
      grafoVisualizadorRef.current.reorganizarGrafo()
    }
  }

  // Función para mostrar el popup de adicional
  const mostrarPopupAdicional = () => {
    if (grafoVisualizadorRef.current?.mostrarPopupAdicional) {
      grafoVisualizadorRef.current.mostrarPopupAdicional()
    }
  }

  // Agregar después de las otras funciones
  const handleClickError = useCallback(
    async (error: ErrorEspecifica, tipoError: "fuera_tarifado" | "sin_operario" | "sin_tiempo_asignado") => {
      if (tipoError === "sin_operario") {
        // Cerrar modal de errores
        setMostrandoErrores(false)

        // Preseleccionar la específica del error
        setEspecificaPreseleccionada(error.id_especifica)

        // Abrir diálogo de agregar operador
        setDialogoOperadorAbierto(true)
      } else if (tipoError === "fuera_tarifado" || tipoError === "sin_tiempo_asignado") {
        // Cerrar modal de errores
        setMostrandoErrores(false)

        try {
          // Configurar el tarifado del error
          const tarifadoError = error.id_tarifado

          // Encontrar el estilo cliente del tarifado
          const tarifadoData = tarifadosData[tarifadoError]
          if (tarifadoData) {
            setEstiloCliente(tarifadoData.id_estilo_cliente)
          }

          // Configurar el tarifado
          setTarifado(tarifadoError)

          let paquetesASeleccionar: string[] = []

          if (tipoError === "fuera_tarifado") {
            // Para errores fuera de tarifado, obtener paquetes específicos del endpoint
            if (!lineId) {
              alert("Error: No se encontró el ID de la línea")
              return
            }

            const response = await fetch(
              `http://128.0.17.6:4001/api/paquetes/${lineId}/${tarifadoError}/${error.id_especifica}`,
            )

            if (!response.ok) {
              throw new Error(`Error HTTP: ${response.status}`)
            }

            paquetesASeleccionar = await response.json()
          } else {
            // Para errores sin tiempo asignado, seleccionar todos los paquetes del tarifado
            paquetesASeleccionar = paquetes
              .filter((paquete) => paquete.id_tarifado === tarifadoError)
              .map((paquete) => paquete.id_paquete)
          }

          // Filtrar y configurar paquetes del tarifado
          const paquetesDeTarifado = paquetes
            .filter((paquete) => paquete.id_tarifado === tarifadoError)
            .map((paquete) => ({
              ...paquete,
              seleccionado: paquetesASeleccionar.includes(paquete.id_paquete),
            }))

          setPaquetesFiltrados(paquetesDeTarifado)

          // Mostrar mensaje informativo
          const tipoMensaje =
            tipoError === "fuera_tarifado" ? "específica fuera de tarifado" : "específica sin tiempo asignado"

          // alert(
          //   `Configurando grafo para ${tipoMensaje}:\n` +
          //     `• Específica: ${error.id_especifica}\n` +
          //     `• Tarifado: ${tarifadoError}\n` +
          //     `• Paquetes seleccionados: ${paquetesASeleccionar.length}\n\n` +
          //     `Obteniendo grafo automáticamente...`,
          // )

          // Esperar un momento para que se actualicen los estados
          setTimeout(() => {
            // Obtener el grafo automáticamente
            const conexionesFiltradas = datosApi.filter((c) => c.id_tarifado === tarifadoError)
            setConexiones(conexionesFiltradas)
            setMostrarGrafo(true)
            setEditandoPaquetes(false)
            setHayCambiosSinGuardar(false)

            // Para errores fuera de tarifado, agregar el nodo de error automáticamente
            if (tipoError === "fuera_tarifado") {
              setTimeout(() => {
                if (grafoVisualizadorRef.current?.agregarNodoEspecifica) {
                  // Crear la variante con los datos del error
                  const varianteError: VarianteEspecifica = {
                    id_especifica: error.id_especifica,
                    descripcion: error.descripcion,
                    variante: 0, // Variante 0 para errores
                    tiempo_estandar: 0, // Tiempo estándar 0 para errores
                  }

                  grafoVisualizadorRef.current.agregarNodoEspecifica(varianteError)
                }
              }, 1000) // Esperar 1 segundo para que el grafo se haya renderizado
            }

            // Scroll automático al grafo
            setTimeout(() => {
              if (grafoContainerRef.current) {
                grafoContainerRef.current.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                })
              }
            }, 100)

            // Inicializar historial
            setTimeout(() => {
              inicializarHistorial()
            }, 100)
          }, 500)
        } catch (error) {
          console.error("Error al procesar el error clickeado:", error)
          // alert(`Error al procesar: ${error instanceof Error ? error.message : "Error desconocido"}`)
        }
      }
    },
    [lineId, tarifadosData, paquetes, datosApi, grafoContainerRef, inicializarHistorial, grafoVisualizadorRef],
  )

  // Agregar función para refrescar errores
  const refrescarErrores = useCallback(async () => {
    if (!lineId) return

    try {
      const response = await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`)

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`)
      }

      const nuevosErrores: Errores = await response.json()
      setErrores(nuevosErrores)

    } catch (error) {
      console.error("Error al refrescar errores:", error)
    }
  }, [lineId])

  // Función para asignar operadores a una específica
  const asignarOperadores = useCallback(
    async (especificaId: string, operadoresData: Array<{ id_operario: string; eficiencia: number }>) => {
      if (!lineId) {
        // alert("Error: No se encontró el ID de la API")
        return
      }

      try {
        const response = await fetch(`http://128.0.17.6:4001/operador_especificas/${lineId}/${especificaId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(operadoresData),
        })

        if (!response.ok) {
          throw new Error(`Error HTTP: ${response.status}`)
        }

        // Registrar en el historial - RESTAURADO
        const operariosIds = operadoresData.map((op) => op.id_operario)
        registrarAgregarOperario(especificaId, operariosIds)

        // Mostrar mensaje de éxito
        alert(`Operadores asignados correctamente a la específica ${especificaId}`)
      } catch (error) {
        console.error("Error al asignar operadores:", error)
        alert(`Error al asignar operadores: ${error instanceof Error ? error.message : "Error desconocido"}`)
      }
    },
    [lineId, registrarAgregarOperario],
  )

  // Registrar errores cuando cambien
  useEffect(() => {
    if (onErroresLoaded && errores) {
      onErroresLoaded(cantidadTotalErrores, mostrarErrores)
    }
  }, [errores, cantidadTotalErrores, onErroresLoaded, mostrarErrores])

  // Cargar datos de la API al iniciar
  useEffect(() => {
    const cargarDatosApi = async () => {
      setCargandoDatos(false)
      setErrorApi("")

      // Obtener todos los query params de la URL
      const queryParams = new URLSearchParams(window.location.search)
      const currentLineId = queryParams.get("lineId")
      const idSolicitud = queryParams.get("idSolicitud")
      const lineParam = queryParams.get("line")
      const tarifadoParam = queryParams.get("tarifado")

      if (!currentLineId) {
        setErrorApi("No se encontró lineId en la URL")
        setCargandoDatos(false)
        return
      }

      setLineId(currentLineId)

      
      try {
        if (!stopEffect) {
          const response = await fetch(`http://128.0.17.6:4001/api/datos/${currentLineId}`)

          if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`)
          }

          const data: ApiResponse = await response.json()

          // Guardar el ID de la API
          if (data.id) {
            setApiId(data.id)
          }

          if (data.tarifado_especifica_siguiente && Array.isArray(data.tarifado_especifica_siguiente)) {
            setDatosApi(data.tarifado_especifica_siguiente)

            // Procesar tarifados y estilos cliente
            if (data.tarifados) {
              setTarifadosData(data.tarifados)

              // Extraer estilos cliente únicos
              const estilosClienteUnicos = [
                ...new Set(
                  Object.values(data.tarifados)
                    .filter((tarifado) => tarifado.activo)
                    .map((tarifado) => tarifado.id_estilo_cliente),
                ),
              ]

              const estilosClienteFormateados = estilosClienteUnicos.map((id) => ({
                id,
                nombre: id,
              }))

              setEstilosClienteDisponibles(estilosClienteFormateados)

              // Extraer tarifados únicos
              const tarifadosUnicos = Object.values(data.tarifados)
                .filter((tarifado) => tarifado.activo)
                .map((tarifado) => tarifado.id_tarifado)

              const tarifadosFormateados = tarifadosUnicos.map((id) => ({
                id,
                nombre: `Tarifado ${id}`,
              }))

              setTarifadosDisponibles(tarifadosFormateados)
            }

            // Procesar paquetes
            if (data.paquetes) {
              const paquetesArray = Object.values(data.paquetes)
                .filter((paquete) => paquete.activo)
                .map((paquete) => ({
                  ...paquete,
                  seleccionado: false,
                }))

              setPaquetes(paquetesArray)

              // Crear un Map para búsqueda rápida por ID
              const paquetesMapTemp = new Map<string, Paquete>()
              paquetesArray.forEach((paquete) => {
                paquetesMapTemp.set(paquete.id_paquete, paquete)
              })
              setPaquetesMap(paquetesMapTemp)
            }

            // Guardar especificas
            if (data.especificas) {
              setEspecificas(data.especificas)
            }

            // Guardar operadores
            if (data.operadores) {
              setOperadores(data.operadores)
            }

            // Guardar operador_especificas
            if (data.operador_especificas) {
              setOperadorEspecificas(data.operador_especificas)
            }

            // Guardar errores
            if (data.errores) {
              setErrores(data.errores)
            }

            // setear tarifados
            if (data.tarifados) {
              setTarifadosData(data.tarifados)
            }

            setCargandoDatos(false);

            // NUEVA LÓGICA: Si viene de una solicitud, ejecutar carga automática
            if (idSolicitud && tarifadoParam && data.tarifados && data.paquetes) {

              // Buscar el tarifado en los datos
              const tarifadoData = data.tarifados[tarifadoParam]
              if (tarifadoData) {
                // Configurar estilo cliente
                setEstiloCliente(tarifadoData.id_estilo_cliente)

                // Configurar tarifado
                setTarifado(tarifadoParam)

                // Filtrar y seleccionar TODOS los paquetes del tarifado
                const paquetesDelTarifado = Object.values(data.paquetes)
                  .filter((paquete) => paquete.activo && paquete.id_tarifado === tarifadoParam)
                  .map((paquete) => ({
                    ...paquete,
                    seleccionado: true, // Seleccionar TODOS los paquetes
                  }))

                setPaquetesFiltrados(paquetesDelTarifado)

                // Marcar que la carga automática debe ejecutarse
                setTimeout(() => {
                  // Filtrar conexiones por tarifado
                  const conexionesFiltradas = data.tarifado_especifica_siguiente.filter(
                    (c) => c.id_tarifado === tarifadoParam,
                  )
                  setConexiones(conexionesFiltradas)
                  setMostrarGrafo(true)
                  setEditandoPaquetes(false)
                  setHayCambiosSinGuardar(false)
                  setCargaAutomaticaCompletada(true)

                  // Scroll automático al grafo (solo si no se ha hecho antes)
                  if (!hasAutoScrolled.current && grafoContainerRef.current) {
                    hasAutoScrolled.current = true;
                    grafoContainerRef.current.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    })
                  }

                  // Inicializar historial
                  setTimeout(() => {
                    inicializarHistorial()
                  }, 100)

                }, 1000) // Esperar 1 segundo para que se rendericen los componentes
              } else {
                console.error("No se encontró el tarifado especificado:", tarifadoParam)
              }
            }
            setStopEffect(true) // Detener el efecto para evitar recargas innecesarias
          } else {
            throw new Error("Estructura de datos inesperada")
          }
        }
      } catch (error) {
        console.error("Error al cargar datos de la API:", error)
        setErrorApi(error instanceof Error ? error.message : "Error desconocido")

        // Fallback a datos de ejemplo en caso de error
        const estilosEjemplo = [
          { id: "PH8259-20", nombre: "PH8259-20" },
          { id: "L1212-51", nombre: "L1212-51" },
        ]
        setEstilosClienteDisponibles(estilosEjemplo)

        const tarifadosEjemplo = [
          { id: "27840", nombre: "Tarifado 27840" },
          { id: "27841", nombre: "Tarifado 27841" },
          { id: "27842", nombre: "Tarifado 27842" },
          { id: "27663", nombre: "Tarifado 27663" },
        ]
        setTarifadosDisponibles(tarifadosEjemplo)
      } finally {
        setCargandoDatos(false)
      }
    }

    cargarDatosApi()
  }, [grafoContainerRef, inicializarHistorial])

  // Cargar historial cuando cambie el tarifado - RESTAURADO
  useEffect(() => {
    if (tarifado && mostrarGrafo) {
      inicializarHistorial()
    }
  }, [tarifado, mostrarGrafo, inicializarHistorial])

  const handleEstiloClienteChange = (value: string) => {
    setEstiloCliente(value)
    setTarifado("") // Limpiar tarifado al cambiar estilo cliente
    setMostrarGrafo(false)
    setPaquetesFiltrados([])
    setBusquedaTarifado("")
  }

  const handleTarifadoChange = (value: string) => {
    setTarifado(value)
    setMostrarGrafo(false)
    setBusquedaPaquete("") // Limpiar búsqueda al cambiar de tarifado

    // Filtrar paquetes por el tarifado seleccionado
    const paquetesFiltrados = paquetes
      .filter((paquete) => paquete.id_tarifado === value)
      .map((paquete) => ({
        ...paquete,
        seleccionado: false,
      }))

    setPaquetesFiltrados(paquetesFiltrados)
  }

  const togglePaquete = (id: string) => {
    if (!editandoPaquetes && mostrarGrafo) return

    setPaquetesFiltrados(
      paquetesFiltrados.map((p) => (p.id_paquete === id ? { ...p, seleccionado: !p.seleccionado } : p)),
    )
  }

  const marcarTodos = () => {
    if (!editandoPaquetes && mostrarGrafo) return

    const idsFiltrados = new Set(paquetesFiltradosPorBusqueda.map((p) => p.id_paquete))

    setPaquetesFiltrados(
      paquetesFiltrados.map((p) => ({
        ...p,
        seleccionado: idsFiltrados.has(p.id_paquete) ? true : p.seleccionado,
      })),
    )
  }

  const desmarcarTodos = () => {
    if (!editandoPaquetes && mostrarGrafo) return

    const idsFiltrados = new Set(paquetesFiltradosPorBusqueda.map((p) => p.id_paquete))

    setPaquetesFiltrados(
      paquetesFiltrados.map((p) => ({
        ...p,
        seleccionado: idsFiltrados.has(p.id_paquete) ? false : p.seleccionado,
      })),
    )
  }

  const obtenerGrafo = () => {
    if (!tarifado || datosApi.length === 0) return

    // Solo filtrar conexiones por tarifado seleccionado
    const conexionesFiltradas = datosApi.filter((c) => c.id_tarifado === tarifado)
    setConexiones(conexionesFiltradas)
    setMostrarGrafo(true)
    setEditandoPaquetes(false)
    setHayCambiosSinGuardar(false)

    // Scroll automático al grafo
    setTimeout(() => {
      if (grafoContainerRef.current) {
        grafoContainerRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        })
      }
    }, 100)

    // Inicializar historial después de un pequeño delay
    setTimeout(() => {
      inicializarHistorial()
    }, 100)
  }

  const modificarPaquetes = () => {
    setEditandoPaquetes(true)
  }

  const guardarPaquetes = () => {
    setEditandoPaquetes(false)
  }

  // Función de guardado RESTAURADA con historial y refrescar errores
  const guardarCambios = async () => {
    // if (!historialLocal || !lineId) {
    //   alert("Error: No se encontró el historial o el ID de la línea")
    //   return
    // }

    setGuardandoCambios(true)

    try {
      // ENDPOINT CORREGIDO: http://128.0.17.6:4001/api/tarifados/${lineId}/cambiar/${tarifado}
      const response = await fetch(`http://128.0.17.6:4001/api/tarifados/${lineId}/cambiar/${tarifado}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(historialLocal),
      })

      if (!response.ok) {
        const errorData = await response.text()
        throw new Error(`Error HTTP ${response.status}: ${errorData}`)
      }

      const resultado = await response.json()
      
      // Si llegamos aquí, los cambios se guardaron correctamente
      alert("Cambios guardados correctamente en el backend")

      // Resetear estados
      setHayCambiosSinGuardar(false)
      setHistorialLocal(null)

      // Refrescar errores después de guardar cambios
      await refrescarErrores()

      // Recargar datos desde la API
      window.location.reload()
    } catch (error) {
      console.error("Error al guardar cambios:", error)
      alert(`Error al guardar cambios: ${error instanceof Error ? error.message : "Error desconocido"}`)
    } finally {
      setGuardandoCambios(false)
    }
  }

  const handleNuevaConexion = useCallback((conexion: Conexion) => {
    // Solo agregar la conexión al estado local
    setConexiones((prev) => [...prev, conexion])
    setHayCambiosSinGuardar(true)
  }, [])

  const handleEliminarConexion = useCallback((conexionAEliminar: Conexion) => {
    setConexiones((prev) =>
      prev.filter(
        (conexion) =>
          !(
            conexion.id_especifica === conexionAEliminar.id_especifica &&
            conexion.id_especifica_siguiente === conexionAEliminar.id_especifica_siguiente
          ),
      ),
    )
    setHayCambiosSinGuardar(true)
  }, [])

  // Determinar si el botón de guardar debe estar habilitado
  const puedeGuardarCambios = hayCambiosSinGuardar && grafoEsValido && !guardandoCambios

  // Agregar este componente antes del return final
  function OperadorDialog({
    operadores,
    especificas,
    tipo,
    abierto,
    onAbrirCambio,
    especificaInicial,
    onOperadorAsignado,
  }: {
    operadores: { [key: string]: Operador }
    especificas: { [key: string]: Especifica }
    tipo: "agregar" | "eliminar"
    abierto?: boolean
    onAbrirCambio?: (abierto: boolean) => void
    especificaInicial?: string
    onOperadorAsignado?: () => void
  }) {
    const [operadorId, setOperadorId] = useState<string>("")
    const [selectedEspecifica, setSelectedEspecifica] = useState<string>("")
    const [activeTab, setActiveTab] = useState<string>("operador")
    const [cargando, setCargando] = useState<boolean>(false)

    // Estado para múltiples operadores con eficiencias (solo para agregar)
    const [operadoresConEficiencia, setOperadoresConEficiencia] = useState<
      Array<{ id_operario: string; eficiencia: number }>
    >([{ id_operario: "", eficiencia: 80 }])

    // Estado para eliminar operador-específica (solo un operador)
    const [selectedOperador, setSelectedOperador] = useState<string>("")

    // Función para obtener operadores de una específica usando los datos iniciales
    const obtenerOperadoresDeEspecifica = useCallback(
      (especificaId: string) => {
        if (!especificaId) return []

        // Filtrar operador_especificas por específica y que estén activos
        const operadoresDeEspecifica = Object.values(operadorEspecificas)
          .filter((opEsp) => opEsp.id_especifica === especificaId && opEsp.activo)
          .map((opEsp) => ({
            id_operador: opEsp.id_operador,
            nombre: operadores[opEsp.id_operador]?.nombre || opEsp.id_operador,
            activo: true,
            eficiencia: opEsp.eficiencia,
          }))

        return operadoresDeEspecifica
      },
      [operadorEspecificas, operadores],
    )

    // Obtener operadores filtrados por específica seleccionada
    const operadoresFiltrados = useMemo(() => {
      if (tipo === "eliminar" && selectedEspecifica) {
        return obtenerOperadoresDeEspecifica(selectedEspecifica)
      }
      return []
    }, [tipo, selectedEspecifica, obtenerOperadoresDeEspecifica])

    // Obtener eficiencia del operador seleccionado
    const eficienciaOperadorSeleccionado = useMemo(() => {
      if (selectedOperador && selectedEspecifica) {
        const operadorEspecifica = Object.values(operadorEspecificas).find(
          (opEsp) =>
            opEsp.id_operador === selectedOperador && opEsp.id_especifica === selectedEspecifica && opEsp.activo,
        )
        return operadorEspecifica?.eficiencia || 0
      }
      return 0
    }, [selectedOperador, selectedEspecifica, operadorEspecificas])

    // Agregar useEffect para setear específica inicial
    useEffect(() => {
      if (especificaInicial && tipo === "agregar") {
        setSelectedEspecifica(especificaInicial)
        setActiveTab("operador-especifica") // Cambiar a la pestaña correcta
      }
    }, [especificaInicial, tipo])

    // FUNCIÓN PARA AGREGAR OPERADOR
    const handleSubmitOperador = async () => {
      if (!lineId) {
        alert("Error: No se encontró el ID de la línea")
        return
      }

      setCargando(true)

      try {
        if (tipo === "agregar") {
          if (!operadorId || operadorId.length !== 4) {
            alert("Por favor ingrese los 4 dígitos del operador")
            return
          }

          const fullOperadorId = `O00${operadorId}`

          const response = await fetch(`http://128.0.17.6:4001/api/operarios/${lineId}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id_operador: fullOperadorId,
            }),
          })

          if (!response.ok) {
            const errorData = await response.text()
            throw new Error(`Error HTTP ${response.status}: ${errorData}`)
          }

          alert(`Operador agregado exitosamente: ${fullOperadorId}`)
        } else {
          // Para eliminar, operadorId ya contiene el ID completo del operador seleccionado
          if (!operadorId) {
            alert("Por favor seleccione un operador")
            return
          }

          const response = await fetch(`http://128.0.17.6:4001/api/operarios/${lineId}/${operadorId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              activo: false,
            }),
          })

          if (!response.ok) {
            const errorData = await response.text()
            throw new Error(`Error HTTP ${response.status}: ${errorData}`)
          }

          alert(`Operador eliminado exitosamente: ${operadorId}`)
        }

        // Limpiar campos
        setOperadorId("")
      } catch (error) {
        console.error(`Error al ${tipo} operador:`, error)
        alert(`Error al ${tipo} operador: ${error instanceof Error ? error.message : "Error desconocido"}`)
      } finally {
        setCargando(false)
      }
    }

    // FUNCIÓN PARA AGREGAR OPERADOR-ESPECÍFICA
    const handleSubmitOperadorEspecifica = async () => {
      if (!selectedEspecifica) {
        alert("Por favor seleccione una específica")
        return
      }

      if (!lineId) {
        alert("Error: No se encontró el ID de la línea")
        return
      }

      setCargando(true)

      try {
        if (tipo === "agregar") {
          // Filtrar operadores válidos (no vacíos)
          const operadoresValidos = operadoresConEficiencia.filter((op) => op.id_operario.trim() !== "")

          if (operadoresValidos.length === 0) {
            alert("Debe seleccionar al menos un operador")
            return
          }

          // Verificar que no haya duplicados
          const idsOperadores = operadoresValidos.map((op) => op.id_operario)
          if (new Set(idsOperadores).size !== idsOperadores.length) {
            alert("No puede seleccionar el mismo operador múltiples veces")
            return
          }

          // Convertir eficiencias a decimal (normalizar)
          const operadoresNormalizados = operadoresValidos.map((op) => ({
            id_operador: op.id_operario,
            eficiencia: op.eficiencia / 100, // Normalizar de porcentaje a decimal
          }))

          // POST http://128.0.17.6:4001/api/operador_especificas/${lineId}/${id_especifica}
          const response = await fetch(
            `http://128.0.17.6:4001/api/operador_especificas/${lineId}/${selectedEspecifica}`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(operadoresNormalizados),
            },
          )

          if (!response.ok) {
            const errorData = await response.text()
            throw new Error(`Error HTTP ${response.status}: ${errorData}`)
          }

          alert(`Operadores asignados exitosamente a la específica ${selectedEspecifica}`)

          // Limpiar campos
          setSelectedEspecifica("")
          setOperadoresConEficiencia([{ id_operario: "", eficiencia: 80 }])
        } else {
          // ELIMINAR - solo un operador
          if (!selectedOperador) {
            alert("Por favor seleccione un operador")
            return
          }

          // Usar la eficiencia existente del operador
          const eficienciaActual = eficienciaOperadorSeleccionado

          // PUT http://128.0.17.6:4001/api/operador_especificas/${lineId}/${operador_id}/${especifica_id}
          const response = await fetch(
            `http://128.0.17.6:4001/api/operador_especificas/${lineId}/${selectedOperador}/${selectedEspecifica}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                eficiencia: eficienciaActual, // Usar eficiencia existente
                activo: false,
              }),
            },
          )

          if (!response.ok) {
            const errorData = await response.text()
            throw new Error(`Error HTTP ${response.status}: ${errorData}`)
          }

          alert(`Operador ${selectedOperador} eliminado exitosamente de la específica ${selectedEspecifica}`)

          // Limpiar campos
          setSelectedEspecifica("")
          setSelectedOperador("")
        }

        // En handleSubmitOperadorEspecifica, después del alert de éxito:
        if (onOperadorAsignado) {
          onOperadorAsignado()
        }
      } catch (error) {
        console.error(`Error al ${tipo} operador-específica:`, error)
        alert(`Error al ${tipo} operador-específica: ${error instanceof Error ? error.message : "Error desconocido"}`)
      } finally {
        setCargando(false)
      }
    }

    // Función para agregar un nuevo operador (solo para agregar)
    const agregarOperador = () => {
      setOperadoresConEficiencia([...operadoresConEficiencia, { id_operario: "", eficiencia: 80 }])
    }

    // Función para eliminar un operador (solo para agregar)
    const eliminarOperador = (index: number) => {
      if (operadoresConEficiencia.length > 1) {
        setOperadoresConEficiencia(operadoresConEficiencia.filter((_, i) => i !== index))
      }
    }

    // Función para cambiar el operador seleccionado (solo para agregar)
    const cambiarOperador = (index: number, operadorId: string) => {
      const nuevosOperadores = [...operadoresConEficiencia]
      nuevosOperadores[index].id_operario = operadorId
      setOperadoresConEficiencia(nuevosOperadores)
    }

    // Función para cambiar la eficiencia (solo para agregar)
    const cambiarEficiencia = (index: number, eficiencia: number) => {
      // Limitar la eficiencia entre 0 y 100
      const eficienciaLimitada = Math.min(Math.max(eficiencia, 0), 500)

      const nuevosOperadores = [...operadoresConEficiencia]
      nuevosOperadores[index].eficiencia = eficienciaLimitada
      setOperadoresConEficiencia(nuevosOperadores)
    }

    // Filtrar operadores activos
    const operadoresActivos = Object.values(operadores).filter((op) => op.activo)

    // Filtrar específicas activas
    const especificasActivas = Object.values(especificas).filter((esp) => esp.activo)

    return (
      <Dialog open={abierto} onOpenChange={onAbrirCambio}>
        <DialogTrigger asChild>
          <Button
            className={`flex items-center gap-2 ${
              tipo === "agregar" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {tipo === "agregar" ? <UserPlus size={18} /> : <UserMinus size={18} />}
            {tipo === "agregar" ? "Agregar Operador" : "Eliminar Operador"}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className={tipo === "agregar" ? "text-green-600" : "text-red-600"} />
              {tipo === "agregar" ? "Agregar Operador" : "Eliminar Operador"}
            </DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="operador">Operador</TabsTrigger>
              <TabsTrigger value="operador-especifica">Operador-Específica</TabsTrigger>
            </TabsList>

            <TabsContent value="operador" className="p-4">
              <div className="space-y-4">
                {tipo === "agregar" ? (
                  // Vista existente para agregar
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">ID de Operador:</label>
                      <div className="flex">
                        <div className="bg-gray-100 border border-r-0 border-gray-300 rounded-l-md px-3 py-2 text-gray-600">
                          O00
                        </div>
                        <Input
                          type="text"
                          placeholder="Últimos 4 dígitos"
                          value={operadorId}
                          onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, "").slice(0, 4)
                            setOperadorId(value)
                          }}
                          className="rounded-l-none"
                          maxLength={4}
                          disabled={cargando}
                        />
                      </div>
                    </div>
                    <Button
                      onClick={handleSubmitOperador}
                      className="w-full bg-green-600 hover:bg-green-700"
                      disabled={!operadorId || operadorId.length !== 4 || cargando}
                    >
                      {cargando ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Agregando...
                        </>
                      ) : (
                        "Agregar Operador"
                      )}
                    </Button>
                  </>
                ) : (
                  // Nueva vista para eliminar - selector de operadores
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">Seleccionar Operador:</label>
                      <Select value={operadorId} onValueChange={setOperadorId} disabled={cargando}>
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccione un operador para eliminar" />
                        </SelectTrigger>
                        <SelectContent>
                          {operadoresActivos.map((op) => (
                            <SelectItem key={op.id_operador} value={op.id_operador}>
                              <div className="flex flex-col">
                                <span className="font-medium">{op.id_operador}</span>
                                <span className="text-xs text-gray-600">{op.nombre}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      onClick={handleSubmitOperador}
                      className="w-full bg-red-600 hover:bg-red-700"
                      disabled={!operadorId || cargando}
                    >
                      {cargando ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Eliminando...
                        </>
                      ) : (
                        "Eliminar Operador"
                      )}
                    </Button>
                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="operador-especifica" className="p-4">
              <div className="space-y-4">
                {/* Selección de Específica */}
                <div>
                  <label className="block text-sm font-medium mb-2">Seleccionar Específica:</label>
                  <SearchableEspecificaSelect
                    value={selectedEspecifica}
                    onValueChange={(value) => {
                      setSelectedEspecifica(value)
                      setSelectedOperador("") // Limpiar operador seleccionado al cambiar específica
                    }}
                    especificas={especificasActivas.reduce((acc, esp) => {
                      acc[esp.id_especifica] = esp
                      return acc
                    }, {} as { [key: string]: Especifica })}
                    disabled={cargando}
                  />
                </div>

                {/* VISTA PARA AGREGAR - Múltiples operadores */}
                {tipo === "agregar" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">Operadores y Eficiencias:</label>
                      <Button
                        onClick={agregarOperador}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                        disabled={cargando}
                      >
                        <Plus size={16} />
                        Agregar Operador
                      </Button>
                    </div>

                    <div className="space-y-3 max-h-60 overflow-y-auto border rounded-md p-3">
                      {operadoresConEficiencia.map((operador, index) => (
                        <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
                          {/* Selector de Operador */}
                          <div className="flex-1">
                            <SearchableOperadorSelect
                              value={operador.id_operario}
                              onValueChange={(value) => cambiarOperador(index, value)}
                              operadores={operadoresActivos.reduce((acc, op) => {
                                acc[op.id_operador] = op
                                return acc
                              }, {} as { [key: string]: Operador })}
                              disabled={cargando}
                              placeholder="Seleccionar operador..."
                            />
                          </div>

                          {/* Input de Eficiencia */}
                          <div className="w-20 relative">
                            <Input
                              type="number"
                              value={operador.eficiencia}
                              onChange={(e) => cambiarEficiencia(index, Number.parseInt(e.target.value) || 0)}
                              className="pr-6 text-right text-sm h-10"
                              min="0"
                              max="500"
                              disabled={cargando}
                            />
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">
                              %
                            </span>
                          </div>

                          {/* Botón Eliminar */}
                          {operadoresConEficiencia.length > 1 && (
                            <Button
                              onClick={() => eliminarOperador(index)}
                              variant="outline"
                              size="sm"
                              className="h-10 w-10 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              disabled={cargando}
                            >
                              <X size={16} />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* VISTA PARA ELIMINAR - Un solo operador sin eficiencia editable */}
                {tipo === "eliminar" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Seleccionar Operador:</label>
                      <SearchableOperadorSelect
                        value={selectedOperador}
                        onValueChange={setSelectedOperador}
                        operadores={operadoresFiltrados.reduce((acc, op) => {
                          acc[op.id_operador] = op
                          return acc
                        }, {} as { [key: string]: Operador })}
                        disabled={cargando || !selectedEspecifica}
                        placeholder={
                          !selectedEspecifica
                            ? "Primero seleccione una específica"
                            : operadoresFiltrados.length === 0
                              ? "No hay operadores asignados a esta específica"
                              : "Seleccione un operador"
                        }
                      />
                    </div>

                    {/* Mostrar eficiencia actual (solo lectura) */}
                    {selectedOperador && eficienciaOperadorSeleccionado > 0 && (
                      <div className="bg-gray-50 border rounded-md p-3">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Eficiencia actual:</label>
                        <div className="text-lg font-semibold text-gray-900">
                          {Math.round(eficienciaOperadorSeleccionado * 100)}%
                        </div>
                        <div className="text-xs text-gray-500">
                          Esta eficiencia se mantendrá al desactivar el operador
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Botón de Acción */}
                <Button
                  onClick={handleSubmitOperadorEspecifica}
                  className={`w-full ${
                    tipo === "agregar" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                  }`}
                  disabled={
                    !selectedEspecifica ||
                    cargando ||
                    (tipo === "agregar"
                      ? operadoresConEficiencia.filter((op) => op.id_operario.trim() !== "").length === 0
                      : !selectedOperador)
                  }
                >
                  {cargando ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {tipo === "agregar" ? "Asignando..." : "Eliminando..."}
                    </>
                  ) : tipo === "agregar" ? (
                    "Asignar Operadores a Específica"
                  ) : (
                    "Eliminar Operador de Específica"
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    )
  }

  // Componente para Select con búsqueda de Específicas
interface SearchableEspecificaSelectProps {
  value: string
  onValueChange: (value: string) => void
  especificas: { [key: string]: Especifica }
  placeholder?: string
  disabled?: boolean
}

const SearchableEspecificaSelect = ({
  value,
  onValueChange,
  especificas,
  placeholder = "Seleccione una específica",
  disabled = false,
}: SearchableEspecificaSelectProps) => {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  const especificasFiltradas = useMemo(() => {
    if (!searchTerm) return Object.values(especificas)

    return Object.values(especificas).filter((esp) => {
      const searchLower = searchTerm.toLowerCase()
      return (
        esp.id_especifica.toLowerCase().includes(searchLower) ||
        esp.descripcion.toLowerCase().includes(searchLower)
      )
    })
  }, [especificas, searchTerm])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          {value
            ? `${especificas[value]?.id_especifica} - ${especificas[value]?.descripcion}`
            : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar por código o descripción..."
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
          <CommandList>
            <CommandEmpty>No se encontraron específicas</CommandEmpty>
            <CommandGroup>
              {especificasFiltradas.map((esp) => (
                <CommandItem
                  key={esp.id_especifica}
                  value={`${esp.id_especifica} ${esp.descripcion}`}
                  onSelect={() => {
                    onValueChange(esp.id_especifica)
                    setOpen(false)
                    setSearchTerm("")
                  }}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{esp.id_especifica}</span>
                    <span className="text-xs text-gray-600">{esp.descripcion}</span>
                  </div>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4",
                      value === esp.id_especifica ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// Componente para Select con búsqueda de Operadores
interface SearchableOperadorSelectProps {
  value: string
  onValueChange: (value: string) => void
  operadores: { [key: string]: Operador }
  placeholder?: string
  disabled?: boolean
}

const SearchableOperadorSelect = ({
  value,
  onValueChange,
  operadores,
  placeholder = "Seleccione un operador",
  disabled = false,
}: SearchableOperadorSelectProps) => {
  const [open, setOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

  const operadoresFiltrados = useMemo(() => {
    if (!searchTerm) return Object.values(operadores)

    return Object.values(operadores).filter((op) => {
      const searchLower = searchTerm.toLowerCase()
      return (
        op.id_operador.toLowerCase().includes(searchLower) ||
        op.nombre.toLowerCase().includes(searchLower)
      )
    })
  }, [operadores, searchTerm])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          {value
            ? `${operadores[value]?.id_operador} - ${operadores[value]?.nombre}`
            : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar por código o nombre..."
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
          <CommandList>
            <CommandEmpty>No se encontraron operadores</CommandEmpty>
            <CommandGroup>
              {operadoresFiltrados.map((op) => (
                <CommandItem
                  key={op.id_operador}
                  value={`${op.id_operador} ${op.nombre}`}
                  onSelect={() => {
                    onValueChange(op.id_operador)
                    setOpen(false)
                    setSearchTerm("")
                  }}
                >
                  <div className="flex flex-col">
                    <span className="font-medium">{op.id_operador}</span>
                    <span className="text-xs text-gray-600">{op.nombre}</span>
                  </div>
                  <Check
                    className={cn(
                      "ml-auto h-4 w-4",
                      value === op.id_operador ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-3xl font-bold">Grafo de Conexiones</h1>
        <div className="flex items-center gap-3">
          {historialLocal && historialLocal.cambios.length > 0 && (
            <div className="text-sm text-gray-600">Cambios registrados: {historialLocal.cambios.length}</div>
          )}
          <OperadorDialog
            operadores={operadores}
            especificas={especificas}
            tipo="agregar"
            abierto={dialogoOperadorAbierto}
            onAbrirCambio={setDialogoOperadorAbierto}
            especificaInicial={especificaPreseleccionada}
            onOperadorAsignado={refrescarErrores}
          />
          <OperadorDialog operadores={operadores} especificas={especificas} tipo="eliminar" />
        </div>
      </div>

      {errorApi && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          <p>
            <strong>Error al cargar datos:</strong> {errorApi}
          </p>
          <p className="text-sm mt-1">Se están usando datos de ejemplo como respaldo.</p>
        </div>
      )}

      {/* Controles en la parte superior */}
      <div className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-4">
          <div className="md:col-span-5">
            <Select value={estiloCliente} onValueChange={handleEstiloClienteChange}>
              <SelectTrigger className="text-lg h-12">
                <SelectValue placeholder="Seleccionar Estilo Cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos" className="text-lg">
                  Todos
                </SelectItem>
                {estilosClienteDisponibles.map((estilo) => (
                  <SelectItem key={estilo.id} value={estilo.id} className="text-lg">
                    {estilo.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-5">
            <Select value={tarifado} onValueChange={handleTarifadoChange} disabled={cargandoDatos}>
              <SelectTrigger className="text-lg h-12">
                <SelectValue placeholder={cargandoDatos ? "Cargando..." : "Seleccionar Tarifado"} />
              </SelectTrigger>
              <SelectContent>
                {/* Input de búsqueda */}
                <div className="px-3 py-2 sticky top-0 bg-white z-10">
                  <Input
                    placeholder="Buscar tarifado..."
                    value={busquedaTarifado}
                    onChange={(e) => setBusquedaTarifado(e.target.value)}
                    className="h-8"
                  />
                </div>

                {cargandoDatos ? (
                  <SelectItem value="loading" disabled>
                    <div className="flex items-center">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Cargando tarifados...
                    </div>
                  </SelectItem>
                ) : tarifadosFiltradosPorEstiloYBusqueda.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-gray-500">No se encontraron tarifados</div>
                ) : (
                  tarifadosFiltradosPorEstiloYBusqueda.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nombre}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2 flex justify-end">
            {mostrarGrafo ? (
              <Button
                onClick={editandoPaquetes ? guardarPaquetes : modificarPaquetes}
                className="w-full text-lg h-12"
                variant={editandoPaquetes ? "outline" : "default"}
              >
                {editandoPaquetes ? "Guardar Paquetes" : "Modificar Paquetes"}
              </Button>
            ) : (
              <Button
                onClick={obtenerGrafo}
                className="w-full"
                disabled={!tarifado || cargandoDatos || datosApi.length === 0}
              >
                {cargandoDatos ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Cargando...
                  </>
                ) : (
                  "Obtener Grafo"
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Sección de paquetes a todo lo ancho */}
        {tarifado && paquetesFiltrados.length > 0 && (
          <Card className="border shadow-sm w-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-4 w-4" />
                Paquetes del Tarifado {tarifado} ({paquetesFiltrados.length})
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={marcarTodos}
                  disabled={!editandoPaquetes && mostrarGrafo}
                  className="h-10 text-base"
                >
                  <CheckSquare className="h-4 w-4 mr-1" />
                  Marcar todos
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={desmarcarTodos}
                  disabled={!editandoPaquetes && mostrarGrafo}
                  className="h-10 text-base"
                >
                  <Square className="h-4 w-4 mr-1" />
                  Desmarcar todos
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="mb-3 relative">
                <Input
                  type="text"
                  placeholder="Buscar paquete..."
                  value={busquedaPaquete}
                  onChange={(e) => setBusquedaPaquete(e.target.value)}
                  className="pl-9 text-lg h-12"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              </div>
              <div className="max-h-32 overflow-y-auto pr-2">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {paquetesFiltradosPorBusqueda.length > 0 ? (
                    paquetesFiltradosPorBusqueda.map((paquete) => (
                      <div
                        key={paquete.id_paquete}
                        className="flex items-center space-x-2 p-1 hover:bg-gray-50 rounded"
                      >
                        <Checkbox
                          id={paquete.id_paquete}
                          checked={paquete.seleccionado}
                          onCheckedChange={() => togglePaquete(paquete.id_paquete)}
                          disabled={!editandoPaquetes && mostrarGrafo}
                        />
                        <Label htmlFor={paquete.id_paquete} className="text-base flex-1 cursor-pointer truncate">
                          <span className="font-medium">{paquete.id_paquete}</span>
                          <span className="text-gray-500 ml-1">({paquete.numero_prendas})</span>
                        </Label>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full text-center text-gray-500 py-2">
                      No se encontraron paquetes con "{busquedaPaquete}"
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Grafo a pantalla completa */}
      <div
        ref={grafoContainerRef}
        className="bg-white rounded-lg border flex items-center justify-center relative"
        style={{ height: "calc(100vh - 60px)" }}
      >
        {/* Botones en la esquina superior derecha del grafo */}
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <Button
            onClick={reorganizarGrafo}
            className="bg-white hover:bg-gray-100 text-gray-800 font-semibold border border-gray-300 shadow text-lg h-12"
            variant="outline"
          >
            <LayoutGrid className="mr-2 h-4 w-4" />
            Organizar Grafo
          </Button>
          <Button
            onClick={mostrarPopupAdicional}
            className="bg-white hover:bg-gray-100 text-gray-800 font-semibold border border-gray-300 shadow text-lg h-12"
            variant="outline"
          >
            <Plus className="mr-2 h-4 w-4" />
            Solicitar adicional
          </Button>
          {/* Botón Guardar Cambios - habilitado cuando hay cambios y el grafo es válido */}
          <Button
            onClick={guardarCambios}
            disabled={!puedeGuardarCambios}
            className={`text-lg h-12 ${
              !grafoEsValido
                ? "bg-red-100 text-red-800 border-red-300 cursor-not-allowed"
                : puedeGuardarCambios
                  ? "bg-green-100 text-green-800 hover:bg-green-200 border-green-300"
                  : "bg-gray-200 text-gray-800 hover:bg-gray-300"
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {guardandoCambios ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Guardando...
              </>
            ) : !grafoEsValido ? (
              <>
                <AlertTriangle className="mr-2 h-4 w-4" />
                Grafo Inválido
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Guardar Cambios
              </>
            )}
          </Button>
        </div>

        {/* Modal de errores */}
        {mostrandoErrores && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] overflow-hidden">
              <div className="p-4 border-b flex justify-between items-center">
                <h3 className="text-xl font-semibold">Errores detectados</h3>
                <button onClick={() => setMostrandoErrores(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={20} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
                {errores && (
                  <>
                    {/* Función para agrupar errores */}
                    {(() => {
                      // Función para agrupar errores por específica y tarifado
                      const agruparErrores = (erroresLista: ErrorEspecifica[]) => {
                        const grupos: { [key: string]: { error: ErrorEspecifica; ordenesDeCorte: string[] } } = {}

                        erroresLista.forEach((error) => {
                          const key = `${error.id_especifica}-${error.id_tarifado}`
                          if (!grupos[key]) {
                            grupos[key] = {
                              error,
                              ordenesDeCorte: [],
                            }
                          }
                          if (error.id_orden_costura && !grupos[key].ordenesDeCorte.includes(error.id_orden_costura)) {
                            grupos[key].ordenesDeCorte.push(error.id_orden_costura)
                          }
                        })

                        return Object.values(grupos)
                      }

                      // Errores fuera de tarifado
                      const gruposFueraTarifado = agruparErrores(errores.especificas_fuera_tarifado || [])

                      // Errores sin operario
                      const gruposSinOperario = agruparErrores(errores.especificas_sin_operario || [])

                      // Errores sin tiempo asignado
                      const gruposSinTiempo = agruparErrores(errores.especificas_sin_tiempo_asignado || [])

                      return (
                        <>
                          {/* Específicas fuera de tarifado */}
                          {gruposFueraTarifado.length > 0 && (
                            <div className="mb-6">
                              <h4 className="font-semibold text-red-600 mb-2 flex items-center text-lg">
                                <span className="inline-block w-3 h-3 bg-red-600 rounded-full mr-2"></span>
                                Específicas fuera de tarifado ({gruposFueraTarifado.length})
                              </h4>
                              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {gruposFueraTarifado.map((grupo, index) => (
                                    <div
                                      key={index}
                                      className="p-3 border border-red-100 rounded-md cursor-pointer hover:bg-red-100 transition-colors"
                                      onClick={() => handleClickError(grupo.error, "fuera_tarifado")}
                                    >
                                      <div className="font-medium text-base">ESP: {grupo.error.id_especifica}</div>
                                      <div className="text-sm text-gray-600">{grupo.error.descripcion}</div>
                                      <div className="text-sm text-gray-500">Tarifado: {grupo.error.id_tarifado}</div>

                                      {grupo.ordenesDeCorte.length > 0 && (
                                        <div className="mt-2">
                                          <div className="text-xs font-medium text-gray-500">Órdenes de Costura:</div>
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {grupo.ordenesDeCorte.map((oc, i) => (
                                              <span
                                                key={i}
                                                className="text-xs bg-red-100 text-red-800 px-1.5 py-0.5 rounded"
                                              >
                                                OC: {oc}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      <div className="text-xs text-red-600 mt-2 font-medium flex items-center">
                                        <span className="mr-1">👆</span> Click para ver grafo de esta específica
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Específicas sin operario */}
                          {gruposSinOperario.length > 0 && (
                            <div className="mb-6">
                              <h4 className="font-semibold text-orange-600 mb-2 flex items-center text-lg">
                                <span className="inline-block w-3 h-3 bg-orange-500 rounded-full mr-2"></span>
                                Específicas sin operario ({gruposSinOperario.length})
                              </h4>
                              <div className="bg-orange-50 border border-orange-200 rounded-md p-3">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {gruposSinOperario.map((grupo, index) => (
                                    <div
                                      key={index}
                                      className="p-3 border border-orange-100 rounded-md cursor-pointer hover:bg-orange-100 transition-colors"
                                      onClick={() => handleClickError(grupo.error, "sin_operario")}
                                    >
                                      <div className="font-medium text-base">ESP: {grupo.error.id_especifica}</div>
                                      <div className="text-sm text-gray-600">{grupo.error.descripcion}</div>
                                      <div className="text-sm text-gray-500">Tarifado: {grupo.error.id_tarifado}</div>

                                      {grupo.ordenesDeCorte.length > 0 && (
                                        <div className="mt-2">
                                          <div className="text-xs font-medium text-gray-500">Órdenes de Costura:</div>
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {grupo.ordenesDeCorte.map((oc, i) => (
                                              <span
                                                key={i}
                                                className="text-xs bg-orange-100 text-orange-800 px-1.5 py-0.5 rounded"
                                              >
                                                OC: {oc}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      <div className="text-xs text-orange-600 mt-2 font-medium flex items-center">
                                        <span className="mr-1">👆</span> Click para asignar operador
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Específicas sin tiempo asignado */}
                          {gruposSinTiempo.length > 0 && (
                            <div className="mb-6">
                              <h4 className="font-semibold text-blue-600 mb-2 flex items-center text-lg">
                                <span className="inline-block w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
                                Específicas sin tiempo asignado ({gruposSinTiempo.length})
                              </h4>
                              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {gruposSinTiempo.map((grupo, index) => (
                                    <div
                                      key={index}
                                      className="p-3 border border-blue-100 rounded-md cursor-pointer hover:bg-blue-100 transition-colors"
                                      onClick={() => handleClickError(grupo.error, "sin_tiempo_asignado")}
                                    >
                                      <div className="font-medium text-base">ESP: {grupo.error.id_especifica}</div>
                                      <div className="text-sm text-gray-600">{grupo.error.descripcion}</div>
                                      <div className="text-sm text-gray-500">Tarifado: {grupo.error.id_tarifado}</div>

                                      {grupo.ordenesDeCorte.length > 0 && (
                                        <div className="mt-2">
                                          <div className="text-xs font-medium text-gray-500">Órdenes de Costura:</div>
                                          <div className="flex flex-wrap gap-1 mt-1">
                                            {grupo.ordenesDeCorte.map((oc, i) => (
                                              <span
                                                key={i}
                                                className="text-xs bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded"
                                              >
                                                OC: {oc}
                                              </span>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      <div className="text-xs text-blue-600 mt-2 font-medium flex items-center">
                                        <span className="mr-1">👆</span> Click para ver grafo completo del tarifado
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {gruposFueraTarifado.length === 0 &&
                            gruposSinOperario.length === 0 &&
                            gruposSinTiempo.length === 0 && (
                              <div className="text-center text-green-600 py-8">
                                <p className="text-lg">¡No se encontraron errores!</p>
                              </div>
                            )}
                        </>
                      )
                    })()}
                  </>
                )}
              </div>
              <div className="p-4 border-t bg-gray-50">
                <Button onClick={() => setMostrandoErrores(false)} className="w-full">
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        )}

        {mostrarGrafo ? (
          <div className="w-full h-full">
            {/* Mensaje informativo para carga automática */}
            {(() => {
              const queryParams = new URLSearchParams(window.location.search)
              const idSolicitud = queryParams.get("idSolicitud")

              if (idSolicitud && !cargaAutomaticaCompletada) {
                return (
                  <div className="absolute top-16 left-1/2 transform -translate-x-1/2 z-20 bg-blue-100 border border-blue-400 rounded-lg p-4 shadow-lg">
                    <div className="flex items-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                      <div>
                        <div className="text-blue-800 font-medium">Cargando desde solicitud #{idSolicitud}</div>
                        <div className="text-sm text-blue-600">Configurando grafo automáticamente...</div>
                      </div>
                    </div>
                  </div>
                )
              }
              return null
            })()}

            <div className="flex justify-between p-4">
              <h3 className="font-semibold text-lg">
                Estilo Cliente: {estiloCliente === "todos" ? "Todos" : estiloCliente} | Tarifado: {tarifado}
              </h3>
              <div className="text-base text-gray-500">
                {conexiones.length > 0
                  ? `${new Set([...conexiones.map((c) => c.id_especifica), ...conexiones.map((c) => c.id_especifica_siguiente)]).size} nodos, ${conexiones.length} conexiones`
                  : "No hay conexiones"}
              </div>
            </div>
            <GrafoVisualizador
              ref={grafoVisualizadorRef}
              conexiones={conexiones}
              especificas={especificas}
              operadores={operadores}
              tarifado={tarifado}
              onGrafoChange={handleGrafoChange}
              onNuevaConexion={handleNuevaConexion}
              onEliminarConexion={handleEliminarConexion}
              onValidacionGrafo={handleValidacionGrafo}
              onAsignarOperadores={asignarOperadores}
              // Pasar funciones del historial RESTAURADAS
              onRegistrarEliminarEspecifica={registrarEliminarEspecifica}
              onRegistrarAgregarEspecifica={registrarAgregarEspecifica}
              onRegistrarCambiarEspecifica={registrarCambiarEspecifica}
              onRegistrarAgregarArista={registrarAgregarArista}
              onRegistrarEliminarArista={registrarEliminarArista}
            />
          </div>
        ) : (
          <div className="text-center text-gray-500">
            {cargandoDatos ? (
              <div className="flex flex-col items-center">
                <Loader2 className="h-8 w-8 animate-spin mb-2" />
                <p className="text-lg">Cargando datos de la API...</p>
              </div>
            ) : (
              <>
                <p className="text-lg">Seleccione un Estilo Cliente y un Tarifado</p>
                <p className="text-lg">Luego presione "Obtener Grafo" para visualizar las conexiones</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
})

GrafoContainer.displayName = "GrafoContainer"
