"use client"

import type React from "react"
import { useState, useEffect, useRef, type KeyboardEvent } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/use-toast"
import { getJson } from "@/components/getJson"
import { getFastJson } from "@/components/getFastJson"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { UserMenu } from "@/components/user-menu"
import { ExecutionHistoryView } from "@/components/execution-history-view"
import { SolicitudesView } from "@/components/solicitudes-view"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ArrowRight, History, FileCheck, Database, ChevronDown, FileBarChart, Cog } from "lucide-react"
import { PreliminaresView } from "@/components/preliminares-view"
import { AutomatizarView } from "@/components/automatizar-view"

export default function HomePage() {
  const [lineNumber, setLineNumber] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [lineError, setLineError] = useState("")
  const [activeTab, setActiveTab] = useState("execution-history")
  const router = useRouter()
  const { toast } = useToast()

  // Referencias para el scroll automático
  const executionHistoryRef = useRef<HTMLDivElement>(null)
  const solicitudesRef = useRef<HTMLDivElement>(null)
  const preliminaresRef = useRef<HTMLDivElement>(null)
  const automatizarRef = useRef<HTMLDivElement>(null)

  // Función para manejar el cambio de tab y scroll automático
  const handleTabChange = (value: string) => {
    setActiveTab(value)

    // Pequeño delay para asegurar que el contenido se renderice antes del scroll
    setTimeout(() => {
      let targetRef: React.RefObject<HTMLDivElement> | null = null

      switch (value) {
        case "execution-history":
          targetRef = executionHistoryRef
          break
        case "solicitudes":
          targetRef = solicitudesRef
          break
        case "preliminares":
          targetRef = preliminaresRef
          break
        case "automatizar":
          targetRef = automatizarRef
          break
      }

      if (targetRef?.current) {
        targetRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
          inline: "nearest",
        })
      }
    }, 100)
  }

  // Verificar autenticación
  useEffect(() => {
    const userData = localStorage.getItem("userData")
    if (!userData) {
      router.push("/")
    }
  }, [router])

  const handleChargeLine = async () => {
    setIsLoading(true)
    setLineError("")

    // Validar número de línea
    if (!lineNumber.trim() || !/^\d+$/.test(lineNumber.trim())) {
      setLineError("Ingrese un número de línea válido")
      setIsLoading(false)
      return
    }

    try {
      // Obtener los datos JSON para la línea
      let myJson = null
      const fastJson = null
      try {
        myJson = await getFastJson(lineNumber.trim())

        //myJson = await getJson(lineNumber.trim())

        console.log("Datos obtenidos en fastJson: ", fastJson)

        if (!myJson) {
          throw new Error("No se pudo obtener datos JSON")
        }
      } catch (jsonError) {
        toast({
          title: "Error",
          description: "Error al obtener datos de la línea. Intente nuevamente.",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      localStorage.removeItem("dashboard_history")

      // Mostrar mensaje de éxito
      toast({
        title: "Línea Procesada",
        description: `Línea ${lineNumber} seleccionada correctamente.`,
      })

      // Redirigir al dashboard
      setTimeout(() => {
        router.push("/dashboard?lineId=" + myJson.id)
      }, 500)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al procesar la línea",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handlePreprocessLine = async () => {
    setIsLoading(true)
    setLineError("")

    // Validar número de línea
    if (!lineNumber.trim() || !/^\d+$/.test(lineNumber.trim())) {
      setLineError("Ingrese un número de línea válido")
      setIsLoading(false)
      return
    }

    try {
      // Obtener los datos JSON para la línea
      let myJson = null
      const fastJson = null
      try {
        myJson = await getJson(lineNumber.trim())

        console.log("Datos obtenidos en fastJson: ", fastJson)

        if (!myJson) {
          throw new Error("No se pudo obtener datos JSON")
        }
      } catch (jsonError) {
        toast({
          title: "Error",
          description: "Error al obtener datos de la línea. Intente nuevamente.",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      localStorage.removeItem("dashboard_history")

      // Mostrar mensaje de éxito
      toast({
        title: "Línea Procesada",
        description: `Línea ${lineNumber} seleccionada correctamente.`,
      })

      // Redirigir al dashboard
      setTimeout(() => {
        router.push("/dashboard?lineId=" + myJson.id)
      }, 500)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Error al procesar la línea",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Manejador para la tecla Enter
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      handleChargeLine()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Balance de Línea</h1>
          </div>
          <div className="flex items-center gap-4">
            <UserMenu />
            <ThemeSwitcher />
          </div>
        </div>

        {/* Selección de Línea - Sección Principal */}
        <Card className="mb-8">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl flex items-center justify-center">
              <Database className="mr-2 h-6 w-6" />
              Selección de Línea
            </CardTitle>
            <CardDescription className="text-base">Ingrese el número de línea que desea procesar</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 max-w-2xl mx-auto">
              <div className="flex-1">
                <Input
                  id="line"
                  placeholder="Ingrese el número de línea"
                  value={lineNumber}
                  onChange={(e) => setLineNumber(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className={`text-base ${lineError ? "border-red-500" : ""}`}
                />
                {lineError && <p className="text-sm text-red-500 mt-1">{lineError}</p>}
              </div>
              <div className="flex items-stretch">
                {" "}
                {/* Cambiado a items-stretch para igualar altura */}
                <Button
                  onClick={handleChargeLine}
                  disabled={isLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-base rounded-r-none h-full" /* Añadido h-full */
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin mr-2 h-4 w-4 border-t-2 border-b-2 border-white rounded-full"></div>
                      Procesando...
                    </>
                  ) : (
                    <>
                      Cargar <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      className="bg-blue-600 hover:bg-blue-700 text-base px-2 rounded-l-none border-l border-blue-400 h-full" /* Añadido h-full y border-l */
                      disabled={isLoading}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg">
                    <DropdownMenuItem
                      onClick={handlePreprocessLine} // o handlePreload cuando la crees
                      className="flex items-center gap-2 text-sm cursor-pointer hover:bg-blue-50 dark:hover:bg-gray-700 px-4 py-2 text-gray-800 dark:text-gray-200"
                    >
                      <ArrowRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <span>Preprocesar</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs para las dos vistas */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8 text-base">
            <TabsTrigger value="execution-history" className="text-base">
              <History className="mr-2 h-5 w-5" />
              Historial de Ejecuciones
            </TabsTrigger>
            <TabsTrigger value="solicitudes" className="text-base">
              <FileCheck className="mr-2 h-5 w-5" />
              Solicitudes
            </TabsTrigger>
            <TabsTrigger value="preliminares" className="text-base">
              <FileBarChart className="mr-2 h-5 w-5" />
              Preliminares
            </TabsTrigger>
            <TabsTrigger value="automatizar" className="text-base">
              <Cog className="mr-2 h-5 w-5" />
              Automatizar
            </TabsTrigger>
          </TabsList>

          {/* Execution History Tab */}
          <TabsContent value="execution-history">
            <Card ref={executionHistoryRef}>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <History className="mr-2 h-6 w-6" />
                  Historial de Ejecuciones
                </CardTitle>
                <CardDescription className="text-base">
                  Registro de ejecuciones previas del algoritmo genético
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ExecutionHistoryView />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Solicitudes Tab */}
          <TabsContent value="solicitudes">
            <Card ref={solicitudesRef}>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <FileCheck className="mr-2 h-6 w-6" />
                  Solicitudes
                </CardTitle>
                <CardDescription className="text-base">
                  Gestiona y revisa todas las solicitudes del sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SolicitudesView />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Preliminares Tab */}
          <TabsContent value="preliminares">
            <Card ref={preliminaresRef}>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <FileBarChart className="mr-2 h-6 w-6" />
                  Datos Preliminares
                </CardTitle>
                <CardDescription className="text-base">
                  Visualiza y gestiona los datos preliminares de mañana y tarde
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PreliminaresView />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Automatizar Tab */}
          <TabsContent value="automatizar">
            <Card ref={automatizarRef}>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center">
                  <Cog className="mr-2 h-6 w-6" />
                  Automatización de Líneas
                </CardTitle>
                <CardDescription className="text-base">
                  Configure múltiples líneas para ejecución automática con parámetros personalizados
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AutomatizarView />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
