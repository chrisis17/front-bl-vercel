"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  AlertTriangle,
  ChevronsLeftRightIcon as ChevronsLeftRightEllipsis,
  Dna,
  Edit,
  Check,
  Weight,
} from "lucide-react"
import { useState, useEffect } from "react"
import { useData } from "@/lib/data-context"

// Helper function to check if we're running on the client
const isClient = typeof window !== "undefined"

export function DataStats() {
  // Estado para el número de generaciones y modo edición
  // const [generations, setGenerations] = useState(20000)
  const [isEditingGenerations, setIsEditingGenerations] = useState(false)
  const [tempGenerations, setTempGenerations] = useState("")
  const [isEditing, setIsEditing] = useState(false)
  const [tempValues, setTempValues] = useState({
    value1: "",
    value2: "",
    value3: "",
    value4: "", // Ensure this is initialized
  })
  const [stats, setStats] = useState({
    totalTables: 0,
    totalRecords: 0,
    totalErrors: 0,
    lineNumber: 0,
    errorRate: 0,
    generations: 20000,
    stimatedTimeMinutes: 0,
  })

  // Use the data context
  const { data, errors, lineNumber, generations, setGenerations, weights, setWeights } = useData()

  // Load saved generations from localStorage when component mounts
  useEffect(() => {
    // if (isClient) {
    //   // const savedGenerations = localStorage.getItem("generations")
    //   // if (savedGenerations) {
    //   //   setGenerations(Number(savedGenerations))
    //   // }

    //   const savedWeights = localStorage.getItem("weights")
    //   if (savedWeights) {
    //     try {
    //       const weights = JSON.parse(savedWeights)
    //       setValues(weights) // Make sure setValues is defined or replace with setWeights
    //     } catch (e) {
    //       console.error("Error al cargar los pesos:", e)
    //     }
    //   }
    // }
  }, [])

  // Calculate stats based on data
  useEffect(() => {
    const calculatedStats = calculateStats(data, generations, errors, lineNumber)
    setStats(calculatedStats)
  }, [data, generations, errors, lineNumber])

  // Calculate stats based on data
  const calculateStats = (data, generations, errors, lineNumber) => {
    if (!data) {
      return {
        totalTables: 0,
        totalRecords: 0,
        totalErrors: 0,
        lineNumber: lineNumber || 0,
        errorRate: 0,
        generations,
        stimatedTimeMinutes: 0,
      }
    }

    // Count total tables
    const totalTables = Object.keys(data).filter((key) => key !== "errores" && key !== "fecha").length
    
    // Count total records across all tables
    let totalRecords = 0
    Object.entries(data).forEach(([key, tableData]) => {
      if (key !== "errores" && key !== "fecha") {
        if (Array.isArray(tableData)) {
          totalRecords += tableData.length
        } else if (typeof tableData === "object" && tableData !== null) {
          totalRecords += Object.keys(tableData).length
        }
      }
    })
    
    const ticketCount = data.tickets ? Object.keys(data.tickets).length : 0;

    // Aqui calculariamos el número de tickets
    const stimatedTimeMinutes = ticketCount * generations * 0.0000045 //

    // Count total errors
    const totalErrors = errors ? errors.length : 0

    // Calculate error rate
    const errorRate = totalRecords > 0 ? (totalErrors / totalRecords) * 100 : 0

    return {
      totalTables,
      totalRecords,
      totalErrors,
      lineNumber: lineNumber || 0,
      errorRate,
      generations,
      stimatedTimeMinutes,
    }
  }

  // Manejar el inicio de la edición
  const handleEditClick = () => {
    setTempGenerations(generations.toString())
    setIsEditingGenerations(true)
  }

  // Manejar el guardado del nuevo valor
  const handleSaveGenerations = () => {
    const newValue = Number.parseInt(tempGenerations, 10) || 2000
    setGenerations(newValue)
    // if (isClient) {
    //   localStorage.setItem("generations", newValue.toString())
    // }
    setIsEditingGenerations(false)
  }

  // Manejar cambio en el input
  const handleGenerationsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTempGenerations(e.target.value)
  }

  // Manejar tecla Enter en el input
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSaveGenerations()
    }
  }

  // Modificar la sección de pesos para incluir descripciones
  const handleEditClickWeights = () => {
    setTempValues({
      value1: weights.value1.toString(),
      value2: weights.value2.toString(),
      value3: weights.value3.toString(),
      value4: weights.value4.toString(), // Ensure weights.value4 exists
    })
    setIsEditing(true)
  }

  // Manejar guardado
  const handleSave = () => {
    const newValue1 = Math.min(10, Math.max(1, Number.parseInt(tempValues.value1) || 1))
    const newValue2 = Math.min(10, Math.max(1, Number.parseInt(tempValues.value2) || 1))
    const newValue3 = Math.min(10, Math.max(1, Number.parseInt(tempValues.value3) || 1))
    const newValue4 = Math.min(10, Math.max(1, Number.parseInt(tempValues.value4) || 1))

    const newValues = {
      value1: newValue1,
      value2: newValue2,
      value3: newValue3,
      value4: newValue4,
    }

    console.log("new weights", newValues)

    setWeights(newValues)

    // Guardar en localStorage para que ExecuteButton pueda acceder a estos valores
    // if (isClient) {
    //   localStorage.setItem("weights", JSON.stringify(newValues))
    // }

    setIsEditing(false)
  }

  // Manejar cambios en los inputs
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    setTempValues({
      ...tempValues,
      [field]: e.target.value,
    })
  }

  // Manejar tecla Enter
  const handleKeyDownWeights = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSave()
    }
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Número de Linea</CardTitle>
          <ChevronsLeftRightEllipsis color="#aec408" className="h-7 w-7 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.lineNumber}</div>
          {/* <p className="text-xs text-muted-foreground">Available for viewing and editing</p> */}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Pesos</CardTitle>
          <div className="flex items-center gap-2">
            {isEditing ? (
              <Check className="h-4 w-4 text-muted-foreground cursor-pointer" onClick={handleSave} />
            ) : (
              <Edit className="h-4 w-4 text-muted-foreground cursor-pointer" onClick={handleEditClickWeights} />
            )}
            <Weight color="brown" className="h-6 w-6 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <div className="grid grid-cols-1 gap-4">
              {/* <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={tempValues.value1}
                    onChange={(e) => handleChange(e, "value1")}
                    onKeyDown={handleKeyDownWeights}
                    className="text-2xl font-bold w-16 border-b-2 focus:outline-none text-center"
                    min="1"
                    max="10"
                    autoFocus
                  />
                  <span className="text-xs text-amber-800 font-medium">Tiempo Finalización</span>
                </div>
              </div> */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={tempValues.value2}
                    onChange={(e) => handleChange(e, "value2")}
                    onKeyDown={handleKeyDownWeights}
                    min="1"
                    max="10"
                    className="text-2xl font-bold w-16 border-b-2 focus:outline-none text-center"
                  />
                  <span className="text-xs text-amber-800 font-medium">Eficiencia</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={tempValues.value3}
                    onChange={(e) => handleChange(e, "value3")}
                    onKeyDown={handleKeyDownWeights}
                    min="1"
                    max="10"
                    className="text-2xl font-bold w-16 border-b-2 focus:outline-none text-center"
                  />
                  <span className="text-xs text-amber-800 font-medium">Tiempo Ocioso</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={tempValues.value4}
                    onChange={(e) => handleChange(e, "value4")}
                    onKeyDown={handleKeyDownWeights}
                    min="1"
                    max="10"
                    className="text-2xl font-bold w-16 border-b-2 focus:outline-none text-center"
                  />
                  <span className="text-xs text-amber-800 font-medium">Paq. Terminados</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {/* <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold w-8 text-center">{weights.value1}</div>
                  <span className="text-xs text-amber-800 font-medium">Tiempo Finalización</span>
                </div>
              </div> */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold w-8 text-center">{weights.value2}</div>
                  <span className="text-xs text-amber-800 font-medium">Eficiencia</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold w-8 text-center">{weights.value3}</div>
                  <span className="text-xs text-amber-800 font-medium">Tiempo Ocioso</span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="text-2xl font-bold w-8 text-center">{weights.value4}</div>
                  <span className="text-xs text-amber-800 font-medium">Paq. Terminados</span>
                </div>
              </div>
            </div>
          )}
          <p className="text-xs text-blue-600 text-muted-foreground mt-2">Solo valores entre 1 y 10</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Número de Generaciones</CardTitle>
          <div className="flex items-center gap-2">
            {isEditingGenerations ? (
              <Check className="h-4 w-4 text-muted-foreground cursor-pointer" onClick={handleSaveGenerations} />
            ) : (
              <Edit className="h-4 w-4 text-muted-foreground cursor-pointer" onClick={handleEditClick} />
            )}
            <Dna color="blue" className="h-6 w-6 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          {isEditingGenerations ? (
            <input
              type="number"
              value={tempGenerations}
              onChange={handleGenerationsChange}
              onKeyDown={handleKeyDown}
              onBlur={handleSaveGenerations}
              className="text-2xl font-bold w-full border-b-2 focus:outline-none"
              autoFocus
            />
          ) : (
            <div className="text-2xl font-bold">{stats.generations}</div>
          )}
          <p className="text-xs text-muted-foreground">
            <span
              className={`inline-flex items-center ${stats.stimatedTimeMinutes > 120 ? "text-red-600" : "text-blue-600"}`}
            >
              Tiempo Estimado de Demora:{" "}
              {stats.stimatedTimeMinutes < 1
              ? `${(stats.stimatedTimeMinutes * 60).toFixed(2)} segundos`
              : `${stats.stimatedTimeMinutes.toFixed(2)} minutos`}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Errores encontrados</CardTitle>
          <AlertTriangle color="red" className="h-6 w-6 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${stats.totalErrors > 0 ? "text-red-600" : "text-green-600"}`}>
            {stats.totalErrors}
          </div>
          {/* <p className="text-xs text-muted-foreground">
            <span className={`inline-flex items-center ${stats.totalErrors > 0 ? "text-red-600" : "text-green-600"}`}>
              
              {stats.errorRate.toFixed(1)}% error rate
            </span>
          </p> */}
        </CardContent>
      </Card>
    </div>
  )
}