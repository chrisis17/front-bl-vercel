"use client"

import { useState } from "react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, Eye, Edit, Trash2 } from "lucide-react"

export function DataCards({ data }) {
  const [searchTerm, setSearchTerm] = useState("")

  // Filter data based on search term
  const filteredData = data.filter((item) => {
    return Object.values(item).some(
      (value) => value && value.toString().toLowerCase().includes(searchTerm.toLowerCase()),
    )
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-gray-500" />
        <Input
          placeholder="Buscar..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredData.length > 0 ? (
          filteredData.map((item, index) => {
            // Get all keys from the item
            const keys = Object.keys(item)

            // Use the first key as the title if it exists
            const titleKey = keys[0] || "Item"

            // Use the second key as the subtitle if it exists
            const subtitleKey = keys[1]

            return (
              <Card key={index} className="overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{item[titleKey]?.toString() || `Item ${index + 1}`}</CardTitle>
                  {subtitleKey && (
                    <p className="text-sm text-gray-500 dark:text-gray-400">{item[subtitleKey]?.toString()}</p>
                  )}
                </CardHeader>
                <CardContent className="pb-2">
                  <div className="space-y-1">
                    {keys.slice(2, 5).map((key) => (
                      <div key={key} className="grid grid-cols-2 gap-1">
                        <span className="text-sm font-medium">{key}:</span>
                        <span className="text-sm truncate">{item[key]?.toString() || "—"}</span>
                      </div>
                    ))}
                    {keys.length > 5 && <p className="text-xs text-gray-500 pt-1">+{keys.length - 5} mas campos</p>}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between pt-2">
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0">
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" className="h-8 w-8 p-0 text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            )
          })
        ) : (
          <div className="col-span-full text-center py-8">No se encontraron resultados.</div>
        )}
      </div>
    </div>
  )
}
