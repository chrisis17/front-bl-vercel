"use client"

import { useUserContext } from "@/components/user-context"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { UserRound, LogOut } from "lucide-react"

export function UserInfo() {
  const { userData, logout } = useUserContext()

  if (!userData) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <UserRound />
          <span>{userData.username}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Mi Info</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="flex flex-col items-start">
          <span className="font-medium">Usuario</span>
          <span className="text-sm text-gray-500">{userData.username}</span>
        </DropdownMenuItem>
        {/* <DropdownMenuItem className="flex flex-col items-start">
          <span className="font-medium">Line Number</span>
          <span className="text-sm text-gray-500">{userData.lineNumber}</span>
        </DropdownMenuItem> */}
        <DropdownMenuItem className="flex flex-col items-start">
          <span className="font-medium">Hora de Ingreso</span>
          <span className="text-sm text-gray-500">{new Date(userData.loginTime).toLocaleString()}</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* <DropdownMenuItem className="flex items-center gap-2">
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem> */}
        <DropdownMenuItem className="flex items-center gap-2 text-red-600" onClick={logout}>
          <LogOut className="h-4 w-4" />
          <span>Salir</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
