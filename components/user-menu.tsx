"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, User, ChevronDown } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

export function UserMenu() {
  const router = useRouter()
  const { toast } = useToast()
  const [username, setUsername] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("username") || "Usuario"
    }
    return "Usuario"
  })

  const handleLogout = () => {
    // Eliminar datos de usuario del localStorage
    localStorage.removeItem("userData")
    localStorage.removeItem("user_id")
    localStorage.removeItem("username")
    localStorage.removeItem("jsonData")
    localStorage.removeItem("lineNumber")

    // Mostrar mensaje de éxito
    toast({
      title: "Sesión cerrada",
      description: "Has cerrado sesión correctamente.",
    })

    // Redirigir al login
    setTimeout(() => {
      router.push("/")
    }, 500)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-2 px-2 py-1">
          <User className="h-4 w-4" />
          <span className="text-sm">{username}</span>
          <ChevronDown className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="text-red-600 cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Cerrar sesión</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
