"use client"

import { useState, useCallback, useRef } from "react"
import { GrafoContainer } from "@/components/grafo-container"
import { Header } from "@/components/header"

export default function Home() {
  const [cantidadErrores, setCantidadErrores] = useState(0)
  const [mostrarErroresFunction, setMostrarErroresFunction] = useState<(() => void) | null>(null)

  // Usar useRef para mantener la referencia a la función de búsqueda
  const grafoContainerRef = useRef<{ buscarPaquete: (idPaquete: string) => void } | null>(null)

  // Función que se llama desde el Header cuando se busca un paquete
  const handleBuscarPaquete = useCallback((idPaquete: string) => {
    if (grafoContainerRef.current?.buscarPaquete) {
      grafoContainerRef.current.buscarPaquete(idPaquete)
    }
  }, [])

  const handleMostrarErrores = useCallback(() => {
    if (mostrarErroresFunction) {
      mostrarErroresFunction()
    }
  }, [mostrarErroresFunction])

  // Función para recibir errores del GrafoContainer
  const handleErroresLoaded = useCallback((cantidad: number, mostrarFunc: () => void) => {
    setCantidadErrores(cantidad)
    setMostrarErroresFunction(() => mostrarFunc)
  }, [])

  return (
    <main className="min-h-screen bg-gray-50">
      <Header
        onBuscarPaquete={handleBuscarPaquete}
        onMostrarErrores={handleMostrarErrores}
        cantidadErrores={cantidadErrores}
      />
      <GrafoContainer ref={grafoContainerRef} onErroresLoaded={handleErroresLoaded} />
    </main>
  )
}
