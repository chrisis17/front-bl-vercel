"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTableContext } from "@/components/table-context"

export function TableSelector({ tableNames }) {
  const { selectedTable, setSelectedTable } = useTableContext()

  return (
    <Select value={selectedTable} onValueChange={setSelectedTable}>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select a table" />
      </SelectTrigger>
      <SelectContent>
        {tableNames.map((tableName) => (
          <SelectItem key={tableName} value={tableName}>
            {formatTableName(tableName)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

// Helper function to format table names for display
function formatTableName(tableName) {
  // Replace underscores with spaces and capitalize each word
  return tableName
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}
