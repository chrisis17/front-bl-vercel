"use client"

import { createContext, useContext, useState, useEffect } from "react"
import { getTableNames } from "@/lib/data"

const TableContext = createContext({
  selectedTable: "",
  setSelectedTable: (table: string) => {},
})

export function TableProvider({ children }) {
  const [selectedTable, setSelectedTable] = useState("")
  const [isInitialized, setIsInitialized] = useState(false)

  // Set default table when component mounts
  useEffect(() => {
    const initializeTable = async () => {
      if (!isInitialized) {
        const tableNames =await getTableNames()

        // Establecer "tickets" como la tabla predeterminada si está disponible
        if (tableNames.includes("tickets")) {
          setSelectedTable("tickets")
        } else if (tableNames.length > 0) {
          setSelectedTable(tableNames[0])
        }

        setIsInitialized(true)
      }
    }

    initializeTable()
  }, [isInitialized])

  return <TableContext.Provider value={{ selectedTable, setSelectedTable }}>{children}</TableContext.Provider>
}

export function useTableContext() {
  return useContext(TableContext)
}
