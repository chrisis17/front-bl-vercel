"use client"

import * as React from "react"
import { Check, ChevronDown } from "lucide-react"
import * as SelectPrimitive from "@radix-ui/react-select"

import { cn } from "@/lib/utils"

interface FilterableSelectProps {
  options: { id: string; descripcion: string }[]
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function FilterableSelect({
  options,
  value,
  onValueChange,
  placeholder = "Seleccionar...",
  disabled = false,
  className,
}: FilterableSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [filter, setFilter] = React.useState("")
  const [filteredOptions, setFilteredOptions] = React.useState(options)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // Filtrar opciones cuando cambia el filtro o las opciones
  React.useEffect(() => {
    if (filter === "") {
      setFilteredOptions(options)
    } else {
      const lowercaseFilter = filter.toLowerCase()
      setFilteredOptions(
        options.filter(
          (option) =>
            option.id.toLowerCase().includes(lowercaseFilter) ||
            option.descripcion.toLowerCase().includes(lowercaseFilter),
        ),
      )
    }
  }, [filter, options])

  // Limpiar el filtro cuando se cierra el dropdown
  React.useEffect(() => {
    if (!open) {
      setFilter("")
    } else {
      // Enfocar el input cuando se abre
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus()
        }
      }, 0)
    }
  }, [open])

  return (
    <div className={cn("relative", className)}>
      <SelectPrimitive.Root
        open={open}
        onOpenChange={setOpen}
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          className={cn(
            "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="h-4 w-4 opacity-50" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            className="relative z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md animate-in fade-in-80"
            position="popper"
            align="start"
            sideOffset={5}
          >
            {open && (
              <div className="flex items-center border-b px-3 py-2">
                <input
                  ref={inputRef}
                  className="flex h-8 w-full rounded-md bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Buscar..."
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}
            <SelectPrimitive.Viewport className="p-1 max-h-60 overflow-y-auto">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option) => (
                  <SelectPrimitive.Item
                    key={option.id}
                    value={option.id}
                    className="relative flex cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                  >
                    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                      <SelectPrimitive.ItemIndicator>
                        <Check className="h-4 w-4" />
                      </SelectPrimitive.ItemIndicator>
                    </span>
                    <SelectPrimitive.ItemText>
                      {option.id} - {option.descripcion}
                    </SelectPrimitive.ItemText>
                  </SelectPrimitive.Item>
                ))
              ) : (
                <div className="text-center py-2 text-sm text-muted-foreground">No se encontraron resultados</div>
              )}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  )
}
