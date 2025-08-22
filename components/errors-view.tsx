"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, AlertTriangle, CheckCircle, Trash2, UserPlus, ChevronDown, ChevronUp, RefreshCw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { useData } from "@/lib/data-context"
import { ChangeSpecificDialog } from "@/components/dialogs/change-specific-dialog"
import { AddOperatorSpecificDialog } from "@/components/dialogs/add-operator-specific-dialog"
import { addHistoryRecord } from "@/lib/history-service"

// Interfaz para errores agrupados
interface ErrorAgrupado {
  id_especifica: string
  descripcion: string
  tipo_error: "especificas_sin_operario" | "especificas_fuera_tarifado"
  instancias: Array<{
    id: string
    recordId: string
    id_tarifado: string
    estilo_nettalco: string
    id_orden_costura: string
    rawData?: any
  }>
}

export function ErrorsView() {
  const [searchTerm, setSearchTerm] = useState("")
  const [localLoading, setLocalLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false);
  const [openIndexes, setOpenIndexes] = useState<number[]>([]);
  const { toast } = useToast()
  const { errors, lineNumber, reloadData } = useData()

  // Estado para el diálogo de cambiar específica
  const [changeSpecificDialogOpen, setChangeSpecificDialogOpen] = useState(false)
  const [selectedSpecificId, setSelectedSpecificId] = useState("")

  // Estado para el diálogo de agregar operario-específica
  const [addOperatorSpecificDialogOpen, setAddOperatorSpecificDialogOpen] = useState(false)

  // Estados para la paginación
  const [currentPage, setCurrentPage] = useState(1)
  const [rowsPerPage] = useState(10)

  // Estados para los diálogos
  const [selectedTarifadoId, setSelectedTarifadoId] = useState("")
  const [selectedErrorType, setSelectedErrorType] = useState("")

  const toggleOpen = (index: number) => {
    setOpenIndexes((prev) =>
      prev.includes(index)
        ? prev.filter((i) => i !== index) // Cierra si está abierto
        : [...prev, index] // Abre si está cerrado
    );
  };

  // Función para agrupar errores por específica
  const agruparErrores = (errors: any[]): ErrorAgrupado[] => {
    const grupos = new Map<string, ErrorAgrupado>()

    errors.forEach((error) => {
      // Extraer información del error
      const idEspecifica = error.recordId || error.ESPECIFICA || ""
      const descripcion = error.message || "Sin descripción"
      const idTarifado = error.id_tarifado || (error.rawData && error.rawData.id_tarifado) || ""
      const estiloNettalco = error.estilo_nettalco || (error.rawData && error.rawData.ESTILO_NETTALCO) || ""
      const idOrdenCostura = error.id_orden_costura || (error.rawData && error.rawData.id_orden_costura) || ""

      // Determinar tipo de error
      let tipoError: "especificas_sin_operario" | "especificas_fuera_tarifado"
      if (error.id && error.id.includes("especificas_sin_operario")) {
        tipoError = "especificas_sin_operario"
      } else if (error.id && error.id.includes("especificas_fuera_tarifado")) {
        tipoError = "especificas_fuera_tarifado"
      } else {
        return // Skip si no es uno de estos tipos
      }

      // Crear clave única para agrupar (específica + tipo de error)
      const claveGrupo = `${idEspecifica}_${tipoError}`

      if (!grupos.has(claveGrupo)) {
        grupos.set(claveGrupo, {
          id_especifica: idEspecifica,
          descripcion: descripcion,
          tipo_error: tipoError,
          instancias: [],
        })
      }

      // Agregar instancia al grupo
      grupos.get(claveGrupo)!.instancias.push({
        id: error.id,
        recordId: error.recordId,
        id_tarifado: idTarifado,
        estilo_nettalco: estiloNettalco,
        id_orden_costura: idOrdenCostura,
        rawData: error.rawData,
      })
    })

    return Array.from(grupos.values())
  }

  // Procesar y agrupar errores
  const erroresAgrupados = agruparErrores(errors)

  // Filtrar errores agrupados basado en el término de búsqueda
  const erroresFiltrados = erroresAgrupados.filter((errorGrupo) => {
    const searchLower = searchTerm.toLowerCase()
    return (
      errorGrupo.id_especifica.toString().includes(searchLower) ||
      errorGrupo.descripcion.toLowerCase().includes(searchLower) ||
      errorGrupo.instancias.some(
        (instancia) =>
          instancia.id_orden_costura.toLowerCase().includes(searchLower) ||
          instancia.estilo_nettalco.toLowerCase().includes(searchLower) ||
          instancia.id_tarifado.toLowerCase().includes(searchLower),
      )
    )
  })

  // Función para manejar eliminación de específica
  const handleDeleteError = async (errorGrupo: ErrorAgrupado) => {
    try {
      setLocalLoading(true)

      // Tomar la primera instancia para obtener los datos necesarios
      const primeraInstancia = errorGrupo.instancias[0]
      const specificIdToDelete = errorGrupo.id_especifica
      const specificActive =
        primeraInstancia.rawData?.activo === false || primeraInstancia.rawData?.activo === "false" ? true : false
      const specificIdTarifado = primeraInstancia.id_tarifado
      const specificDescription = errorGrupo.descripcion

      // recuperar id de linea desde query params
      const queryParams = new URLSearchParams(window.location.search)
      const lineId = queryParams.get("lineId") || ""

      if (!specificIdToDelete) {
        throw new Error("No se pudo determinar el ID de la específica a eliminar")
      }
      // http://128.0.17.6:4001/api/tickets/${lineId}/actualizar/${specificIdTarifado}/${specificIdToDelete}
      const response = await fetch(
        `http://128.0.17.6:4001/api/tickets/${lineId}/actualizar/${specificIdToDelete}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ activo: false }),
          //specificActive
        },
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Error desconocido" }))
        throw new Error(errorData.error || `Error ${response.status}: ${response.statusText}`)
      }

      await fetch(`http://128.0.17.6:4001/api/errores/${lineId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      // Registrar en el historial
      try {
        const historyDescription = `Se eliminó la específica ${specificIdToDelete} (${specificDescription}) afectando ${errorGrupo.instancias.length} OC(s)`
        addHistoryRecord("delete", "especificas", specificIdToDelete, "Específica eliminada", historyDescription)
      } catch (error) {
        console.error("Error al registrar en historial:", error)
      }

      toast({
        title: "Específica eliminada",
        description: `La específica ${specificIdToDelete} ha sido eliminada correctamente (${errorGrupo.instancias.length} OC(s) afectadas).`,
        variant: "destructive",
      })

      await reloadData()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al eliminar la específica",
        variant: "destructive",
      })
    } finally {
      setLocalLoading(false)
    }
  }

  // Función para manejar cambio de específica
  const handleChangeError = async (errorGrupo: ErrorAgrupado) => {
    const primeraInstancia = errorGrupo.instancias[0]
    const specificIdToChange = errorGrupo.id_especifica
    const tarifadoId = primeraInstancia.id_tarifado
    const errorType = errorGrupo.tipo_error
    

    if (!specificIdToChange) {
      toast({
        title: "Error",
        description: "No se pudo determinar el ID de la específica a cambiar",
        variant: "destructive",
      })
      return
    }

    setSelectedSpecificId(specificIdToChange)
    setSelectedTarifadoId(tarifadoId)
    setSelectedErrorType(errorType)
    setChangeSpecificDialogOpen(true)
  }

  // Función para agregar operario a específica
  const handleAddEspecificOperator = async (errorGrupo: ErrorAgrupado) => {
    const specificIdToAdd = errorGrupo.id_especifica

    if (!specificIdToAdd) {
      toast({
        title: "Error",
        description: "No se pudo determinar el ID de la específica",
        variant: "destructive",
      })
      return
    }

    setSelectedSpecificId(specificIdToAdd)
    setAddOperatorSpecificDialogOpen(true)
  }

  const handleChangeSuccess = async () => {
    await reloadData()
  }

  // Calcular paginación
  const totalPages = Math.ceil(erroresFiltrados.length / rowsPerPage)
  const indexOfLastError = currentPage * rowsPerPage
  const indexOfFirstError = indexOfLastError - rowsPerPage
  const currentErrors = erroresFiltrados.slice(indexOfFirstError, indexOfLastError)
  
  

  // Navegación de páginas
  const goToNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
  }

  const goToPrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1))
  }

  // Reset a primera página cuando cambia la búsqueda
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm])

  if (localLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-lg">Procesando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Search className="h-5 w-5 text-gray-500" />
        <Input
          placeholder="Buscar Errores..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm text-lg"
        />
      </div>

      <div className="text-2xl font-bold mb-6 text-center">Errores Encontrados</div>

      {erroresFiltrados.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          {erroresAgrupados.length === 0 ? (
            <div className="flex flex-col items-center gap-2">
              <CheckCircle className="h-16 w-16 text-green-500" />
              <p className="text-xl">¡Perfecto! No hay errores</p>
            </div>
          ) : (
            <p className="text-lg">No se encontraron los errores que buscabas.</p>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {currentErrors.map((errorGrupo, index) => {
              const isOperatorError = errorGrupo.tipo_error === "especificas_sin_operario"
              const isOpen = openIndexes.includes(index);

              return (
                <Card key={`${errorGrupo.id_especifica}_${errorGrupo.tipo_error}_${index}`} className="h-fit">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-base font-medium">especificas</span>
                        <span className="text-base text-gray-500">#{errorGrupo.id_especifica}</span>
                      </div>
                    </div>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                        <p className="text-base">
                          {isOperatorError
                            ? `Específica ${errorGrupo.id_especifica} (${errorGrupo.descripcion}) no tiene operario asignado`
                            : `Específica ${errorGrupo.id_especifica} (${errorGrupo.descripcion}) fuera de tarifado`}
                        </p>
                      </div>

                      <div
                        className="text-gray-600 cursor-pointer flex items-center gap-2"
                        onClick={() => toggleOpen(index)}
                      >
                        {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        <span className="text-sm">Ver detalles</span>
                      </div>

                      {/* <div className="text-base text-gray-500">
                        <span className="font-medium">Descripción:</span> {errorGrupo.descripcion}
                      </div> */}

                      {/* Lista de instancias afectadas */}
                      {isOpen && (
                        <div className="bg-gray-50 rounded-md p-3 mt-3 transition-all duration-300 ease-in-out">
                          <div className="text-sm font-medium text-gray-700 mb-2">
                            OCs Afectadas ({errorGrupo.instancias.length}):
                          </div>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {errorGrupo.instancias.map((instancia, idx) => (
                              <div key={idx} className="text-sm bg-white rounded p-2 border">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="font-medium">OC:</span> {instancia.id_orden_costura}
                                  </div>
                                  <div>
                                    <span className="font-medium">Tarifado:</span> {instancia.id_tarifado}
                                  </div>
                                  {instancia.estilo_nettalco && (
                                    <div className="col-span-2">
                                      <span className="font-medium">EN:</span> {instancia.estilo_nettalco}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* <div className="bg-gray-50 rounded-md p-3 mt-3">
                        <div className="text-sm font-medium text-gray-700 mb-2">
                          OCs Afectadas ({errorGrupo.instancias.length}):
                        </div>
                        <div className="space-y-2 max-h-32 overflow-y-auto">
                          {errorGrupo.instancias.map((instancia, idx) => (
                            <div key={idx} className="text-sm bg-white rounded p-2 border">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <span className="font-medium">OC:</span> {instancia.id_orden_costura}
                                </div>
                                <div>
                                  <span className="font-medium">Tarifado:</span> {instancia.id_tarifado}
                                </div>
                                {instancia.estilo_nettalco && (
                                  <div className="col-span-2">
                                    <span className="font-medium">EN:</span> {instancia.estilo_nettalco}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div> */}
                    </div>

                    <div className="flex flex-col gap-3 mt-6 w-full">
                      <div className="flex flex-wrap gap-2 w-full">
                        {isOperatorError && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 min-w-[110px] flex items-center gap-2 bg-green-50 text-green-600 border-green-200 hover:bg-green-100 hover:text-green-700 hover:border-green-300"
                            onClick={() => handleAddEspecificOperator(errorGrupo)}
                            disabled={localLoading}
                          >
                            <UserPlus className="h-5 w-5" />
                            <span>Agregar</span>
                          </Button>
                        )}
                        {isOperatorError && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 min-w-[110px] flex items-center gap-2 bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100 hover:text-amber-700 hover:border-amber-300"
                            onClick={() => handleChangeError(errorGrupo)}
                            disabled={localLoading}
                          >
                            <RefreshCw className="h-5 w-5" />
                            <span>Cambiar</span>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 min-w-[110px] flex items-center gap-2 bg-red-50 text-red-600 border-red-200 hover:bg-red-100 hover:text-red-700 hover:border-red-300"
                          onClick={() => handleDeleteError(errorGrupo)}
                          disabled={localLoading}
                        >
                          <Trash2 className="h-5 w-5" />
                          <span>Eliminar</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Paginación */}
          {erroresFiltrados.length > rowsPerPage && (
            <div className="flex items-center justify-between mt-8">
              <div className="text-base text-gray-500">
                Mostrando {indexOfFirstError + 1}-{Math.min(indexOfLastError, erroresFiltrados.length)} de{" "}
                {erroresFiltrados.length} específicas con errores
              </div>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="flex items-center gap-2"
                >
                  <ChevronDown className="h-5 w-5 rotate-90" />
                  <span>Anterior</span>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages}
                  className="flex items-center gap-2"
                >
                  <span>Siguiente</span>
                  <ChevronDown className="h-5 w-5 -rotate-90" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Diálogos */}
      <ChangeSpecificDialog
        open={changeSpecificDialogOpen}
        onOpenChange={setChangeSpecificDialogOpen}
        onSuccess={handleChangeSuccess}
        initialSpecificId={selectedSpecificId}
        initialTarifadoId={selectedTarifadoId}
        errorType={selectedErrorType}
        fromErrorView={true}
        errorTarifados={
          (() => {
            const grupo = erroresAgrupados.find(
              g => g.id_especifica === selectedSpecificId && g.tipo_error === selectedErrorType
            );
            return grupo
              ? Array.from(new Set(grupo.instancias.map((i: typeof grupo.instancias[0]) => String(i.id_tarifado))))
              : [];
          })()
        }
      />

      <AddOperatorSpecificDialog
        open={addOperatorSpecificDialogOpen}
        onOpenChange={setAddOperatorSpecificDialogOpen}
        onSuccess={handleChangeSuccess}
        initialSpecificId={selectedSpecificId}
      />
    </div>
  )
}
