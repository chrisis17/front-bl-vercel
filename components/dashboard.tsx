"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataTable } from "@/components/data-table"
import { ErrorsView } from "@/components/errors-view"
import { HistoryView } from "@/components/history-view"
import { DataStats } from "@/components/data-stats"
import { ExecuteButton } from "@/components/execute-button"
import { TableSelector } from "@/components/table-selector"
import { UserInfo } from "@/components/user-info"
import { getTableNames } from "@/lib/data"
import { ErrorsProvider } from "@/components/errors-context"
import { DataProvider } from "@/lib/data-context"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { useRouter } from "next/navigation"
import { Home, GitBranch } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/data-context"

export default function Dashboard() {
  const [tableNames, setTableNames] = useState(getTableNames())
  const [isLoading, setIsLoading] = useState(true)
  const [lineId, setLineId] = useState<string>("")
  const router = useRouter()

  // Verificar si hay datos disponibles
  useEffect(() => {
    const checkData = () => {
      const userData = localStorage.getItem("userData")

      const params = new URLSearchParams(window.location.search)
      const paramLineId = params.get("lineId")
      setLineId(paramLineId || "")

      if (!userData) {
        // No hay datos, redirigir al login
        router.push("/")
        return false
      }

      setIsLoading(false)
      return true
    }

    checkData()
  }, [router])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg">Cargando datos...</p>
        </div>
      </div>
    )
  }

  return (
    <DataProvider>
      <ErrorsProvider>
        <DashboardContent lineId={lineId} />
      </ErrorsProvider>
    </DataProvider>
  )


  function DashboardContent({ lineId }: { lineId: string }) {
    const { lineNumber } = useData()
    const router = useRouter()
  
    // Función para abrir el grafo en una nueva pestaña
    const handleOpenGrafo = () => {
      window.open(`/grafo?lineId=${lineId}&line=${lineNumber}`, "_blank")
    }
  
    return (
      <div className="space-y-6 relative">
          
          {/* User info and Execute Button - Always visible in top right */}
          <div className="absolute right-0 z-10 flex items-center gap-4" style={{ top: "-60px" }}>
            <Button
              variant="outline"
              size="icon"
              onClick={() => router.push("/")}
              className="flex items-center justify-center"
              title="Ir a inicio"
            >
              <Home className="h-4 w-4" />
            </Button>
            <Button
                variant="outline"
                onClick={handleOpenGrafo}
                className="flex items-center gap-2"
                title="Abrir Grafo en nueva pestaña"
              >
                <GitBranch className="h-4 w-4" />
                <span>Grafo</span>
              </Button>
            <ThemeSwitcher />
            <UserInfo />
            <ExecuteButton />
          </div>

          <DataStats />

          <Tabs defaultValue="table" className="w-full">
            <TabsList className="grid w-full grid-cols-3 md:w-auto">
              <TabsTrigger value="table">Vista de Tablas</TabsTrigger>
              <TabsTrigger value="errors">Vista de Errores</TabsTrigger>
              <TabsTrigger value="history">Historial</TabsTrigger>
            </TabsList>

            <TabsContent value="table" className="mt-6">
              <Card>
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle>Tablas de Información</CardTitle>
                    <CardDescription>Revisa y adapta la información segun sea necesario.</CardDescription>
                  </div>
                  <TableSelector tableNames={tableNames} />
                </CardHeader>
                <CardContent>
                  <DataTable />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="errors" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Errores Encontrados</CardTitle>
                  <CardDescription>Corrije los errores para poder generar el Gantt.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ErrorsView />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Historial de cambios</CardTitle>
                  <CardDescription>
                    Aqui puedes visualizar las eliminaciones, agregaciones y cambios que realizaste.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <HistoryView />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
    )
  }
}
