"use client"

import type React from "react"

import { Search, Bell, Home, TrendingUp } from "lucide-react"
import Image from "next/image"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useEffect } from "react"
import { useRouter } from "next/navigation"

interface HeaderProps {
  onBuscarPaquete: (idPaquete: string) => void
  onMostrarErrores: () => void
  cantidadErrores: number
}

function useLocalStorage(key: string): string | null {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    setValue(localStorage.getItem(key));
  }, [key]);

  return value;
}

const useLinea = () => {
  const [linea, setLinea] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const lineParam = params.get("line")
      if (lineParam) {
        setLinea(lineParam)
      }
    }
  }, [])

  return linea
}

export function Header({ onBuscarPaquete, onMostrarErrores, cantidadErrores = 0 }: HeaderProps) {
  const [busqueda, setBusqueda] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (busqueda.trim()) {
      onBuscarPaquete(busqueda.trim())
      setBusqueda("")
    }
  }

  const handleGoToDashboard = () => {
    const params = new URLSearchParams(window.location.search);
    const lineId = params.get("lineId");

    router.push(`/dashboard?lineId=${lineId}`)
    
  }


  // const username = localStorage.getItem("username")
  const username = useLocalStorage("username");
  const router = useRouter();

  return (
    <header className="bg-gray-200 p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="relative h-10 w-10 rounded-full overflow-hidden bg-blue-900">
          <Image src="/placeholder.svg?height=40&width=40" alt="Logo" width={40} height={40} className="object-cover" />
        </div>
        <div className="text-sm">
          <p>Línea: {useLinea()}</p>
          <p>Usuario: {username}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* Botón de Dashboard */}
        <div className="relative group">
          <Button
            variant="outline"
            size="sm"
            onClick={handleGoToDashboard}
            className="h-12 w-16 p-0 flex items-center justify-center hidden sm:flex"
            title="Ir al Dashboard"
          >
            <TrendingUp className="h-5 w-5" />
          </Button>
          <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 rounded bg-gray-800 text-white text-xs opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Dashboard
          </span>
        </div>
        {/* Botón de Home */}
        <div className="relative group">
          <Button
            onClick={() => router.push("/")}
            variant="outline"
            className="h-12 w-16 p-0 flex items-center justify-center"
            title="Volver al inicio"
          >
            <Home className="h-5 w-5" />
          </Button>
          <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 rounded bg-gray-800 text-white text-xs opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Home
          </span>
        </div>
        <form onSubmit={handleSubmit} className="relative flex">
          <input
            type="text"
            placeholder="ID de Paquete"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-l shadow w-44"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <Button
            type="submit"
            className="rounded-l-none border-l-0 bg-blue-600 hover:bg-blue-700 text-white px-4"
            disabled={!busqueda.trim()}
          >
            <Search size={16} />
          </Button>
        </form>
        <Button
          onClick={onMostrarErrores}
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 relative"
          variant="outline"
        >
          <Bell size={18} />
          {cantidadErrores > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
              {cantidadErrores}
            </span>
          )}
        </Button>
      </div>
    </header>
  )
}
