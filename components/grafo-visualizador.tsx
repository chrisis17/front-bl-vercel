"use client"

import { useImperativeHandle } from "react"

import { useCallback, useEffect, useRef, forwardRef, useState } from "react"
import {
  Background,
  Controls,
  type Edge,
  type Node,
  ReactFlowProvider,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlow,
  MarkerType,
  addEdge,
  type Connection,
  type EdgeMouseHandler,
  type NodeMouseHandler,
} from "reactflow"
import "reactflow/dist/style.css"
import dagre from "dagre"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trash2, Edit, Link, X, Plus, Percent, Search, Loader2 } from "lucide-react"

interface Conexion {
  activo: boolean
  id_especifica: string
  id_especifica_siguiente: string
  id_tarifado: string
  id_estilo_cliente?: string
  color?: string
}

interface Especifica {
  activo: boolean
  descripcion: string
  id_especifica: string
  tiempo_estandar: number
}

interface Operador {
  activo: boolean
  id_operador: string
  nombre: string
}

interface VarianteEspecifica {
  id_especifica: string
  descripcion: string
  variante: number
  tiempo_estandar: number
}

interface GrafoVisualizadorProps {
  conexiones: Conexion[]
  especificas: { [key: string]: Especifica }
  operadores: { [key: string]: Operador }
  tarifado: string
  onGrafoChange?: () => void
  onNuevaConexion?: (conexion: Conexion) => void
  onEliminarConexion?: (conexion: Conexion) => void
  onValidacionGrafo?: (esValido: boolean) => void
  onAsignarOperadores?: (
    especificaId: string,
    operadoresData: Array<{ id_operario: string; eficiencia: number }>,
  ) => void
  onMostrarPopupAdicional?: () => void
  // Nuevas props para el historial - RESTAURADAS
  onRegistrarEliminarEspecifica?: (idEspecifica: string) => void
  onRegistrarAgregarEspecifica?: (idEspecifica: string, descripcion: string, tiempoEstandar: number) => void
  onRegistrarCambiarEspecifica?: (
    idEspecifica: string,
    idEspecificaNuevo: string,
    descripcion: string,
    tiempoEstandar: number,
  ) => void
  onRegistrarAgregarArista?: (idEspecifica: string, idEspecificaSiguiente: string) => void
  onRegistrarEliminarArista?: (idEspecifica: string, idEspecificaSiguiente: string) => void
}

// Interfaz para las funciones expuestas via ref
export interface GrafoVisualizadorRef {
  agregarNodoAdicional: (motivo: string) => void
  agregarNodoEspecifica: (variante: VarianteEspecifica) => void
  reorganizarGrafo: () => void
  mostrarPopupAdicional: () => void
}

// Componente para el popup de nodo
interface NodoPopupProps {
  nodo: Node
  onClose: () => void
  onEliminar: () => void
  onAgregarOperador: () => void
  onCambiarEspecifica: () => void
  onAgregarConexion: () => void
}

function NodoPopup({
  nodo,
  onClose,
  onEliminar,
  onAgregarOperador,
  onCambiarEspecifica,
  onAgregarConexion,
}: NodoPopupProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">
            {nodo.type === "adicional" ? "Nodo Adicional" : "Especifica"}: {nodo.data.label}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="text-base mb-4">
          {nodo.type === "adicional" ? `Motivo: ${nodo.data.descripcion}` : `Descripción: ${nodo.data.descripcion}`}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <Button
            onClick={onEliminar}
            variant="outline"
            className="flex items-center justify-center gap-2 text-base h-14 bg-red-50 hover:bg-red-100 border-red-300"
          >
            <Trash2 size={20} />
            Eliminar Nodo
          </Button>

          <Button
            onClick={onCambiarEspecifica}
            variant="outline"
            className="flex items-center justify-center gap-2 text-base h-14 bg-blue-50 hover:bg-blue-100 border-blue-300"
          >
            <Edit size={20} />
            Cambiar Especifica
          </Button>

          <Button
            onClick={onAgregarConexion}
            variant="outline"
            className="flex items-center justify-center gap-2 text-base h-14 bg-green-50 hover:bg-green-100 border-green-300"
          >
            <Link size={20} />
            Agregar Conexión
          </Button>
        </div>
      </div>
    </div>
  )
}

// Interfaz para los datos de operador con eficiencia
interface OperadorConEficiencia {
  id_operario: string
  eficiencia: number
}

// Componente para el popup de agregar operadores
interface OperadorPopupProps {
  nodo: Node
  operadores: { [key: string]: Operador }
  onClose: () => void
  onAsignar: (operadoresData: Array<{ id_operario: string; eficiencia: number }>) => void
}

