"use client"

import { useState, useMemo, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Search, ChevronDown, ChevronLeft, ChevronRight, Download, Loader2, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  calcularProduccionMeta,
  calcularEficienciaSalida,
  calcularEficienciaSalidaCorrecta,
  isAlistamiento as isAlistamientoUtil,
} from "@/lib/paquetes-utils"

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
  Orden: number // Agregar este campo
  Tarifado: string // Agregar este campo
}

interface BalanceLineaProps {
  data: ExecutionResult[]
  additionalData?: any
  selectedDate: string
}

interface OperatorSpecific {
  especifica: string
  descripcion: string
  tipoMaquina: string
  ordenCostura: string
  eficiencia: number
  minProd: number
  minTrab: number
  ordenEspecifica: number // Agregar este campo
}

interface OperatorData {
  operadorId: string
  operador: string
  especificas: OperatorSpecific[]
  totalMinProd: number
  totalMinTrab: number
  eficienciaPromedio: number
}

export function BalanceLinea({ data, additionalData, selectedDate }: BalanceLineaProps) {
  const [selectedEstilosCliente, setSelectedEstilosCliente] = useState<string[]>([])
  const [selectedEstilosNettalco, setSelectedEstilosNettalco] = useState<string[]>([])
  const [openCliente, setOpenCliente] = useState(false)
  const [openNettalco, setOpenNettalco] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 7 // Exactamente 7 operarios por página
  const [eficienciaFromAPI, setEficienciaFromAPI] = useState<number | null>(null)
  const [lineNumber, setLineNumber] = useState<string>("")
  const [eficienciaEntrada, setEficienciaEntrada] = useState<number>(0)
  const [eficienciaSalidaCalculada, setEficienciaSalidaCalculada] = useState<number>(0) // Agregar esta línea
  const [eficienciaSalidaCalculadaCorrecta, setEficienciaSalidaCalculadaCorrecta] = useState<number>(0) // Agregar esta línea
  const [porcentajeTSTD, setPorcentajeTSTD] = useState<number>(55) // Por defecto 55%
  const [numeroOperarios, setNumeroOperarios] = useState<number>(0)
  const [operariosLoaded, setOperariosLoaded] = useState<boolean>(false)

  // Función para detectar si es tiempo de Alistamiento
  const isAlistamiento = useCallback((item: ExecutionResult) => {
    return isAlistamientoUtil(item)
  }, [])

  // Obtener eficiencia del endpoint
  useEffect(() => {
    const fetchEficiencia = async () => {
      try {
        // Obtener el ID de ejecución desde query params
        const queryParams = new URLSearchParams(window.location.search)
        const idEjecucion = queryParams.get("execution_id")
        const paramLineNumber = queryParams.get("line") || ""
        setLineNumber(paramLineNumber)

        if (idEjecucion) {
          const response = await fetch(`http://128.0.17.6:4001/api/ejecuciones/${idEjecucion}/eficiencia`)
          if (response.ok) {
            const data = await response.json()
            setEficienciaFromAPI(data * 100) // Convertir a porcentaje
          }
        }
      } catch (error) {
        console.error("Error fetching eficiencia:", error)
      }
    }

    fetchEficiencia()
  }, [])

  // Obtener número de operarios desde el endpoint
  useEffect(() => {
    const fetchNumeroOperarios = async () => {
      try {
        const queryParams = new URLSearchParams(window.location.search)
        const idEjecucion = queryParams.get("execution_id")
        if (idEjecucion) {
          const response_ope = await fetch(`http://128.0.17.6:4001/api/ejecuciones/${idEjecucion}/numero_operarios`)
          if (response_ope.ok) {
            const dataOpe = await response_ope.json()
            setNumeroOperarios(dataOpe || 0)
            setOperariosLoaded(true) // Marcar como cargado
          }
        }
      } catch (error) {
        console.error("Error fetching numero_operarios:", error)
        setOperariosLoaded(true) // Marcar como cargado incluso en error
      }
    }
    fetchNumeroOperarios()
  }, [])

  useEffect(() => {
    if (operariosLoaded) {
      // Solo calcular si los operarios están cargados
      calculateInputEfficiency()
    }
  }, [selectedEstilosCliente, selectedEstilosNettalco, selectedDate, data, operariosLoaded, isAlistamiento])

  // Obtener estilos Cliente únicos (excluyendo Alistamientos)
  const estilosCliente = useMemo(() => {
    const unique = Array.from(new Set(data.filter((item) => !isAlistamiento(item)).map((item) => item.EstiloCliente)))
    return unique.filter((estilo) => estilo && estilo.toLowerCase() !== "Alistamiento")
  }, [data, isAlistamiento])

  // Obtener fechas únicas disponibles en los datos
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(data.map((item) => new Date(item.Inicio).toISOString().split("T")[0]))).sort()
    return dates
  }, [data])

  // Obtener estilos Nettalco filtrados por estilos cliente seleccionados (excluyendo Alistamientos)
  const estilosNettalcoFiltrados = useMemo(() => {
    let filteredData = data.filter((item) => !isAlistamiento(item))

    // Si hay estilos cliente seleccionados, filtrar por ellos
    if (selectedEstilosCliente.length > 0) {
      filteredData = filteredData.filter((item) => selectedEstilosCliente.includes(item.EstiloCliente))
    }

    const unique = Array.from(new Set(filteredData.map((item) => item.EstiloNettalco)))
    return unique.filter((estilo) => estilo && estilo.toLowerCase() !== "Alistamiento")
  }, [data, selectedEstilosCliente, isAlistamiento])

  // Limpiar selección de Nettalco cuando cambie la selección de Cliente
  useEffect(() => {
    setSelectedEstilosNettalco([])
    setCurrentPage(1)
    // Usar setTimeout para asegurar que el estado se actualice antes del cálculo
    setTimeout(() => {
      calculateInputEfficiency()
    }, 0)
  }, [selectedEstilosCliente, selectedDate, isAlistamiento])

  // Recalcular cuando cambien los estilos Nettalco seleccionados
  useEffect(() => {
    calculateInputEfficiency()
    setCurrentPage(1)
  }, [selectedEstilosNettalco, selectedDate, isAlistamiento])

  // Recalcular cuando cambien los datos
  useEffect(() => {
    calculateInputEfficiency()
  }, [data, isAlistamiento])

  const calculateInputEfficiency = () => {
    console.log("Calculando eficiencias...")
    console.log("Fecha seleccionada:", selectedDate)
    console.log("Estilos Nettalco seleccionados:", selectedEstilosNettalco)

    // Filtrar datos por fecha primero Y excluir Alistamientos
    let dataFiltradaPorFecha = data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return itemDate === selectedDate && !isAlistamiento(item) // Excluir Alistamientos
    })

    //console.log("Datos filtrados por fecha (sin Alistamientos):", dataFiltradaPorFecha.length)

    // Filtrar por estilos Cliente si hay selecciones
    if (selectedEstilosCliente.length > 0) {
      dataFiltradaPorFecha = dataFiltradaPorFecha.filter((item) => selectedEstilosCliente.includes(item.EstiloCliente))
    }

    // Obtener estilos Nettalco disponibles para esta fecha (sin Alistamientos)
    const estilosNettalcoDisponibles = Array.from(
      new Set(dataFiltradaPorFecha.map((item) => item.EstiloNettalco)),
    ).filter((estilo) => estilo && estilo.toLowerCase() !== "Alistamiento")

    //console.log("Estilos Nettalco disponibles para esta fecha:", estilosNettalcoDisponibles)

    let estilosParaCalcular: string[] = []

    // Determinar qué estilos Nettalco usar para el cálculo
    if (selectedEstilosNettalco.length > 0) {
      // Si hay estilos seleccionados, usar esos
      estilosParaCalcular = selectedEstilosNettalco.filter((estilo) => estilosNettalcoDisponibles.includes(estilo))
    } else {
      // Si no hay selección, usar TODOS los estilos disponibles para esta fecha (sin Alistamientos)
      estilosParaCalcular = estilosNettalcoDisponibles
    }

    //console.log("Estilos para calcular eficiencias:", estilosParaCalcular)

    if (estilosParaCalcular.length === 0) {
      //console.log("No hay estilos para calcular")
      setEficienciaEntrada(0)
      setEficienciaSalidaCalculada(0)
      return
    }

    // Filtrar datos por los estilos Nettalco a calcular
    const dataParaCalculo = dataFiltradaPorFecha.filter((item) => estilosParaCalcular.includes(item.EstiloNettalco))

    //console.log("Datos para cálculo final:", dataParaCalculo.length)

    if (dataParaCalculo.length === 0) {
      setEficienciaEntrada(0)
      setEficienciaSalidaCalculada(0)
      return
    }

    // CÁLCULO DE EFICIENCIA COTIZADA (ENTRADA)
    // Fórmula: sumatoria(EficienciaCotizada * Min producidos) / suma(min producidos totales)
    const totalMinProd = dataParaCalculo.reduce((sum, item) => sum + item.MinProd, 0)
    //console.log("Total minutos producidos:", totalMinProd)

    const sumatoria = dataParaCalculo.reduce((sum, item) => {
      // Usar EficienciaCotizada (que ya es float)
      const eficienciaCotizada = item.EficienciaCotizada || 0
      const minProd = item.MinProd
      const parcial = eficienciaCotizada * minProd
      return sum + parcial
    }, 0)

    //console.log("Sumatoria total para eficiencia cotizada:", sumatoria)

    const eficEntrada = totalMinProd > 0 ? sumatoria / totalMinProd : 0
    //console.log("Eficiencia cotizada calculada:", eficEntrada)

    // CÁLCULO DE EFICIENCIA DE SALIDA (NUEVA LÓGICA)
    const eficSalida = calcularEficienciaSalida(
      data,
      additionalData,
      selectedDate,
      numeroOperarios,
      selectedEstilosNettalco,
    )

    const newEficSalida = calcularEficienciaSalidaCorrecta(
      produccionMeta,
      numeroOperarios,
      tstdAl100, // Usar el TSTD al 100% calculado
    )
    //console.log("Eficiencia de salida calculada:", eficSalida)

    setEficienciaEntrada(eficEntrada)
    setEficienciaSalidaCalculada(eficSalida)
    setEficienciaSalidaCalculadaCorrecta(newEficSalida)
  }

  // Filtrar datos por estilos seleccionados Y por fecha (excluyendo Alistamientos para la tabla)
  const filteredData = useMemo(() => {
    let filtered = data.filter((item) => !isAlistamiento(item)) // Excluir Alistamientos de la tabla

    // Filtrar por estilos Cliente si hay selecciones
    if (selectedEstilosCliente.length > 0) {
      filtered = filtered.filter((item) => selectedEstilosCliente.includes(item.EstiloCliente))
    }

    // Filtrar por estilos Nettalco si hay selecciones
    if (selectedEstilosNettalco.length > 0) {
      filtered = filtered.filter((item) => selectedEstilosNettalco.includes(item.EstiloNettalco))
    }

    return filtered
  }, [data, selectedEstilosCliente, selectedEstilosNettalco, selectedDate, isAlistamiento])

  // Calcular TSTD al 100% (sumatoria de TSTD únicos por específica, o ponderado por tarifado)
  const tstdAl100 = useMemo(() => {
    console.log("=== INICIANDO CÁLCULO TSD AL 100% ===")

    // 1. Determinar qué tarifados usar basado en el filtro de estilo Nettalco
    let tarifadosParaCalcular: string[] = []

    // Filtrar datos por fecha seleccionada y sin Alistamientos
    const dataParaTSTD = data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return itemDate === selectedDate && !isAlistamiento(item)
    })

    if (selectedEstilosNettalco.length > 0) {
      // Si hay estilos Nettalco seleccionados, obtener sus tarifados
      const tarifadosSet = new Set<string>()
      dataParaTSTD.forEach((item) => {
        if (selectedEstilosNettalco.includes(item.EstiloNettalco)) {
          tarifadosSet.add(item.Tarifado)
        }
      })
      tarifadosParaCalcular = Array.from(tarifadosSet)
    } else {
      // Si no hay selección, usar todos los tarifados disponibles para la fecha
      const tarifadosSet = new Set<string>()
      dataParaTSTD.forEach((item) => {
        tarifadosSet.add(item.Tarifado)
      })
      tarifadosParaCalcular = Array.from(tarifadosSet)
    }

    console.log("Tarifados para calcular TSD:", tarifadosParaCalcular)

    if (tarifadosParaCalcular.length === 0) {
      console.log("No hay tarifados para calcular")
      return 0
    }

    // 2. Verificar si tenemos additionalData con tarifado_especificas
    if (!additionalData || !additionalData.tarifado_especificas) {
      console.warn("No se encontraron tarifado_especificas en additionalData")
      // Fallback al cálculo anterior si no hay datos de tarifado_especificas
      const especificasUnicas = new Map<string, number>()
      dataParaTSTD.forEach((item) => {
        if (tarifadosParaCalcular.includes(item.Tarifado)) {
          if (!especificasUnicas.has(item.Especifica)) {
            especificasUnicas.set(item.Especifica, item.TSTD || 0)
          }
        }
      })
      return Array.from(especificasUnicas.values()).reduce((sum, tstd) => sum + tstd, 0)
    }

    // 3. Crear mapa de específicas por tarifado desde additionalData
    const especificasPorTarifado = new Map<string, Set<string>>()

    additionalData.tarifado_especificas.forEach((item: any) => {
      if (item.activo && tarifadosParaCalcular.includes(item.id_tarifado)) {
        if (!especificasPorTarifado.has(item.id_tarifado)) {
          especificasPorTarifado.set(item.id_tarifado, new Set<string>())
        }
        especificasPorTarifado.get(item.id_tarifado)!.add(item.id_especifica)
      }
    })

    console.log(
      "Específicas por tarifado:",
      Object.fromEntries(Array.from(especificasPorTarifado.entries()).map(([k, v]) => [k, Array.from(v)])),
    )

    // 4. Calcular TSTD y minutos por tarifado
    const tstdPorTarifado = new Map<string, number>()
    const minutosPorTarifado = new Map<string, number>()

    tarifadosParaCalcular.forEach((tarifado) => {
      const especificasDelTarifado = especificasPorTarifado.get(tarifado) || new Set<string>()

      // Calcular TSTD del tarifado usando data.especificas
      let tstdTotalTarifado = 0
      let totalMinutos = 0

      // Sumar tiempo_estandar de cada específica única del tarifado
      especificasDelTarifado.forEach((especifica) => {
        if (additionalData.especificas && additionalData.especificas[especifica]) {
          const tiempoEstandar = additionalData.especificas[especifica].tiempo_estandar || 0
          tstdTotalTarifado += tiempoEstandar
          console.log(`  - Específica ${especifica}: tiempo_estandar = ${tiempoEstandar}`)
        } else {
          console.warn(`  - Específica ${especifica}: no encontrada en data.especificas`)
        }
      })

      // Sumar todos los minutos producidos para este tarifado
      dataParaTSTD.forEach((item) => {
        if (item.Tarifado === tarifado && especificasDelTarifado.has(item.Especifica)) {
          totalMinutos += item.MinProd || 0
        }
      })

      tstdPorTarifado.set(tarifado, tstdTotalTarifado)
      minutosPorTarifado.set(tarifado, totalMinutos)

      console.log(`Tarifado ${tarifado}:`)
      console.log(`  - Específicas únicas: ${especificasDelTarifado.size}`)
      console.log(`  - TSTD total (suma tiempo_estandar): ${tstdTotalTarifado}`)
      console.log(`  - Minutos totales: ${totalMinutos}`)
    })

    // 5. Aplicar la fórmula: sumatoria(minutos * tstd) / sumatoria(minutos)
    let numerador = 0
    let denominador = 0

    tarifadosParaCalcular.forEach((tarifado) => {
      const tstd = tstdPorTarifado.get(tarifado) || 0
      const minutos = minutosPorTarifado.get(tarifado) || 0

      numerador += minutos * tstd
      denominador += minutos

      console.log(`Tarifado ${tarifado}: ${minutos} min * ${tstd} TSTD = ${minutos * tstd}`)
    })

    const tstdFinal = denominador > 0 ? numerador / denominador : 0

    console.log(`Numerador total: ${numerador}`)
    console.log(`Denominador total: ${denominador}`)
    console.log(`TSD al 100% final: ${tstdFinal}`)
    console.log("=== FIN CÁLCULO TSD AL 100% ===")

    return tstdFinal
  }, [data, selectedDate, selectedEstilosNettalco, additionalData, isAlistamiento])

  // Reemplazar el cálculo de tstdReal con la nueva lógica

  // Calcular TSD Real (nuevo cálculo basado en eficiencias reales)
  const tstdReal = useMemo(() => {
    console.log("=== INICIANDO CÁLCULO TSD REAL ===")

    // 1. Determinar qué tarifados usar basado en el filtro de estilo Nettalco
    let tarifadosParaCalcular: string[] = []

    // Filtrar datos por fecha seleccionada y sin Alistamientos
    const dataParaTSDReal = data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return itemDate === selectedDate && !isAlistamiento(item)
    })

    if (selectedEstilosNettalco.length > 0) {
      // Si hay estilos Nettalco seleccionados, obtener sus tarifados
      const tarifadosSet = new Set<string>()
      dataParaTSDReal.forEach((item) => {
        if (selectedEstilosNettalco.includes(item.EstiloNettalco)) {
          tarifadosSet.add(item.Tarifado)
        }
      })
      tarifadosParaCalcular = Array.from(tarifadosSet)
    } else {
      // Si no hay selección, usar todos los tarifados disponibles para la fecha
      const tarifadosSet = new Set<string>()
      dataParaTSDReal.forEach((item) => {
        tarifadosSet.add(item.Tarifado)
      })
      tarifadosParaCalcular = Array.from(tarifadosSet)
    }

    console.log("Tarifados para calcular TSD Real:", tarifadosParaCalcular)

    if (tarifadosParaCalcular.length === 0) {
      console.log("No hay tarifados para calcular TSD Real")
      return 0
    }

    // 2. Verificar si tenemos additionalData
    if (!additionalData || !additionalData.tarifado_especificas || !additionalData.especificas) {
      console.warn("No se encontraron datos necesarios en additionalData para TSD Real")
      return tstdAl100 / (porcentajeTSTD / 100) // Fallback al cálculo anterior
    }

    // 3. Crear mapa de específicas por tarifado
    const especificasPorTarifado = new Map<string, Set<string>>()

    additionalData.tarifado_especificas.forEach((item: any) => {
      if (item.activo && tarifadosParaCalcular.includes(item.id_tarifado)) {
        if (!especificasPorTarifado.has(item.id_tarifado)) {
          especificasPorTarifado.set(item.id_tarifado, new Set<string>())
        }
        especificasPorTarifado.get(item.id_tarifado)!.add(item.id_especifica)
      }
    })

    console.log(
      "Específicas por tarifado para TSD Real:",
      Object.fromEntries(Array.from(especificasPorTarifado.entries()).map(([k, v]) => [k, Array.from(v)])),
    )

    // 4. Calcular TSD Real y minutos por tarifado
    const tsdRealPorTarifado = new Map<string, number>()
    const minutosPorTarifado = new Map<string, number>()

    tarifadosParaCalcular.forEach((tarifado) => {
      const especificasDelTarifado = especificasPorTarifado.get(tarifado) || new Set<string>()

      let tsdRealTotalTarifado = 0
      let totalMinutos = 0

      console.log(`\n--- PROCESANDO TARIFADO ${tarifado} ---`)

      // Para cada específica del tarifado, calcular su TSD Real
      especificasDelTarifado.forEach((especifica) => {
        // Obtener tiempo estándar de la específica
        const tiempoEstandar = additionalData.especificas[especifica]?.tiempo_estandar || 0

        if (tiempoEstandar === 0) {
          console.warn(`  - Específica ${especifica}: tiempo_estandar no encontrado o es 0`)
          return
        }

        // Calcular eficiencia promedio de la específica
        const registrosEspecifica = dataParaTSDReal.filter(
          (item) => item.Tarifado === tarifado && item.Especifica === especifica,
        )

        let eficienciaPromedio = 0

        if (registrosEspecifica.length === 0) {
          // Si no hay registros de ejecución, usar el porcentaje TSD como eficiencia por defecto
          eficienciaPromedio = porcentajeTSTD
          console.log(
            `  - Específica ${especifica}: no hay registros de ejecución, usando eficiencia por defecto: ${porcentajeTSTD}%`,
          )
        } else {
          // Agrupar por operador para calcular eficiencia de cada operador en esta específica
          const eficienciasPorOperador = new Map<string, { minProd: number; minTrab: number }>()

          registrosEspecifica.forEach((registro) => {
            const operadorId = registro.OperadorID
            if (!eficienciasPorOperador.has(operadorId)) {
              eficienciasPorOperador.set(operadorId, { minProd: 0, minTrab: 0 })
            }
            const operadorData = eficienciasPorOperador.get(operadorId)!
            operadorData.minProd += registro.MinProd
            operadorData.minTrab += registro.MinTrab
          })

          // Calcular eficiencias individuales y promedio
          const eficienciasOperadores: number[] = []
          eficienciasPorOperador.forEach((data, operadorId) => {
            const eficiencia = data.minTrab > 0 ? (data.minProd / data.minTrab) * 100 : 0
            if (eficiencia > 0) {
              eficienciasOperadores.push(eficiencia)
            }
            console.log(`    Operador ${operadorId}: ${eficiencia.toFixed(2)}% (${data.minProd}/${data.minTrab})`)
          })

          eficienciaPromedio =
            eficienciasOperadores.length > 0
              ? eficienciasOperadores.reduce((sum, ef) => sum + ef, 0) / eficienciasOperadores.length
              : porcentajeTSTD // Fallback al porcentaje TSD si no hay eficiencias válidas

          if (eficienciasOperadores.length === 0) {
            console.log(
              `  - Específica ${especifica}: no hay eficiencias válidas, usando eficiencia por defecto: ${porcentajeTSTD}%`,
            )
          }
        }

        if (eficienciaPromedio === 0) {
          console.warn(`  - Específica ${especifica}: eficiencia promedio es 0, saltando`)
          return
        }

        // Calcular TSD Real de la específica: tiempo_estandar / (eficiencia/100)
        const tsdRealEspecifica = tiempoEstandar / (eficienciaPromedio / 100)
        tsdRealTotalTarifado += tsdRealEspecifica

        console.log(`  - Específica ${especifica}:`)
        console.log(`    * Tiempo estándar: ${tiempoEstandar}`)
        console.log(`    * Eficiencia promedio: ${eficienciaPromedio.toFixed(2)}%`)
        console.log(`    * TSD Real: ${tsdRealEspecifica.toFixed(4)}`)
      })

      // Sumar todos los minutos producidos para este tarifado
      dataParaTSDReal.forEach((item) => {
        if (item.Tarifado === tarifado && especificasDelTarifado.has(item.Especifica)) {
          totalMinutos += item.MinProd || 0
        }
      })

      tsdRealPorTarifado.set(tarifado, tsdRealTotalTarifado)
      minutosPorTarifado.set(tarifado, totalMinutos)

      console.log(`TSD Real total del tarifado ${tarifado}: ${tsdRealTotalTarifado.toFixed(4)}`)
      console.log(`Minutos totales del tarifado ${tarifado}: ${totalMinutos}`)
    })

    // 5. Aplicar la fórmula ponderada: sumatoria(minutos * tsdReal) / sumatoria(minutos)
    let numerador = 0
    let denominador = 0

    tarifadosParaCalcular.forEach((tarifado) => {
      const tsdReal = tsdRealPorTarifado.get(tarifado) || 0
      const minutos = minutosPorTarifado.get(tarifado) || 0

      numerador += minutos * tsdReal
      denominador += minutos

      console.log(
        `Tarifado ${tarifado}: ${minutos} min * ${tsdReal.toFixed(4)} TSD Real = ${(minutos * tsdReal).toFixed(4)}`,
      )
    })

    const tsdRealFinal = denominador > 0 ? numerador / denominador : 0

    console.log(`\nNumerador total: ${numerador.toFixed(4)}`)
    console.log(`Denominador total: ${denominador}`)
    console.log(`TSD Real final: ${tsdRealFinal.toFixed(4)}`)
    console.log("=== FIN CÁLCULO TSD REAL ===\n")

    return tsdRealFinal
  }, [data, selectedDate, selectedEstilosNettalco, additionalData, isAlistamiento, porcentajeTSTD])

  // Actualizar la línea donde se usa tstdReal para usar el nuevo cálculo
  // const tstdReal = tstdAl100 / (porcentajeTSTD / 100) // REMOVER ESTA LÍNEA

  // Calcular estadísticas generales (sin Alistamientos)
  const totalOperadores = new Set(filteredData.map((item) => item.OperadorID)).size
  // const tstdReal = tstdAl100 / (porcentajeTSTD / 100) // REMOVER ESTA LÍNEA
  // Calcular Producción Meta basada en prendas cuya última específica se terminó
  const produccionMeta = useMemo(() => {
    return calcularProduccionMeta(data, additionalData, selectedDate, selectedEstilosNettalco)
  }, [data, additionalData, selectedDate, selectedEstilosNettalco])
  const totalMinProd = filteredData.reduce((sum, item) => sum + item.MinProd, 0)
  const totalMinTrab = filteredData.reduce((sum, item) => sum + item.MinTrab, 0)

  const eficienciaPromedio = useMemo(() => {
    const queryParams = new URLSearchParams(window.location.search)
    const idEjecucion = queryParams.get("execution_id")

    if (idEjecucion) {
      fetch(`http://128.0.17.6:4001/api/ejecuciones/${idEjecucion}/eficiencia`)
        .then((response) => response.json())
        .then((data) => {
          if (data && data.eficiencia) {
            setEficienciaFromAPI(data.eficiencia * 100)
          }
        })
        .catch((error) => {
          console.error("Error fetching eficiencia:", error)
        })
    }

    // Nueva fórmula: sumatoria(MinTrab) / numero de operarios * 600 (sin Alistamientos)
    // const numeroOperarios = new Set(filteredData.map((item) => item.OperadorID)).size
    return numeroOperarios > 0 ? (totalMinTrab / (numeroOperarios * 600)) * 100 : 0
  }, [totalMinTrab, filteredData, numeroOperarios])

  // Agrupar datos por operador con múltiples específicas (sin Alistamientos)
  const operadoresData = useMemo(() => {
    console.log("=== INICIANDO CÁLCULO DE ORDENAMIENTO ===")
    console.log("Fecha seleccionada para ordenamiento:", selectedDate)

    // Determinar qué estilos nettalco usar para el ordenamiento
    let estilosParaOrdenamiento: string[] = []
    if (selectedEstilosNettalco.length > 0) {
      estilosParaOrdenamiento = selectedEstilosNettalco
      //console.log("Usando estilos nettalco seleccionados para ordenamiento:", estilosParaOrdenamiento)
    } else {
      // Si no hay selección, usar TODOS los estilos disponibles
      estilosParaOrdenamiento = Array.from(new Set(filteredData.map((item) => item.EstiloNettalco)))
      //console.log("Usando todos los estilos nettalco para ordenamiento:", estilosParaOrdenamiento)
    }

    // Filtrar datos para ordenamiento (incluir solo los estilos nettalco relevantes Y la fecha seleccionada)
    const dataParaOrdenamiento = data.filter((item) => {
      const itemDate = new Date(item.Inicio).toISOString().split("T")[0]
      return (
        !isAlistamiento(item) && estilosParaOrdenamiento.includes(item.EstiloNettalco) && itemDate === selectedDate // AGREGAR FILTRO POR FECHA
      )
    })

    //console.log("Datos para ordenamiento (filtrados por fecha):", dataParaOrdenamiento.length, "registros")
    //console.log("Fecha usada para filtrar:", selectedDate)

    const grouped = filteredData.reduce(
      (acc, item) => {
        const key = item.OperadorID
        if (!acc[key]) {
          acc[key] = {
            operadorId: item.OperadorID,
            operador: item.Operador,
            especificas: [],
            totalMinProd: 0,
            totalMinTrab: 0,
            eficienciaPromedio: 0,
            ordenOperario: 0, // Agregar campo para orden
          }
        }

        // Buscar si ya existe esta específica para este operador
        const existingEspecifica = acc[key].especificas.find(
          (esp) => esp.especifica === item.Especifica && esp.descripcion === item.Descripcion,
        )

        if (existingEspecifica) {
          // Si ya existe, sumar los valores
          existingEspecifica.minProd += item.MinProd
          existingEspecifica.minTrab += item.MinTrab
          existingEspecifica.eficiencia =
            existingEspecifica.minTrab > 0 ? (existingEspecifica.minProd / existingEspecifica.minTrab) * 100 : 0
        } else {
          // Si no existe, agregar nueva específica
          acc[key].especificas.push({
            especifica: item.Especifica,
            descripcion: item.Descripcion,
            tipoMaquina: item.Maquina,
            ordenCostura: item.OrdenCostura,
            eficiencia: item.MinTrab > 0 ? (item.MinProd / item.MinTrab) * 100 : 0,
            minProd: item.MinProd,
            minTrab: item.MinTrab,
            ordenEspecifica: 0, // Agregar campo para orden
          })
        }

        acc[key].totalMinProd += item.MinProd
        acc[key].totalMinTrab += item.MinTrab
        acc[key].eficienciaPromedio =
          acc[key].totalMinTrab > 0 ? (acc[key].totalMinProd / acc[key].totalMinTrab) * 100 : 0

        return acc
      },
      {} as Record<string, any>,
    )

    // Calcular orden para cada específica de cada operario
    Object.values(grouped).forEach((operadorData: any) => {
      //console.log(`\n--- OPERARIO ${operadorData.operadorId} (${operadorData.operador}) ---`)

      operadorData.especificas.forEach((especifica: any) => {
        //console.log(`\nCalculando orden para específica: ${especifica.especifica}`)

        // Obtener todos los registros de esta específica para este operario en los datos de ordenamiento
        const registrosEspecifica = dataParaOrdenamiento.filter(
          (item) => item.OperadorID === operadorData.operadorId && item.Especifica === especifica.especifica,
        )

        //console.log(`Registros encontrados para ${especifica.especifica}:`, registrosEspecifica.length)

        if (registrosEspecifica.length === 0) {
          especifica.ordenEspecifica = 999 // Valor alto para específicas sin datos de ordenamiento
          //console.log(`Sin datos de ordenamiento para ${especifica.especifica}, asignando orden 999`)
          return
        }

        // Agrupar por tarifado y calcular minutos totales por tarifado
        const minutosPorTarifado = new Map<string, number>()
        const ordenPorTarifado = new Map<string, number>()

        registrosEspecifica.forEach((registro) => {
          const tarifado = registro.Tarifado
          const minutos = registro.MinProd
          const orden = registro.Orden

          if (!minutosPorTarifado.has(tarifado)) {
            minutosPorTarifado.set(tarifado, 0)
            ordenPorTarifado.set(tarifado, orden)
          }

          minutosPorTarifado.set(tarifado, minutosPorTarifado.get(tarifado)! + minutos)
        })

        //console.log(`Minutos por tarifado:`, Object.fromEntries(minutosPorTarifado))
        //console.log(`Orden por tarifado:`, Object.fromEntries(ordenPorTarifado))

        // Calcular orden de la específica: sumatoria(minutos * orden) / sumatoria(minutos)
        let numerador = 0
        let denominador = 0

        minutosPorTarifado.forEach((minutos, tarifado) => {
          const orden = ordenPorTarifado.get(tarifado)!
          numerador += minutos * orden
          denominador += minutos
          //console.log(`Tarifado ${tarifado}: ${minutos} min * orden ${orden} = ${minutos * orden}`)
        })

        especifica.ordenEspecifica = denominador > 0 ? numerador / denominador : 999
        //console.log(`Orden calculado para ${especifica.especifica}: ${especifica.ordenEspecifica.toFixed(2)}`)
      })

      // Ordenar específicas por orden
      operadorData.especificas.sort((a: any, b: any) => a.ordenEspecifica - b.ordenEspecifica)

      // Calcular orden del operario (promedio de órdenes de específicas)
      const ordenesEspecificas = operadorData.especificas.map((esp: any) => esp.ordenEspecifica)
      operadorData.ordenOperario =
        ordenesEspecificas.length > 0
          ? ordenesEspecificas.reduce((sum: number, orden: number) => sum + orden, 0) / ordenesEspecificas.length
          : 999

      //console.log(`Órdenes de específicas: [${ordenesEspecificas.map((o) => o.toFixed(2)).join(", ")}]`)
      //console.log(`Orden promedio del operario: ${operadorData.ordenOperario.toFixed(2)}`)
    })

    // Convertir a array y ordenar operarios por orden
    const operadoresArray = Object.values(grouped).sort((a: any, b: any) => a.ordenOperario - b.ordenOperario)

    console.log("\n=== ORDEN FINAL DE OPERARIOS ===")
    operadoresArray.forEach((op: any, index) => {
      console.log(`${index + 1}. ${op.operadorId} (${op.operador}) - Orden: ${op.ordenOperario.toFixed(2)}`)
      op.especificas.forEach((esp: any, espIndex: number) => {
        console.log(`   ${espIndex + 1}. ${esp.especifica} - Orden: ${esp.ordenEspecifica.toFixed(2)}`)
      })
    })

    console.log("=== FIN CÁLCULO DE ORDENAMIENTO ===\n")

    return operadoresArray
  }, [filteredData, selectedEstilosNettalco, data, selectedDate, isAlistamiento])

  // Paginación
  const totalPages = Math.ceil(operadoresData.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentOperadores = operadoresData.slice(startIndex, endIndex)

  // Calcular métricas adicionales
  const totalPrendas = Math.round(totalMinProd / 60) // Estimación de prendas por hora
  const eficienciaSalida = eficienciaPromedio * 1.05 // Estimación de mejora

  const userName = typeof window !== "undefined" ? localStorage.getItem("username") || "Usuario" : "Usuario"

  // Obtener información de línea y eficiencia desde el contexto global o props
  const globalEfficiency = eficienciaFromAPI !== null ? eficienciaFromAPI : eficienciaPromedio // Usar eficiencia del API o calculada como fallback

  // URL de la imagen del estilo - usar el primer estilo disponible si no hay selección
  const imageEstilo =
    selectedEstilosNettalco.length > 0
      ? selectedEstilosNettalco[0]
      : estilosNettalcoFiltrados.length > 0
        ? estilosNettalcoFiltrados[0]
        : ""
  const imageUrl = imageEstilo
    ? `http://app.nettalco.com.pe/php/fotoestinett_jpg.php?codiestinett=${imageEstilo}`
    : "/placeholder.svg?height=300&width=300"

  const handleImageLoad = () => {
    setImageLoading(false)
    setImageError(false)
  }

  const handleImageError = () => {
    setImageLoading(false)
    setImageLoading(false)
  }

  const handleImageStart = () => {
    setImageLoading(true)
    setImageError(false)
  }

  // Efecto para manejar cambios en la URL de la imagen
  useEffect(() => {
    if (imageUrl && imageUrl !== "/placeholder.svg?height=300&width=300") {
      handleImageStart()
    }
  }, [imageUrl])

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return "bg-green-100 text-green-800"
    if (efficiency >= 75) return "bg-yellow-100 text-yellow-800"
    return "bg-red-100 text-red-800"
  }

  const getEfficiencyIcon = (efficiency: number) => {
    if (efficiency >= 90) return "🟢"
    if (efficiency >= 75) return "🟡"
    return "🔴"
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1)
    }
  }

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1)
    }
  }

  // Función para manejar selección múltiple de estilos Cliente
  const handleEstiloClienteToggle = (estilo: string) => {
    setSelectedEstilosCliente((prev) => {
      if (prev.includes(estilo)) {
        return prev.filter((e) => e !== estilo)
      } else {
        return [...prev, estilo]
      }
    })
    setCurrentPage(1)
  }

  // Función para manejar selección múltiple de estilos Nettalco
  const handleEstiloNettalcoToggle = (estilo: string) => {
    setSelectedEstilosNettalco((prev) => {
      if (prev.includes(estilo)) {
        return prev.filter((e) => e !== estilo)
      } else {
        return [...prev, estilo]
      }
    })
    // Remover esta línea ya que ahora se maneja en useEffect:
    // calculateInputEfficiency()
    setCurrentPage(1)
  }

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

  // Función para limpiar filtros
  const limpiarFiltros = () => {
    setSelectedEstilosCliente([])
    setSelectedEstilosNettalco([])
    // setSelectedDate(new Date().toISOString().split("T")[0]) // Reset a fecha actual
    setCurrentPage(1)
  }

  // Función para exportar a  // Reset a fecha actual
  //  setCurrentPage(1)
  //}

  // Función para exportar a PDF usando html2pdf
  const exportarPDF = async () => {
    try {
      // Importar html2pdf dinámicamente
      const html2pdf = (await import("html2pdf.js")).default

      // Crear el contenido HTML para el PDF
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; margin: 20px;">
          <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #3b82f6; padding-bottom: 20px;">
            <h1 style="color: #3b82f6; margin: 0;">Balance de Línea - Reporte</h1>
            <p>Usuario: ${userName} | Línea: ${lineNumber} </p>
            <p>Fecha: ${new Date().toLocaleDateString("es-ES", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}</p>
          </div>

          ${
            selectedEstilosCliente.length > 0 || selectedEstilosNettalco.length > 0
              ? `
          <div style="background: #eff6ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3>Filtros Aplicados:</h3>
            ${selectedEstilosCliente.length > 0 ? `<p><strong>Estilos Cliente:</strong> ${selectedEstilosCliente.join(", ")}</p>` : ""}
            ${selectedEstilosNettalco.length > 0 ? `<p><strong>Estilos Nettalco:</strong> ${selectedEstilosNettalco.join(", ")}</p>` : ""}
          </div>
          `
              : ""
          }

          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-bottom: 30px;">
            <div style="text-align: center; padding: 15px; background: #f1f5f9; border-radius: 8px;">
              <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${numeroOperarios}</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Operadores</div>
            </div>
            <div style="text-align: center; padding: 15px; background: #f1f5f9; border-radius: 8px;">
              <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${produccionMeta}</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Producción Meta</div>
            </div>
            <div style="text-align: center; padding: 15px; background: #f1f5f9; border-radius: 8px;">
              <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${globalEfficiency.toFixed(1)}%</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Ef. Obtenida</div>
            </div>
            <div style="text-align: center; padding: 15px; background: #f1f5f9; border-radius: 8px;">
              <div style="font-size: 24px; font-weight: bold; color: #3b82f6;">${eficienciaEntrada.toFixed(1)}%</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Ef. Cotizada</div>
            </div>
          </div>

          <h2>Detalle de Operadores</h2>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead>
              <tr style="background: #3b82f6; color: white;">
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">Operario</th>
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">Especifica</th>
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">Operación</th>
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">Tipo Máquina</th>
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">OC</th>
                <th style="border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 12px;">Eficiencia</th>
              </tr>
            </thead>
            <tbody>
              ${operadoresData
                .map((operador) =>
                  operador.especificas
                    .map(
                      (especifica, index) => `
                  <tr ${index === 0 ? 'style="background: #f8fafc; font-weight: bold;"' : ""}>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;">
                      ${
                        index === 0
                          ? `
                        <strong>${operador.operadorId}</strong><br>
                        <small>${operador.operador}</small><br>
                        <span style="padding: 2px 6px; border-radius: 4px; font-size: 10px; ${operador.eficienciaPromedio >= 90 ? "background: #dcfce7; color: #166534;" : operador.eficienciaPromedio >= 75 ? "background: #fef3c7; color: #92400e;" : "background: #fee2e2; color: #991b1b;"}">
                          ${operador.eficienciaPromedio.toFixed(1)}%
                        </span>
                      `
                          : "└─"
                      }
                    </td>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;"><strong>${especifica.especifica}</strong></td>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;">${especifica.descripcion}</td>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;">${especifica.tipoMaquina}</td>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;">${especifica.ordenCostura}</td>
                    <td style="border: 1px solid #e2e8f0; padding: 8px; font-size: 11px;">
                      <span style="padding: 2px 6px; border-radius: 4px; font-size: 10px; ${especifica.eficiencia >= 90 ? "background: #dcfce7; color: #166534;" : especifica.eficiencia >= 75 ? "background: #fef3c7; color: #92400e;" : "background: #fee2e2; color: #991b1b;"}">
                        ${especifica.eficiencia.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                `,
                    )
                    .join(""),
                )
                .join("")}
            </tbody>
          </table>

          <div style="margin-top: 30px; text-align: center; color: #64748b; font-size: 12px;">
            <p>Reporte generado automáticamente desde el Sistema de Balance de Línea</p>
          </div>
        </div>
      `

      // Crear elemento temporal
      const element = document.createElement("div")
      element.innerHTML = htmlContent

      // Configuración del PDF
      const opt = {
        margin: 1,
        filename: `balance-linea-${new Date().toISOString().split("T")[0]}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: "in", format: "letter", orientation: "portrait" },
      }

      // Generar y descargar PDF
      await html2pdf().set(opt).from(element).save()
    } catch (error) {
      console.error("Error al exportar PDF:", error)
      alert("Error al exportar el reporte. Por favor, inténtelo nuevamente.")
    }
  }

  // Agregar estilos para el slider
  const sliderStyles = `
  .slider::-webkit-slider-thumb {
    appearance: none;
    height: 16px;
    width: 16px;
    border-radius: 50%;
    background: #ffffff;
    cursor: pointer;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
  .slider::-moz-range-thumb {
    height: 16px;
    width: 16px;
    border-radius: 50%;
    background: #ffffff;
    cursor: pointer;
    border: none;
    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  }
`

  // Agregar el estilo al head
  useEffect(() => {
    const styleElement = document.createElement("style")
    styleElement.textContent = sliderStyles
    document.head.appendChild(styleElement)
    return () => document.head.removeChild(styleElement)
  }, [])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Descripción de Prendas */}
        <div className="lg:col-span-1">
          <Card className="shadow-md h-fit overflow-hidden">
            <CardContent className="p-0">
              {/* Layout para pantallas pequeñas y medianas (sm y md) */}
              <div className="flex flex-row sm:flex-row md:flex-row lg:hidden h-96">
                {/* Imagen del estilo */}
                <div className="relative w-1/2 sm:w-1/2 md:w-1/2 h-full bg-gray-100 overflow-hidden">
                  {imageLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                    </div>
                  )}
                  {!imageError ? (
                    <img
                      src={imageUrl || "/placeholder.svg"}
                      alt={imageEstilo || "Prenda"}
                      className={`w-full h-full object-cover transition-opacity duration-300 ${imageLoading ? "opacity-0" : "opacity-100"}`}
                      onLoad={handleImageLoad}
                      onError={handleImageError}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-200">
                      <span className="text-gray-500">Sin imagen</span>
                    </div>
                  )}
                  {imageEstilo && (
                    <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm font-medium">
                      {imageEstilo}
                    </div>
                  )}
                </div>

                {/* Card principal estilo LACOSTE (datos de producción, TSD, etc.) */}
                <div className="w-1/2 sm:w-1/2 md:w-1/2 h-full bg-gradient-to-br from-blue-500 to-blue-600 text-white px-4 py-6 relative overflow-y-auto">
                  <div className="mb-2">
                    <div className="text-sm opacity-90">Producción Meta</div>
                  </div>
                  <div className="mb-4">
                    <div className="text-4xl font-bold">{produccionMeta}</div>
                    <div className="flex items-center mt-1">
                      <div className="flex">
                        {[1, 2, 3].map((star) => (
                          <div key={star} className="w-3 h-3 bg-white/30 rounded-full mr-1"></div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                    <div>
                      <div className="opacity-75">TSD Real</div>
                      <div className="font-bold">{tstdReal.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="opacity-75">TSD al 100%</div>
                      <div className="font-bold">{tstdAl100.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="bg-white/10 rounded p-3 mb-4">
                    <div className="text-xs opacity-75 mb-2">Ajustar Porcentaje TSD</div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <input
                          type="number"
                          min="10"
                          max="100"
                          value={porcentajeTSTD}
                          onChange={(e) => setPorcentajeTSTD(Number(e.target.value))}
                          className="w-full bg-white/20 border border-white/30 rounded-lg px-3 py-2 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-white/50 text-center font-bold"
                          placeholder="55"
                        />
                      </div>
                      <div className="bg-white/20 px-3 py-2 rounded-lg text-sm font-medium min-w-[40px] text-center">
                        %
                      </div>
                    </div>
                  </div>
                  <div className="text-sm opacity-90">Cant. Operarios: {numeroOperarios}</div>
                </div>
              </div>

              {/* Layout para pantallas grandes (lg y superiores) */}
              <div className="hidden lg:block">
                {/* Imagen del estilo */}
                <div className="relative">
                  <div className="w-full h-96 bg-gray-100 overflow-hidden">
                    {imageLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                      </div>
                    )}
                    {!imageError ? (
                      <img
                        src={imageUrl || "/placeholder.svg"}
                        alt={imageEstilo || "Prenda"}
                        className={`w-full h-full object-cover transition-opacity duration-300 ${imageLoading ? "opacity-0" : "opacity-100"}`}
                        onLoad={handleImageLoad}
                        onError={handleImageError}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-200">
                        <span className="text-gray-500">Sin imagen</span>
                      </div>
                    )}
                    {imageEstilo && (
                      <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-sm font-medium">
                        {imageEstilo}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card principal estilo LACOSTE */}
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white px-4 py-6 relative">
                  <div className="mb-2">
                    <div className="text-sm opacity-90">Producción Meta</div>
                  </div>
                  <div className="mb-4">
                    <div className="text-4xl font-bold">{produccionMeta}</div>
                    <div className="flex items-center mt-1">
                      <div className="flex">
                        {[1, 2, 3].map((star) => (
                          <div key={star} className="w-3 h-3 bg-white/30 rounded-full mr-1"></div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm mb-4">
                    <div>
                      <div className="opacity-75">TSD Real</div>
                      <div className="font-bold">{tstdReal.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="opacity-75">TSD al 100%</div>
                      <div className="font-bold">{tstdAl100.toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="bg-white/10 rounded p-3 mb-4">
                    <div className="text-xs opacity-75 mb-2">Ajustar Porcentaje TSD</div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1">
                        <input
                          type="number"
                          min="10"
                          max="100"
                          value={porcentajeTSTD}
                          onChange={(e) => setPorcentajeTSTD(Number(e.target.value))}
                          className="w-full bg-white/20 border border-white/30 rounded-lg px-3 py-2 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-white/50 text-center font-bold"
                          placeholder="55"
                        />
                      </div>
                      <div className="bg-white/20 px-3 py-2 rounded-lg text-sm font-medium min-w-[40px] text-center">
                        %
                      </div>
                    </div>
                  </div>
                  <div className="text-sm opacity-90">Cant. Operarios: {numeroOperarios}</div>
                </div>

                {/* Cards de eficiencias en la parte inferior */}
                <div className="p-4 bg-gray-50">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-3 rounded-lg text-center">
                      <div className="text-xs opacity-90 mb-1">Ef. Cotizada</div>
                      <div className="text-lg font-bold">{eficienciaEntrada.toFixed(0)}%</div>
                    </div>
                    <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-3 rounded-lg text-center">
                      <div className="text-xs opacity-90 mb-1">Ef. Salida</div>
                      <div className="text-lg font-bold">{eficienciaSalidaCalculadaCorrecta.toFixed(0)}%</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Cards de eficiencias para pantallas pequeñas y medianas */}
              <div className="p-4 bg-gray-50 sm:block md:block lg:hidden">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-3 rounded-lg text-center">
                    <div className="text-xs opacity-90 mb-1">Ef. Cotizada</div>
                    <div className="text-lg font-bold">{eficienciaEntrada.toFixed(0)}%</div>
                  </div>
                  <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-3 rounded-lg text-center">
                    <div className="text-xs opacity-90 mb-1">Ef. Salida</div>
                    <div className="text-lg font-bold">{eficienciaSalidaCalculadaCorrecta.toFixed(0)}%</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Balance de línea con cards compactas */}
        <div className="lg:col-span-3">
          <Card className="shadow-md">
            <CardHeader>
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <CardTitle>Balance de línea</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportarPDF}
                    className="bg-green-50 hover:bg-green-100 border-green-300 text-green-700"
                  >
                    <Download className="h-4 w-4 mr-1" />
                    Descargar PDF
                  </Button>
                </div>

                {/* Información de la fecha seleccionada */}
                {selectedDate && (
                  <Card className="shadow-md bg-gradient-to-r from-blue-50 to-indigo-50">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <CalendarDays className="h-5 w-5 text-blue-600" />
                            <span className="font-semibold text-blue-800">{formatDate(selectedDate)}</span>
                          </div>
                          <Badge variant="outline" className="bg-white">
                            {filteredData.length} registros encontrados
                          </Badge>
                        </div>
                        {/* {filteredData.length > 0 && (
                          <div className="text-right">
                            <span className="text-lg font-semibold bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
                              Eficiencia del día: {eficienciaPromedio.toFixed(1)}%
                            </span>
                          </div>
                        )} */}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Filtros reorganizados */}
                <div className="flex flex-wrap items-center gap-4">
                  {/* Filtro por Estilo Cliente (primero) */}
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium whitespace-nowrap">Estilo Cliente:</label>
                    <Popover open={openCliente} onOpenChange={setOpenCliente}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openCliente}
                          className="w-[200px] justify-between bg-transparent"
                        >
                          {selectedEstilosCliente.length === 0
                            ? "Seleccionar estilos..."
                            : `${selectedEstilosCliente.length} seleccionado(s)`}
                          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[200px] p-0">
                        <Command>
                          <div className="flex items-center border-b px-3">
                            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                            <CommandInput placeholder="Buscar estilo..." className="h-9 flex-1" />
                          </div>
                          <CommandList>
                            <CommandEmpty>No se encontraron estilos.</CommandEmpty>
                            <CommandGroup>
                              {estilosCliente.map((estilo) => (
                                <CommandItem
                                  key={estilo}
                                  value={estilo}
                                  onSelect={() => handleEstiloClienteToggle(estilo)}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedEstilosCliente.includes(estilo) ? "opacity-100" : "opacity-0",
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

                  {/* Filtro por Estilo Nettalco (segundo, filtrado) */}
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium whitespace-nowrap">Estilo Nettalco:</label>
                    <Popover open={openNettalco} onOpenChange={setOpenNettalco}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openNettalco}
                          className="w-[200px] justify-between bg-transparent"
                          disabled={estilosNettalcoFiltrados.length === 0}
                        >
                          {selectedEstilosNettalco.length === 0
                            ? estilosNettalcoFiltrados.length === 0
                              ? "Sin estilos disponibles"
                              : "Seleccionar estilos..."
                            : `${selectedEstilosNettalco.length} seleccionado(s)`}
                          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[200px] p-0">
                        <Command>
                          <div className="flex items-center border-b px-3">
                            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                            <CommandInput placeholder="Buscar estilo..." className="h-9 flex-1" />
                          </div>
                          <CommandList>
                            <CommandEmpty>No se encontraron estilos.</CommandEmpty>
                            <CommandGroup>
                              {estilosNettalcoFiltrados.map((estilo) => (
                                <CommandItem
                                  key={estilo}
                                  value={estilo}
                                  onSelect={() => handleEstiloNettalcoToggle(estilo)}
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

                  {/* Botón limpiar filtros */}
                  {(selectedEstilosCliente.length > 0 || selectedEstilosNettalco.length > 0) && (
                    <Button variant="outline" size="sm" onClick={limpiarFiltros}>
                      Limpiar Filtros
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {filteredData.length === 0 ? (
                <div className="text-center py-12">
                  <CalendarDays className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">No hay datos para esta fecha</h3>
                  <p className="text-gray-500 mb-4">No se encontraron registros para el {formatDate(selectedDate)}</p>
                  <div className="flex justify-center gap-2">
                    <Button variant="outline" onClick={() => {}}>
                      Ir a hoy
                    </Button>
                    {availableDates.length > 0 && (
                      <Button variant="outline" onClick={() => {}}>
                        Ir a primera fecha disponible
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                /* Tabla unificada con encabezados comunes */
                <div className="space-y-1">
                  {/* Encabezados de columna unificados */}
                  <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-t-md px-2 py-2 grid grid-cols-11 gap-2">
                    <div className="col-span-2 text-xs font-medium">Operario</div>
                    <div className="col-span-1 text-xs font-medium">Espec</div>
                    <div className="col-span-4 text-xs font-medium">Operación</div>
                    <div className="col-span-2 text-xs font-medium">Tipo Maq.</div>
                    <div className="col-span-2 text-xs font-medium">Eficiencia</div>
                  </div>

                  {/* Cards de operadores sin encabezados repetidos */}
                  {currentOperadores.map((operador, index) => (
                    <Card key={operador.operadorId} className="border-l-4 border-l-blue-500 shadow-sm">
                      <CardContent className="p-0">
                        {/* Filas de específicas */}
                        {operador.especificas.map((especifica, especificaIndex) => (
                          <div
                            key={especificaIndex}
                            className={`grid grid-cols-11 gap-2 px-2 py-1 ${
                              especificaIndex % 2 === 0 ? "bg-white" : "bg-gray-50"
                            }`}
                          >
                            {/* Columna de operario - solo mostrar en la primera específica */}
                            <div className="col-span-2">
                              {especificaIndex === 0 ? (
                                <div>
                                  <div className="text-sm font-medium text-blue-600">{operador.operadorId}</div>
                                  <div className="text-xs text-gray-600">{operador.operador}</div>
                                  <Badge
                                    variant="secondary"
                                    className={`text-xs mt-1 ${getEfficiencyColor(operador.eficienciaPromedio)}`}
                                  >
                                    {operador.eficienciaPromedio.toFixed(1)}%
                                  </Badge>
                                </div>
                              ) : (
                                <div className="text-xs text-gray-400">└─</div>
                              )}
                            </div>

                            {/* Columnas de específica */}
                            <div className="col-span-1">
                              <span className="text-xs font-medium text-blue-600">{especifica.especifica}</span>
                            </div>
                            <div className="col-span-4">
                              <div className="text-xs truncate max-w-xs" title={especifica.descripcion}>
                                {especifica.descripcion}
                              </div>
                            </div>
                            <div className="col-span-2">
                              <Badge variant="outline" className="bg-gray-50 text-xs px-1 py-0">
                                {especifica.tipoMaquina}
                              </Badge>
                            </div>
                            
                            <div className="col-span-2">
                              <div className="flex items-center gap-1">
                                <span className="text-xs">{getEfficiencyIcon(especifica.eficiencia)}</span>
                                <Badge
                                  variant="secondary"
                                  className={`${getEfficiencyColor(especifica.eficiencia)} text-xs px-1 py-0`}
                                >
                                  {especifica.eficiencia.toFixed(1)}%
                                </Badge>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Controles de paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                  <div className="text-sm text-gray-600">
                    Mostrando {startIndex + 1}-{Math.min(endIndex, operadoresData.length)} de {operadoresData.length}{" "}
                    operadores
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handlePrevPage} disabled={currentPage === 1}>
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>

                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          size="sm"
                          className="w-8 h-8 p-0"
                          onClick={() => handlePageChange(page)}
                        >
                          {page}
                        </Button>
                      ))}
                    </div>

                    <Button variant="outline" size="sm" onClick={handleNextPage} disabled={currentPage === totalPages}>
                      Siguiente
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}