function OperadorPopup({ nodo, operadores, onClose, onAsignar }: OperadorPopupProps) {
  const [operadoresSeleccionados, setOperadoresSeleccionados] = useState<Array<{ id: string; eficiencia: number }>>([
    { id: "", eficiencia: 80 },
  ])
  const [cargando, setCargando] = useState(false)

  // Filtrar operadores activos
  const operadoresActivos = Object.values(operadores).filter((op) => op.activo)

  const agregarOperador = () => {
    setOperadoresSeleccionados([...operadoresSeleccionados, { id: "", eficiencia: 80 }])
  }

  const eliminarOperador = (index: number) => {
    setOperadoresSeleccionados(operadoresSeleccionados.filter((_, i) => i !== index))
  }

  const cambiarOperador = (index: number, operadorId: string) => {
    const nuevosOperadores = [...operadoresSeleccionados]
    nuevosOperadores[index].id = operadorId
    setOperadoresSeleccionados(nuevosOperadores)
  }

  const cambiarEficiencia = (index: number, eficiencia: number) => {
    // Limitar la eficiencia entre 0 y 100
    const eficienciaLimitada = Math.min(Math.max(eficiencia, 0), 100)

    const nuevosOperadores = [...operadoresSeleccionados]
    nuevosOperadores[index].eficiencia = eficienciaLimitada
    setOperadoresSeleccionados(nuevosOperadores)
  }

  const confirmarAsignacion = async () => {
    // Filtrar operadores válidos (no vacíos)
    const operadoresValidos = operadoresSeleccionados.filter((op) => op.id.trim() !== "")

    if (operadoresValidos.length === 0) {
      alert("Debe seleccionar al menos un operador")
      return
    }

    // Verificar que no haya duplicados
    const idsOperadores = operadoresValidos.map((op) => op.id)
    if (new Set(idsOperadores).size !== idsOperadores.length) {
      alert("No puede seleccionar el mismo operador múltiples veces")
      return
    }

    // Convertir los datos al formato requerido para la API
    const operadoresData = operadoresValidos.map((op) => ({
      id_operario: op.id,
      eficiencia: op.eficiencia / 100, // Convertir de porcentaje a decimal
    }))

    setCargando(true)
    try {
      await onAsignar(operadoresData)
      onClose()
    } catch (error) {
      console.error("Error al asignar operadores:", error)
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-lg mx-4">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-xl font-semibold">Asignar Operadores</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        <div className="p-4">
          <div className="mb-4">
            <p className="text-base font-medium">
              Específica: <span className="text-blue-600">{nodo.data.label}</span>
            </p>
            <p className="text-sm text-gray-600">{nodo.data.descripcion}</p>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto">
            {operadoresSeleccionados.map((operador, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className="flex-1">
                  <Select value={operador.id} onValueChange={(value) => cambiarOperador(index, value)}>
                    <SelectTrigger className="text-base h-12">
                      <SelectValue placeholder="Seleccionar operador..." />
                    </SelectTrigger>
                    <SelectContent>
                      {operadoresActivos.map((op) => (
                        <SelectItem key={op.id_operador} value={op.id_operador}>
                          <div className="flex flex-col">
                            <span className="font-medium">{op.id_operador}</span>
                            <span className="text-sm text-gray-600">{op.nombre}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="w-24 relative">
                  <Input
                    type="number"
                    value={operador.eficiencia}
                    onChange={(e) => cambiarEficiencia(index, Number.parseInt(e.target.value) || 0)}
                    className="pr-8 text-right"
                    min="0"
                    max="100"
                  />
                  <Percent size={16} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
                </div>

                {operadoresSeleccionados.length > 1 && (
                  <Button onClick={() => eliminarOperador(index)} variant="outline" size="sm" className="h-12 w-12 p-0">
                    <X size={16} />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-center">
            <Button onClick={agregarOperador} variant="outline" className="flex items-center gap-2">
              <Plus size={16} />
              Agregar otro operador
            </Button>
          </div>
        </div>

        <div className="p-4 border-t bg-gray-50 flex gap-2 justify-end">
          <Button onClick={onClose} variant="outline" className="text-lg h-12" disabled={cargando}>
            Cancelar
          </Button>
          <Button onClick={confirmarAsignacion} className="text-lg h-12" disabled={cargando}>
            {cargando ? "Asignando..." : "Asignar Operadores"}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Componente para el popup de solicitar adicional
interface AdicionalPopupProps {
  onClose: () => void
  onConfirmar: (tipo: "motivo" | "especifica", datos: any) => void
  modo?: "agregar" | "cambiar"
  nodoACambiar?: Node | null
}

function AdicionalPopup({ onClose, onConfirmar, modo = "agregar", nodoACambiar }: AdicionalPopupProps) {
  // CAMBIO: Por defecto mostrar la vista de "motivo"
  const [activeTab, setActiveTab] = useState<string>("motivo")
  const [motivoAdicional, setMotivoAdicional] = useState<string>("")
  const [idEspecifica, setIdEspecifica] = useState<string>("")
  const [variantes, setVariantes] = useState<VarianteEspecifica[]>([])
  const [varianteSeleccionada, setVarianteSeleccionada] = useState<VarianteEspecifica | null>(null)
  const [cargandoVariantes, setCargandoVariantes] = useState<boolean>(false)
  const [errorVariantes, setErrorVariantes] = useState<string>("")

  const obtenerVariantes = async () => {
    if (!idEspecifica.trim()) {
      alert("Por favor ingrese un ID de específica")
      return
    }

    setCargandoVariantes(true)
    setErrorVariantes("")
    setVariantes([])
    setVarianteSeleccionada(null)

    try {
      const response = await fetch(`http://128.0.17.6:4001/api/especificas/variantes/${idEspecifica.trim()}`)

      if (!response.ok) {
        throw new Error(`Error HTTP: ${response.status}`)
      }

      const data: VarianteEspecifica[] = await response.json()
      setVariantes(data)

      if (data.length === 0) {
        setErrorVariantes("No se encontraron variantes para esta específica")
      }
    } catch (error) {
      console.error("Error al obtener variantes:", error)
      setErrorVariantes(error instanceof Error ? error.message : "Error desconocido")
    } finally {
      setCargandoVariantes(false)
    }
  }

  const confirmarMotivo = () => {
    if (!motivoAdicional.trim()) {
      alert("Por favor ingrese el motivo del adicional")
      return
    }

    onConfirmar("motivo", { motivo: motivoAdicional.trim() })
  }

  const confirmarEspecifica = () => {
    if (!varianteSeleccionada) {
      alert("Por favor seleccione una variante")
      return
    }

    onConfirmar("especifica", varianteSeleccionada)
  }

  const titulo = modo === "cambiar" ? "Cambiar Especifica" : "Solicitar Adicional"
  const textoBoton = modo === "cambiar" ? "Cambiar" : "Solicitar"

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-full max-w-md mx-4">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-xl font-semibold">{titulo}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>

        {modo === "cambiar" && nodoACambiar && (
          <div className="px-4 pt-2 pb-0">
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 mb-2">
              <p className="text-sm text-blue-800">
                <strong>Cambiando nodo:</strong> {nodoACambiar.data.label}
              </p>
              <p className="text-xs text-blue-600">
                {nodoACambiar.type === "adicional"
                  ? `Causa Raiz actual: ${nodoACambiar.data.descripcion}`
                  : `Descripción actual: ${nodoACambiar.data.descripcion}`}
              </p>
            </div>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-4 pt-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="motivo">Por Causa Raiz</TabsTrigger>
              <TabsTrigger value="especifica">Por Específica</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="motivo" className="p-4">
            <div>
              <label htmlFor="motivo" className="block text-base font-medium mb-2">
                Causa Raiz del adicional:
              </label>
              <Input
                id="motivo"
                type="text"
                placeholder="Ingrese el motivo del adicional..."
                value={motivoAdicional}
                onChange={(e) => setMotivoAdicional(e.target.value)}
                className="w-full text-lg h-12"
                autoFocus={activeTab === "motivo"}
              />
            </div>

            <div className="mt-4 flex justify-end">
              <Button onClick={confirmarMotivo} disabled={!motivoAdicional.trim()} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                {textoBoton}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="especifica" className="p-4">
            <div className="space-y-4">
              <div>
                <label htmlFor="id-especifica" className="block text-base font-medium mb-2">
                  ID de Específica:
                </label>
                <div className="flex gap-2">
                  <Input
                    id="id-especifica"
                    type="text"
                    placeholder="Ingrese el ID de la específica..."
                    value={idEspecifica}
                    onChange={(e) => setIdEspecifica(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={obtenerVariantes}
                    disabled={cargandoVariantes || !idEspecifica.trim()}
                    className="whitespace-nowrap"
                  >
                    {cargandoVariantes ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Cargando...
                      </>
                    ) : (
                      <>
                        <Search className="mr-2 h-4 w-4" />
                        Obtener Variantes
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {errorVariantes && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-600 text-sm">
                  {errorVariantes}
                </div>
              )}

              {variantes.length > 0 && (
                <div>
                  <label className="block text-base font-medium mb-2">Seleccione una variante:</label>
                  <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-2">
                    {variantes.map((variante) => (
                      <div
                        key={`${variante.id_especifica}-${variante.variante}`}
                        className={`p-3 border rounded-md cursor-pointer transition-colors ${
                          varianteSeleccionada?.id_especifica === variante.id_especifica &&
                          varianteSeleccionada?.variante === variante.variante
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-blue-300 hover:bg-blue-50"
                        }`}
                        onClick={() => setVarianteSeleccionada(variante)}
                      >
                        <div className="font-medium">{variante.id_especifica}</div>
                        <div className="text-sm text-gray-600">{variante.descripcion}</div>
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>Variante: {variante.variante}</span>
                          <span>Tiempo estándar: {variante.tiempo_estandar}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <Button
                onClick={confirmarEspecifica}
                disabled={!varianteSeleccionada}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                {textoBoton}
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        <div className="p-4 border-t bg-gray-50 flex justify-end">
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  )
}

// Componente personalizado para los nodos normales
function EspecificaNode({
  data,
  selected,
}: {
  data: {
    label: string
    descripcion: string
    modoConexion?: boolean
    esOrigen?: boolean
    puedeConectar?: boolean
  }
  selected?: boolean
}) {
  const { modoConexion, esOrigen, puedeConectar } = data

  // Determinar las clases CSS basadas en el estado
  let containerClasses =
    "relative px-6 py-4 shadow-lg rounded-lg bg-white border-2 transition-all duration-300 min-w-[160px]"

  if (modoConexion) {
    if (esOrigen) {
      containerClasses += " border-green-500 bg-green-50 ring-2 ring-green-300"
    } else if (puedeConectar) {
      containerClasses += " border-blue-400 hover:border-blue-600 cursor-pointer animate-pulse hover:bg-blue-50"
    } else {
      containerClasses += " border-gray-300 opacity-60"
    }
  } else {
    containerClasses += " border-gray-300 hover:border-blue-400"
  }

  return (
    <div className={containerClasses}>
      {/* Punto izquierdo (verde - target) */}
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="w-4 h-4 bg-green-500 border-2 border-white shadow-md hover:bg-green-600 transition-colors cursor-crosshair"
        style={{ left: -8 }}
      />

      {/* Punto derecho (azul - source) */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="w-4 h-4 bg-blue-500 border-2 border-white shadow-md hover:bg-blue-600 transition-colors cursor-crosshair"
        style={{ right: -8 }}
      />

      <div className="flex flex-col items-center text-center">
        <div className="font-bold text-gray-800 text-base">{data.label}</div>
        <div className="text-sm text-gray-600 mt-1 max-w-[140px] leading-tight">{data.descripcion}</div>
        {modoConexion && esOrigen && <div className="text-xs text-green-600 mt-1 font-medium">ORIGEN</div>}
        {modoConexion && puedeConectar && (
          <div className="text-xs text-blue-600 mt-1 font-medium">CLIC PARA CONECTAR</div>
        )}
      </div>
    </div>
  )
}

// Componente personalizado para los nodos adicionales
function AdicionalNode({
  data,
  selected,
}: {
  data: {
    label: string
    descripcion: string // CAMBIO: Ahora usa descripcion en lugar de motivo
    modoConexion?: boolean
    esOrigen?: boolean
    puedeConectar?: boolean
  }
  selected?: boolean
}) {
  const { modoConexion, esOrigen, puedeConectar } = data

  // Determinar las clases CSS basadas en el estado
  let containerClasses =
    "relative px-4 py-3 shadow-lg rounded-lg bg-blue-100 border-2 transition-all duration-300 min-w-[140px]"

  if (modoConexion) {
    if (esOrigen) {
      containerClasses += " border-green-500 bg-green-100 ring-2 ring-green-300"
    } else if (puedeConectar) {
      containerClasses += " border-blue-600 hover:border-blue-800 cursor-pointer animate-pulse hover:bg-blue-200"
    } else {
      containerClasses += " border-blue-400 opacity-60"
    }
  } else {
    containerClasses += " border-blue-400 hover:border-blue-600"
  }

  return (
    <div className={containerClasses}>
      {/* Punto izquierdo (verde - target) */}
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="w-4 h-4 bg-green-500 border-2 border-white shadow-md hover:bg-green-600 transition-colors cursor-crosshair"
        style={{ left: -8 }}
      />

      {/* Punto derecho (azul - source) */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="w-4 h-4 bg-blue-500 border-2 border-white shadow-md hover:bg-blue-600 transition-colors cursor-crosshair"
        style={{ right: -8 }}
      />

      <div className="flex flex-col items-center text-center">
        <div className="font-bold text-blue-800 text-base">ADICIONAL</div>
        <div className="text-sm text-blue-600 mt-1 max-w-[120px] leading-tight">{data.descripcion}</div>
        {modoConexion && esOrigen && <div className="text-xs text-green-600 mt-1 font-medium">ORIGEN</div>}
        {modoConexion && puedeConectar && (
          <div className="text-xs text-blue-600 mt-1 font-medium">CLIC PARA CONECTAR</div>
        )}
      </div>
    </div>
  )
}

// Definir los tipos de nodos personalizados
const nodeTypes = {
  especifica: EspecificaNode,
  adicional: AdicionalNode,
}

// Función para distribuir automáticamente el grafo usando dagre
const getLayoutedElements = (nodes: Node[], edges: Edge[], direction = "LR") => {
  const dagreGraph = new dagre.graphlib.Graph()
  dagreGraph.setDefaultEdgeLabel(() => ({}))
  dagreGraph.setGraph({ rankdir: direction })

  // Establecer nodos con sus dimensiones
  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: 200, height: 100 })
  })

  // Establecer aristas
  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target)
  })

  // Calcular layout
  dagre.layout(dagreGraph)

  // Obtener posiciones de nodos
  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id)
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - 100, // Centrar el nodo (ancho/2)
        y: nodeWithPosition.y - 50, // Centrar el nodo (alto/2)
      },
    }
  })

  return { nodes: layoutedNodes, edges }
}

// Función para validar si el grafo está bien conectado
const validarGrafoConectado = (nodes: Node[], edges: Edge[]): boolean => {
  if (nodes.length === 0) return true
  if (nodes.length === 1) return true

  // Crear un mapa de adyacencia (grafo no dirigido para verificar conectividad)
  const adjacencia = new Map<string, Set<string>>()

  // Inicializar todos los nodos
  nodes.forEach((node) => {
    adjacencia.set(node.id, new Set())
  })

  // Agregar conexiones (bidireccionales para verificar conectividad)
  edges.forEach((edge) => {
    adjacencia.get(edge.source)?.add(edge.target)
    adjacencia.get(edge.target)?.add(edge.source)
  })

  // Verificar que no haya nodos aislados (sin conexiones)
  for (const [nodeId, connections] of adjacencia) {
    if (connections.size === 0) {
      return false // Nodo aislado encontrado
    }
  }

  // Verificar conectividad usando BFS
  const visitados = new Set<string>()
  const cola = [nodes[0].id]
  visitados.add(nodes[0].id)

  while (cola.length > 0) {
    const nodoActual = cola.shift()!
    const vecinos = adjacencia.get(nodoActual) || new Set()

    for (const vecino of vecinos) {
      if (!visitados.has(vecino)) {
        visitados.add(vecino)
        cola.push(vecino)
      }
    }
  }

  // El grafo está conectado si todos los nodos fueron visitados
  return visitados.size === nodes.length
}

// Modificar la función GrafoVisualizador para envolver todo con ReactFlowProvider
export const GrafoVisualizador = forwardRef<GrafoVisualizadorRef, GrafoVisualizadorProps>(
  (
    {
      conexiones,
      especificas,
      operadores,
      tarifado,
      onGrafoChange,
      onNuevaConexion,
      onEliminarConexion,
      onValidacionGrafo,
      onAsignarOperadores,
      onMostrarPopupAdicional,
      onRegistrarEliminarEspecifica,
      onRegistrarAgregarEspecifica,
      onRegistrarCambiarEspecifica,
      onRegistrarAgregarArista,
      onRegistrarEliminarArista,
    },
    ref,
  ) => {
    return (
      <ReactFlowProvider>
        <GrafoVisualizadorInterno
          ref={ref}
          conexiones={conexiones}
          especificas={especificas}
          operadores={operadores}
          tarifado={tarifado}
          onGrafoChange={onGrafoChange}
          onNuevaConexion={onNuevaConexion}
          onEliminarConexion={onEliminarConexion}
          onValidacionGrafo={onValidacionGrafo}
          onAsignarOperadores={onAsignarOperadores}
          onMostrarPopupAdicional={onMostrarPopupAdicional}
          onRegistrarEliminarEspecifica={onRegistrarEliminarEspecifica}
          onRegistrarAgregarEspecifica={onRegistrarAgregarEspecifica}
          onRegistrarCambiarEspecifica={onRegistrarCambiarEspecifica}
          onRegistrarAgregarArista={onRegistrarAgregarArista}
          onRegistrarEliminarArista={onRegistrarEliminarArista}
        />
      </ReactFlowProvider>
    )
  },
)

GrafoVisualizador.displayName = "GrafoVisualizador"

// Crear un componente interno que use los hooks de ReactFlow
const GrafoVisualizadorInterno = forwardRef<GrafoVisualizadorRef, GrafoVisualizadorProps>(
  (
    {
      conexiones,
      especificas,
      operadores,
      tarifado,
      onGrafoChange,
      onNuevaConexion,
      onEliminarConexion,
      onValidacionGrafo,
      onAsignarOperadores,
      onMostrarPopupAdicional,
      onRegistrarEliminarEspecifica,
      onRegistrarAgregarEspecifica,
      onRegistrarCambiarEspecifica,
      onRegistrarAgregarArista,
      onRegistrarEliminarArista,
    },
    ref,
  ) => {
    const [nodes, setNodes, onNodesChange] = useNodesState([])
    const [edges, setEdges, onEdgesChange] = useEdgesState([])
    const containerRef = useRef<HTMLDivElement>(null)
    const { screenToFlowPosition } = useReactFlow()

    // Estado para el popup del nodo
    const [nodoSeleccionado, setNodoSeleccionado] = useState<Node | null>(null)

    // Estado para el popup de operadores
    const [mostrandoPopupOperadores, setMostrandoPopupOperadores] = useState<boolean>(false)

    // Estado para el popup de adicional
    const [mostrandoPopupAdicional, setMostrandoPopupAdicional] = useState<boolean>(false)
    const [modoPopupAdicional, setModoPopupAdicional] = useState<"agregar" | "cambiar">("agregar")
    const [nodoACambiar, setNodoACambiar] = useState<Node | null>(null)

    // Estado para mantener el nodo para el popup de operadores
    const [nodoParaOperadores, setNodoParaOperadores] = useState<Node | null>(null)

    // Estados para el modo conexión
    const [modoConexion, setModoConexion] = useState<boolean>(false)
    const [nodoOrigen, setNodoOrigen] = useState<Node | null>(null)

    // Estado para controlar si es la primera carga (para aplicar layout automático)
    const [esPrimeraCarga, setEsPrimeraCarga] = useState<boolean>(true)

    // Función para validar el grafo y notificar al componente padre
    const validarYNotificarGrafo = useCallback(() => {
      const esValido = validarGrafoConectado(nodes, edges)
      if (onValidacionGrafo) {
        onValidacionGrafo(esValido)
      }
    }, [nodes, edges, onValidacionGrafo])

    // Validar el grafo cada vez que cambien los nodos o edges
    useEffect(() => {
      validarYNotificarGrafo()
    }, [validarYNotificarGrafo])

    // Función para reorganizar el grafo manualmente
    const reorganizarGrafo = useCallback(() => {
      if (nodes.length === 0 || edges.length === 0) return

      const { nodes: layoutedNodes } = getLayoutedElements(nodes, edges, "LR")
      setNodes(layoutedNodes)
    }, [nodes, edges, setNodes])

    // Función para agregar nodo adicional - CAMBIOS APLICADOS
    const agregarNodoAdicional = useCallback(
      (motivo: string) => {
        const nuevoId = String(Date.now())

        const posicionAleatoria = {
          x: Math.random() * 400 + 100,
          y: Math.random() * 300 + 100,
        }

        const nuevoNodoAdicional: Node = {
          id: nuevoId,
          type: "adicional",
          data: {
            label: "ADICIONAL",
            descripcion: motivo,
            modoConexion: false,
            esOrigen: false,
            puedeConectar: false,
          },
          position: posicionAleatoria,
          draggable: true,
        }

        setNodes((prev) => [...prev, nuevoNodoAdicional])

        // Registrar en el historial - RESTAURADO
        if (onRegistrarAgregarEspecifica) {
          onRegistrarAgregarEspecifica(nuevoId, motivo, -1)
        }

        if (onGrafoChange) {
          onGrafoChange()
        }
      },
      [onGrafoChange, setNodes, onRegistrarAgregarEspecifica],
    )

    // Función para agregar nodo de específica
    const agregarNodoEspecifica = useCallback(
      (variante: VarianteEspecifica) => {

        // Asegurar que el ID sea string
        const nuevoId = String(variante.id_especifica)

        // Verificar si ya existe un nodo con este ID
        const nodoExistente = nodes.find((node) => node.id === nuevoId)
        if (nodoExistente) {
          alert(`Ya existe un nodo con el ID ${nuevoId}`)
          return
        }

        // Posición aleatoria cercana al centro del grafo
        const posicionAleatoria = {
          x: Math.random() * 400 + 100, // Entre 100 y 500
          y: Math.random() * 300 + 100, // Entre 100 y 400
        }

        const nuevoNodo: Node = {
          id: nuevoId,
          type: "especifica",
          data: {
            label: String(variante.id_especifica),
            descripcion: variante.descripcion,
            modoConexion: false,
            esOrigen: false,
            puedeConectar: false,
          },
          position: posicionAleatoria,
          draggable: true,
        }


        // Añadir directamente al grafo sin reorganizar
        setNodes((prev) => {
          const nuevosNodos = [...prev, nuevoNodo]
          return nuevosNodos
        })

        // Registrar en el historial - RESTAURADO
        if (onRegistrarAgregarEspecifica) {
          onRegistrarAgregarEspecifica(nuevoId, variante.descripcion, variante.tiempo_estandar)
        }

        // Notificar cambio en el grafo
        if (onGrafoChange) {
          onGrafoChange()
        }
      },
      [nodes, onGrafoChange, setNodes, onRegistrarAgregarEspecifica],
    )

    // Función para cambiar un nodo existente - CAMBIOS APLICADOS
    const cambiarNodo = useCallback(
      (nodoOriginal: Node, tipo: "motivo" | "especifica", datos: any) => {
        const idOriginal = nodoOriginal.id

        setNodes((prevNodes) => {
          return prevNodes.map((node) => {
            if (node.id === nodoOriginal.id) {
              if (tipo === "motivo") {
                // Cambiar a nodo adicional
                const nodoModificado = {
                  ...node,
                  type: "adicional",
                  data: {
                    ...node.data,
                    label: "ADICIONAL",
                    descripcion: datos.motivo, // CAMBIO: Usar descripcion para el motivo
                  },
                }

                // Registrar en el historial - RESTAURADO
                if (onRegistrarCambiarEspecifica) {
                  onRegistrarCambiarEspecifica(idOriginal, datos.motivo, datos.motivo, -1)
                }

                return nodoModificado
              } else {
                // Si datos.variante está definido, concatenar como "id_variante"
                const idEspecificaNuevo =
                  typeof datos.variante !== "undefined"
                  ? `${String(datos.id_especifica)}-${datos.variante}`
                  : String(datos.id_especifica)

                // Cambiar a nodo de específica
                const nodoModificado = {
                  ...node,
                  type: "especifica",
                  data: {
                    ...node.data,
                    label: idEspecificaNuevo,
                    descripcion: datos.descripcion,
                  },
                }
                
                // Registrar en el historial - RESTAURADO
                if (onRegistrarCambiarEspecifica) {
                  onRegistrarCambiarEspecifica(
                    idOriginal,
                    idEspecificaNuevo,
                    datos.descripcion,
                    datos.tiempo_estandar,
                  )
                }

                return nodoModificado
              }
            }
            return node
          })
        })

        // Notificar cambio en el grafo
        if (onGrafoChange) {
          onGrafoChange()
        }
      },
      [setNodes, onGrafoChange, onRegistrarCambiarEspecifica],
    )

    // Función para mostrar el popup de adicional
    const mostrarPopupAdicionalInterno = useCallback(() => {
      setModoPopupAdicional("agregar")
      setNodoACambiar(null)
      setMostrandoPopupAdicional(true)
    }, [])

    // Función para manejar la confirmación del popup de adicional
    const handleConfirmarAdicional = useCallback(
      (tipo: "motivo" | "especifica", datos: any) => {
        if (modoPopupAdicional === "cambiar" && nodoACambiar) {
          // Cambiar nodo existente
          cambiarNodo(nodoACambiar, tipo, datos)
        } else {
          // Agregar nuevo nodo
          if (tipo === "motivo") {
            agregarNodoAdicional(datos.motivo)
          } else if (tipo === "especifica") {
            agregarNodoEspecifica(datos)
          }
        }

        setMostrandoPopupAdicional(false)
        setModoPopupAdicional("agregar")
      },
      [
        agregarNodoAdicional,
        agregarNodoEspecifica,
        cambiarNodo,
        modoPopupAdicional,
        nodoACambiar,
        setMostrandoPopupAdicional,
        setModoPopupAdicional,
      ],
    )

    // Exponer las funciones via ref
    useImperativeHandle(
      ref,
      () => ({
        agregarNodoAdicional,
        agregarNodoEspecifica,
        reorganizarGrafo,
        mostrarPopupAdicional: mostrarPopupAdicionalInterno,
      }),
      [agregarNodoAdicional, agregarNodoEspecifica, reorganizarGrafo, mostrarPopupAdicionalInterno],
    )

    // Función para activar modo conexión
    const activarModoConexion = useCallback(
      (nodoOrigen: Node) => {
        setModoConexion(true)
        setNodoOrigen(nodoOrigen)

        // Actualizar todos los nodos para mostrar el estado visual
        setNodes((nds) =>
          nds.map((node) => ({
            ...node,
            data: {
              ...node.data,
              modoConexion: true,
              esOrigen: node.id === nodoOrigen.id,
              puedeConectar: node.id !== nodoOrigen.id, // Todos los demás nodos pueden conectarse
            },
          })),
        )
      },
      [setNodes],
    )

    // Función para desactivar modo conexión
    const desactivarModoConexion = useCallback(() => {
      setModoConexion(false)
      setNodoOrigen(null)

      // Limpiar el estado visual de todos los nodos
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          data: {
            ...node.data,
            modoConexion: false,
            esOrigen: false,
            puedeConectar: false,
          },
        })),
      )
    }, [setNodes])

    // Función para encontrar la conexión correspondiente a un edge
    const encontrarConexionPorEdge = useCallback(
      (edge: Edge): Conexion | null => {
        const sourceNode = nodes.find((n) => n.id === edge.source)
        const targetNode = nodes.find((n) => n.id === edge.target)

        if (!sourceNode || !targetNode) return null

        // Usar siempre los IDs de los nodos
        const sourceId = sourceNode.id
        const targetId = targetNode.id

        return conexiones.find((c) => c.id_especifica === sourceId && c.id_especifica_siguiente === targetId) || null
      },
      [nodes, conexiones],
    )

    // Función para manejar clic en nodo
    const handleNodeClick: NodeMouseHandler = useCallback(
      (event, node) => {
        // Detener la propagación para evitar que el clic llegue al fondo
        event.stopPropagation()

        // Si estamos en modo conexión, crear la conexión
        if (modoConexion && nodoOrigen && node.id !== nodoOrigen.id) {
          // Usar siempre los IDs de los nodos
          const sourceId = nodoOrigen.id
          const targetId = node.id

          // Crear la nueva conexión
          const nuevaConexion: Conexion = {
            activo: true,
            id_especifica: sourceId,
            id_especifica_siguiente: targetId,
            id_tarifado: tarifado,
            color: "manual", // Marcar como conexión creada manualmente
          }

          // Crear edge visual con FLECHAS RESTAURADAS
          const newEdge: Edge = {
            id: `e-${nodoOrigen.id}-${node.id}-${Date.now()}`,
            source: nodoOrigen.id,
            target: node.id,
            style: {
              stroke: "#10b981", // Verde para conexiones manuales
              strokeWidth: 3,
            },
            animated: true,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: "#10b981",
              width: 20,
              height: 20,
            },
          }

          // Agregar edge sin reorganizar el grafo
          setEdges((eds) => addEdge(newEdge, eds))

          // Guardar conexión a través del callback
          if (onNuevaConexion) {
            onNuevaConexion(nuevaConexion)
          }

          // Registrar en el historial - RESTAURADO
          if (onRegistrarAgregarArista) {
            onRegistrarAgregarArista(sourceId, targetId)
          }

          // Notificar cambio en el grafo
          if (onGrafoChange) {
            onGrafoChange()
          }

          // Desactivar modo conexión
          desactivarModoConexion()

          return
        }

        // Si no estamos en modo conexión, mostrar popup normal
        if (!modoConexion) {
          setNodoSeleccionado(node)
        }
      },
      [
        modoConexion,
        nodoOrigen,
        tarifado,
        onNuevaConexion,
        onGrafoChange,
        setEdges,
        desactivarModoConexion,
        onRegistrarAgregarArista,
      ],
    )

    // Función para cerrar el popup
    const cerrarPopup = useCallback(() => {
      setNodoSeleccionado(null)
    }, [])

    // Función para cerrar el popup de operadores
    const cerrarPopupOperadores = useCallback(() => {
      setMostrandoPopupOperadores(false)
      setNodoParaOperadores(null)
    }, [])

    // Función para cerrar el popup de adicional
    const cerrarPopupAdicional = useCallback(() => {
      setMostrandoPopupAdicional(false)
      setModoPopupAdicional("agregar")
      setNodoACambiar(null)
    }, [])

    // Función para eliminar nodo y sus conexiones
    const eliminarNodo = useCallback(() => {
      if (!nodoSeleccionado) return

      const nodoId = nodoSeleccionado.id

      // Encontrar todas las conexiones relacionadas con este nodo
      const edgesRelacionados = edges.filter((edge) => edge.source === nodoId || edge.target === nodoId)

      // Eliminar conexiones del estado
      edgesRelacionados.forEach((edge) => {
        const conexionAEliminar = encontrarConexionPorEdge(edge)
        if (conexionAEliminar && onEliminarConexion) {
          onEliminarConexion(conexionAEliminar)
        }

        // Registrar eliminación de arista en el historial - RESTAURADO
        if (onRegistrarEliminarArista) {
          onRegistrarEliminarArista(edge.source, edge.target)
        }
      })

      // Registrar eliminación de nodo en el historial - RESTAURADO
      if (onRegistrarEliminarEspecifica) {
        onRegistrarEliminarEspecifica(nodoId)
      }

      // Eliminar el nodo sin reorganizar
      setNodes((nds) => nds.filter((n) => n.id !== nodoId))

      // Eliminar todas las conexiones relacionadas con este nodo sin reorganizar
      setEdges((eds) => eds.filter((e) => e.source !== nodoId && e.target !== nodoId))

      // Notificar cambio en el grafo
      if (onGrafoChange) {
        onGrafoChange()
      }

      // Cerrar popup
      cerrarPopup()
    }, [
      nodoSeleccionado,
      edges,
      onGrafoChange,
      setNodes,
      setEdges,
      encontrarConexionPorEdge,
      onEliminarConexion,
      onRegistrarEliminarEspecifica,
      onRegistrarEliminarArista,
      cerrarPopup,
    ])

    // Función para agregar operador
    const agregarOperador = useCallback(() => {
      if (!nodoSeleccionado) return

      // Solo permitir agregar operadores a nodos de especificas (no adicionales)
      if (nodoSeleccionado.type === "adicional") {
        alert("No se pueden asignar operadores a nodos adicionales")
        return
      }

      // Guardar el nodo para el popup de operadores
      setNodoParaOperadores(nodoSeleccionado)
      setMostrandoPopupOperadores(true)
      cerrarPopup()
    }, [nodoSeleccionado, cerrarPopup])

    // Función para asignar operadores
    const asignarOperadores = useCallback(
      async (operadoresData: Array<{ id_operario: string; eficiencia: number }>) => {
        if (!nodoParaOperadores || !onAsignarOperadores) return

        const especificaId = nodoParaOperadores.id
        await onAsignarOperadores(especificaId, operadoresData)
      },
      [nodoParaOperadores, onAsignarOperadores],
    )

    // Función para cambiar especifica
    const cambiarEspecifica = useCallback(() => {
      if (!nodoSeleccionado) return

      // Configurar el popup en modo "cambiar"
      setModoPopupAdicional("cambiar")
      setNodoACambiar(nodoSeleccionado)
      setMostrandoPopupAdicional(true)

      // Cerrar popup del nodo
      cerrarPopup()
    }, [nodoSeleccionado, cerrarPopup])

    // Función para agregar conexión
    const agregarConexion = useCallback(() => {
      if (!nodoSeleccionado) return

      // Activar modo conexión con el nodo seleccionado como origen
      activarModoConexion(nodoSeleccionado)

      // Cerrar popup
      cerrarPopup()
    }, [nodoSeleccionado, activarModoConexion, cerrarPopup])

    // Convertir las conexiones a nodos y aristas para ReactFlow
    useEffect(() => {
      // Extraer todos los IDs de especificas únicos de las conexiones actuales
      const especificasIds = new Set<string>()
      conexiones.forEach((c) => {
        especificasIds.add(c.id_especifica)
        especificasIds.add(c.id_especifica_siguiente)
      })

      // Mantener también los nodos que ya existen pero que podrían no tener conexiones
      nodes.forEach((node) => {
        especificasIds.add(node.id)
      })

      // Si no hay conexiones pero ya hay nodos, mantener los nodos existentes
      if (conexiones.length === 0 && nodes.length > 0) {
        // Solo actualizar las aristas, mantener los nodos
        setEdges([])
        return
      }

      // Crear aristas direccionales CON FLECHAS RESTAURADAS
      const nuevasAristas: Edge[] = conexiones.map((c, index) => ({
        id: `e-${c.id_especifica}-${c.id_especifica_siguiente}-${index}`,
        source: String(c.id_especifica), // Asegurar que sea string
        target: String(c.id_especifica_siguiente), // Asegurar que sea string
        style: {
          stroke: c.color === "manual" ? "#10b981" : "#6366f1", // Verde para manuales, azul para automáticas
          strokeWidth: 3,
        },
        animated: true,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: c.color === "manual" ? "#10b981" : "#6366f1",
          width: 20,
          height: 20,
        },
      }))

      // Solo aplicar layout automático en la primera carga
      if (esPrimeraCarga) {
        // Crear nodos iniciales con descripciones
        const nuevosNodos: Node[] = Array.from(especificasIds).map((id) => {
          // Verificar si es un ID numérico (especifica) o texto (adicional)

          if (id.length < 10) {
            // Es una especifica normal
            const especifica = especificas[id]
            const descripcion = especifica?.descripcion || "Sin descripción"

            return {
              id: String(id),
              type: "especifica",
              data: {
                label: String(id),
                descripcion: descripcion,
                modoConexion: false,
                esOrigen: false,
                puedeConectar: false,
              },
              position: { x: 0, y: 0 },
              draggable: true,
            }
          } else {
            // Es un nodo adicional (texto/motivo)
            return {
              id: String(id),
              type: "adicional",
              data: {
                label: "ADICIONAL",
                descripcion: String(especificas[id].descripcion), // El ID es el motivo/descripción
                modoConexion: false,
                esOrigen: false,
                puedeConectar: false,
              },
              position: { x: 0, y: 0 },
              draggable: true,
            }
          }
        })

        const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(
          nuevosNodos,
          nuevasAristas,
          "LR", // Left to Right layout
        )
        setNodes(layoutedNodes)
        setEdges(layoutedEdges)
        setEsPrimeraCarga(false)
      } else {
        // En cargas posteriores, mantener las posiciones existentes y preservar todos los nodos
        // Pero también necesitamos agregar nodos nuevos que no existan
        const nodosExistentesIds = new Set(nodes.map((n) => n.id))
        const nodosNuevos: Node[] = []

        // Verificar si hay IDs en las conexiones que no tienen nodos correspondientes
        Array.from(especificasIds).forEach((id) => {
          if (!nodosExistentesIds.has(id)) {
            const esNumerico = /^\d+$/.test(id)

            if (esNumerico) {
              // Es una especifica normal
              const especifica = especificas[id]
              const descripcion = especifica?.descripcion || "Sin descripción"

              nodosNuevos.push({
                id: String(id),
                type: "especifica",
                data: {
                  label: String(id),
                  descripcion: descripcion,
                  modoConexion: false,
                  esOrigen: false,
                  puedeConectar: false,
                },
                position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
                draggable: true,
              })
            } else {
              // Es un nodo adicional (texto/motivo)
              nodosNuevos.push({
                id: String(id),
                type: "adicional",
                data: {
                  label: "ADICIONAL",
                  descripcion: String(especificas[id].descripcion), // El ID es el motivo/descripción
                  modoConexion: false,
                  esOrigen: false,
                  puedeConectar: false,
                },
                position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
                draggable: true,
              })
            }
          }
        })

        // Agregar los nodos nuevos si los hay
        if (nodosNuevos.length > 0) {
          setNodes((prevNodes) => [...prevNodes, ...nodosNuevos])
        }

        setEdges(nuevasAristas)
      }
    }, [conexiones, especificas, setNodes, setEdges, esPrimeraCarga, nodes])

    // Función onConnect para manejar nuevas conexiones CON FLECHAS RESTAURADAS
    const onConnect = useCallback(
      (params: Connection) => {
        if (params.source && params.target && onNuevaConexion) {
          // Verificar si alguno de los nodos es adicional
          const sourceNode = nodes.find((n) => n.id === params.source)
          const targetNode = nodes.find((n) => n.id === params.target)

          if (!sourceNode || !targetNode) return

          const sourceEsAdicional = sourceNode.type === "adicional"
          const targetEsAdicional = targetNode.type === "adicional"

          // Usar siempre los IDs de los nodos
          const sourceId = params.source
          const targetId = params.target

          // Crear conexión
          const nuevaConexion: Conexion = {
            activo: true,
            id_especifica: sourceId,
            id_especifica_siguiente: targetId,
            id_tarifado: tarifado,
            color: "manual", // Marcar como conexión creada manualmente
          }

          // Guardar conexión a través del callback
          onNuevaConexion(nuevaConexion)

          // Registrar en el historial - RESTAURADO
          if (onRegistrarAgregarArista) {
            onRegistrarAgregarArista(sourceId, targetId)
          }

          // Crear edge visual sin reorganizar CON FLECHAS RESTAURADAS
          const newEdge: Edge = {
            ...params,
            id: `e-${params.source}-${params.target}-${Date.now()}`,
            style: {
              stroke: sourceEsAdicional || targetEsAdicional ? "#3b82f6" : "#10b981", // Azul para adicionales, verde para normales
              strokeWidth: 3,
            },
            animated: true,
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: sourceEsAdicional || targetEsAdicional ? "#3b82f6" : "#10b981",
              width: 20,
              height: 20,
            },
          }

          setEdges((eds) => addEdge(newEdge, eds))

          // Notificar cambio en el grafo
          if (onGrafoChange) {
            onGrafoChange()
          }
        }
      },
      [onGrafoChange, onNuevaConexion, nodes, tarifado, setEdges, onRegistrarAgregarArista],
    )

    // Función para eliminar conexiones al hacer clic en ellas
    const handleEdgeClick: EdgeMouseHandler = useCallback(
      (event, edge) => {
        event.stopPropagation()
        if (window.confirm(`¿Desea eliminar esta conexión?`)) {
          // Encontrar la conexión correspondiente y eliminarla
          const conexionAEliminar = encontrarConexionPorEdge(edge)
          if (conexionAEliminar && onEliminarConexion) {
            onEliminarConexion(conexionAEliminar)
          }

          // Registrar en el historial - RESTAURADO
          if (onRegistrarEliminarArista) {
            onRegistrarEliminarArista(edge.source, edge.target)
          }

          // Eliminar el edge visual sin reorganizar
          setEdges((eds) => eds.filter((e) => e.id !== edge.id))

          // Notificar cambio en el grafo
          if (onGrafoChange) {
            onGrafoChange()
          }
        }
      },
      [onGrafoChange, setEdges, encontrarConexionPorEdge, onEliminarConexion, onRegistrarEliminarArista],
    )

    // Función para manejar cambios en los nodos (movimiento, etc.)
    const handleNodesChange = useCallback(
      (changes: any) => {
        onNodesChange(changes)

        // Notificar cambio en el grafo si hay movimientos
        const hasMovement = changes.some((change: any) => change.type === "position" && change.dragging === false)
        if (hasMovement && onGrafoChange) {
          onGrafoChange()
        }
      },
      [onNodesChange, onGrafoChange],
    )

    // Función para manejar cambios en las aristas
    const handleEdgesChange = useCallback(
      (changes: any) => {
        onEdgesChange(changes)

        // Notificar cambio en el grafo
        if (onGrafoChange) {
          onGrafoChange()
        }
      },
      [onEdgesChange, onGrafoChange],
    )

    // Función para cerrar popup al hacer clic en el fondo
    const handlePaneClick = useCallback(() => {
      if (modoConexion) {
        // Si estamos en modo conexión, cancelarlo
        desactivarModoConexion()
      } else {
        // Si no, cerrar popup normal
        setNodoSeleccionado(null)
        setMostrandoPopupOperadores(false)
      }
    }, [modoConexion, desactivarModoConexion])

    return (
      <div className="relative w-full h-full">
        {/* Indicador de modo conexión */}
        {modoConexion && nodoOrigen && (
          <div className="absolute top-4 left-4 z-10 bg-green-100 border border-green-400 rounded-lg p-3 shadow-lg">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <div className="text-green-800 font-medium">Modo Conexión Activo</div>
            </div>
            <div className="text-sm text-green-600 mt-1">Origen: {nodoOrigen.data.label} → Seleccione destino</div>
            <Button
              onClick={desactivarModoConexion}
              variant="outline"
              size="sm"
              className="mt-2 text-xs h-8 border-green-300 hover:bg-green-50"
            >
              Cancelar
            </Button>
          </div>
        )}

        {/* Grafo principal - altura que se ajusta a la pantalla */}
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} className="touch-none">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onEdgeClick={handleEdgeClick}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={4}
            connectionLineStyle={{ stroke: "#6366f1", strokeWidth: 3 }}
            defaultEdgeOptions={{
              style: { stroke: "#6366f1", strokeWidth: 3 },
              markerEnd: { type: MarkerType.ArrowClosed, color: "#6366f1" },
            }}
            // Mejorar soporte táctil para tablets
            panOnDrag={!modoConexion} // Deshabilitar pan cuando estamos en modo conexión
            panOnScroll={true}
            panOnScrollMode="free"
            zoomOnScroll={true}
            zoomOnPinch={true}
            zoomOnDoubleClick={false}
            selectNodesOnDrag={false}
            nodesDraggable={!modoConexion} // Deshabilitar drag cuando estamos en modo conexión
            nodesConnectable={true}
            elementsSelectable={true}
          >
            <Background />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        {/* Popup de opciones del nodo */}
        {nodoSeleccionado && !modoConexion && (
          <NodoPopup
            nodo={nodoSeleccionado}
            onClose={cerrarPopup}
            onEliminar={eliminarNodo}
            onAgregarOperador={agregarOperador}
            onCambiarEspecifica={cambiarEspecifica}
            onAgregarConexion={agregarConexion}
          />
        )}

        {/* Popup de asignar operadores */}
        {mostrandoPopupOperadores && nodoParaOperadores && (
          <OperadorPopup
            nodo={nodoParaOperadores}
            operadores={operadores}
            onClose={() => {
              setMostrandoPopupOperadores(false)
              setNodoParaOperadores(null)
            }}
            onAsignar={async (operadoresData) => {
              if (!nodoParaOperadores || !onAsignarOperadores) return
              const especificaId = nodoParaOperadores.id
              await onAsignarOperadores(especificaId, operadoresData)
            }}
          />
        )}

        {/* Popup de solicitar adicional / cambiar especifica */}
        {mostrandoPopupAdicional && (
          <AdicionalPopup
            onClose={cerrarPopupAdicional}
            onConfirmar={handleConfirmarAdicional}
            modo={modoPopupAdicional}
            nodoACambiar={nodoACambiar}
          />
        )}
      </div>
    )
  },
)

GrafoVisualizadorInterno.displayName = "GrafoVisualizadorInterno"
