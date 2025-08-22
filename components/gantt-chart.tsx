"use client"

import type React from "react"

import { useState, useEffect, useMemo, useCallback } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChevronLeft, ChevronRight, Download, ZoomIn, ZoomOut, Calendar, X, FileSpreadsheet, Clock, Home } from "lucide-react"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { ThemeToggle } from "./theme-toggle"
import GanttTable from "./gantt-table"
import OperatorMatrix from "./operator-matrix"
import SecondaryAxisChart from "./secondary-axis-chart"
import FinalTimeChart from "./final-time-chart"
import CombinedChart from "./combined-chart"
import { generateSampleData, generateChartData } from "@/lib/sample-data"
import { adjustTimeOverflow } from "@/lib/time-utils"
import { loadExecutionData, processExecutionData } from "@/lib/data-loader"
import * as XLSX from "xlsx"
import { useRouter } from "next/navigation"

// Types
export interface Task {
  id: string
  operatorId: string
  packageId: string
  specificId: string
  description: string
  startTime: number // minutes from start of day (7am)
  endTime: number // minutes from start of day
  efficiency: number
}

export interface Operator {
  id: string
  name: string
}

export interface Package {
  id: string
  name: string
  color: string
}

export interface GanttTask {
  id: string
  operatorId: string
  operator: string
  packageId: string
  specificId: string
  description: string
  startDate: Date
  endDate: Date
  color: string
  minProd: number
  minTrab: number
  efficiency: number
  isEnlistment?: boolean
}

export interface ChartData {
  fitnessData: number[]
  operatorEfficiencyData: number[]
  maxEndTimeData: number[]
  sumMinutesWorkedData: number[]
  sumCmaxOrderData: number[]
  leisureTimeData: number[]
  weight_sum_minutes_produced_from_finished_packages: number[]
}

export default function GanttChart({ id }: { id: string }) {
  const [operators, setOperators] = useState<Operator[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [ganttTasks, setGanttTasks] = useState<GanttTask[]>([])
  const [startDate, setStartDate] = useState(new Date(2025, 3, 30)) // April 30, 2025
  const [endDate, setEndDate] = useState(new Date(2025, 4, 2)) // May 2, 2025
  const [hoveredTask, setHoveredTask] = useState<GanttTask | null>(null)
  const [hoverPosition, setHoverPosition] = useState({ x: 0, y: 0 })
  const [chartData, setChartData] = useState<ChartData | null>(null)
  const [dataLoaded, setDataLoaded] = useState(false)
  const [dataUrl, setDataUrl] = useState<string>(`http://128.0.17.6:4001/api/ejecuciones/${id}`)
  const [lineInfo, setLineInfo] = useState<string>("") // Estado para almacenar la información de la línea

  // Zoom functionality
  const [zoomLevel, setZoomLevel] = useState(1) // 1 = normal, > 1 = zoomed in
  const [focusDate, setFocusDate] = useState<Date | null>(new Date(2025, 3, 30)) // Default to first day
  const [showDayDetail, setShowDayDetail] = useState(true) // Default to day view
  const [timeRange, setTimeRange] = useState<{ start: number; end: number }>({
    start: 7,
    end: 17,
  }) // 7am to 5pm
  const [customTimeRange, setCustomTimeRange] = useState<{
    start: number
    end: number
  }>({ start: 7, end: 17 })

  // Filters
  const [selectedOperators, setSelectedOperators] = useState<string[]>([])
  const [selectedPackages, setSelectedPackages] = useState<string[]>([])
  const [selectedSpecifics, setSelectedSpecifics] = useState<string[]>([])
  const [highlightEnlistment, setHighlightEnlistment] = useState(false)
  const [operatorEfficiency, setOperatorEfficiency] = useState(91.76)

  const router = useRouter()

  // Load data from URL
  const loadData = useCallback(async (url: string) => {
    try {
      const executionData = await loadExecutionData(url)
      if (executionData) {
        const { operators, packages, tasks, chartData } = processExecutionData(executionData)
        setOperators(operators)
        setPackages(packages)
        setTasks(tasks)
        setChartData(chartData)
        setOperatorEfficiency(executionData.best_chromosome.operator_efficiency * 100)

        // Extraer y establecer la información de la línea si está disponible
        if (executionData.line_info) {
          setLineInfo(executionData.line_info)
        } else if (executionData.line) {
          setLineInfo(executionData.line)
        } else {
          setLineInfo("No especificada")
        }

        setDataLoaded(true)
      } else {
        // Fall back to sample data if loading fails
        const { operators, packages, tasks } = generateSampleData()
        const chartData = generateChartData()
        setOperators(operators)
        setPackages(packages)
        setTasks(tasks)
        setChartData(chartData)
        setLineInfo("Ejemplo")
        setDataLoaded(true)
      }
    } catch (error) {
      console.error("Error loading data:", error)
      // Fall back to sample data if loading fails
      const { operators, packages, tasks } = generateSampleData()
      const chartData = generateChartData()
      setOperators(operators)
      setPackages(packages)
      setTasks(tasks)
      setChartData(chartData)
      setLineInfo("Ejemplo")
      setDataLoaded(true)
    }
  }, [])

  // Load data on initial render
  useEffect(() => {
    if (id) {
      loadData(dataUrl)
    }
  }, [loadData, dataUrl, id])

  // Process tasks for Gantt chart
  useEffect(() => {
    if (tasks.length === 0 || packages.length === 0 || operators.length === 0) return

    const baseDate = new Date(startDate)
    baseDate.setHours(7, 0, 0, 0) // Set to 7am

    const processedTasks: GanttTask[] = []

    // Process regular tasks
    tasks.forEach((task) => {
      const operator = operators.find((op) => op.id === task.operatorId)
      const pkg = packages.find((p) => p.id === task.packageId)

      if (!operator || !pkg) return

      // Apply time overflow logic
      const timeBlocks = adjustTimeOverflow(task.startTime, task.endTime, baseDate)

      // Calculate total task duration
      const totalDuration = task.endTime - task.startTime

      timeBlocks.forEach((block, index) => {
        const [blockStart, blockEnd] = block

        // Calculate block duration as a proportion of total duration
        const blockDuration = (blockEnd.getTime() - blockStart.getTime()) / (1000 * 60)
        const proportion = blockDuration / totalDuration

        // Calculate minProd and minTrab for this block
        const minTrab = blockDuration
        const minProd = minTrab * task.efficiency

        processedTasks.push({
          id: `${task.id}-block-${index}`,
          operatorId: task.operatorId,
          operator: operator.name,
          packageId: task.packageId,
          specificId: task.specificId,
          description: task.description,
          startDate: blockStart,
          endDate: blockEnd,
          color: pkg.color,
          minProd,
          minTrab,
          efficiency: task.efficiency,
          isEnlistment: task.specificId === "Alistamiento",
        })
      })
    })

    setGanttTasks(processedTasks)
  }, [tasks, operators, packages, startDate])

  // Calculate visible date range based on zoom level and focus date
  const visibleDateRange = useMemo(() => {
    if (showDayDetail && focusDate) {
      // When zoomed into a day, show just that day with the specific time range
      const dayStart = new Date(focusDate)
      dayStart.setHours(timeRange.start, 0, 0, 0)

      const dayEnd = new Date(focusDate)
      dayEnd.setHours(timeRange.end, 0, 0, 0)

      return { start: dayStart, end: dayEnd }
    }

    // Default view - show the full date range
    return { start: startDate, end: endDate }
  }, [startDate, endDate, focusDate, showDayDetail, timeRange])

  // Generate dates for the header based on visible range
  const dates = useMemo(() => {
    const { start, end } = visibleDateRange

    if (showDayDetail && focusDate) {
      // For day detail view, show hourly intervals based on timeRange
      const hours = []
      for (let i = timeRange.start; i <= timeRange.end; i++) {
        const hour = new Date(focusDate)
        hour.setHours(i, 0, 0, 0)
        hours.push(hour)
      }
      return hours
    }

    // Default view - show daily intervals
    const dayCount = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    return Array.from({ length: dayCount }, (_, i) => {
      const date = new Date(start)
      date.setDate(date.getDate() + i)
      return date
    })
  }, [visibleDateRange, showDayDetail, focusDate, timeRange])

  // Function to position a task on the timeline
  const getTaskPosition = (task: GanttTask) => {
    const { start, end } = visibleDateRange
    const rangeMs = end.getTime() - start.getTime()

    // Calculate position relative to visible range
    const taskStart = Math.max(0, task.startDate.getTime() - start.getTime())
    const taskDuration = task.endDate.getTime() - task.startDate.getTime()

    // Ensure task is visible if it's within range
    if (task.endDate.getTime() < start.getTime() || task.startDate.getTime() > end.getTime()) {
      return { left: "0%", width: "0%" } // Hide if outside range
    }

    return {
      left: `${(taskStart / rangeMs) * 100}%`,
      width: `${(taskDuration / rangeMs) * 100}%`,
    }
  }

  // Format date for display
  const formatDate = (date: Date) => {
    return date
      .toLocaleString("es-ES", {
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
      .replace(/\//g, "-")
  }

  // Format time for hour display in day view
  const formatHour = (date: Date) => {
    return date.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Filter tasks based on selections
  const filteredTasks = useMemo(() => {
    return ganttTasks.filter((task) => {
      // Filter by visible date range
      if (task.endDate < visibleDateRange.start || task.startDate > visibleDateRange.end) {
        return false
      }

      if (selectedOperators.length > 0 && !selectedOperators.includes(task.operatorId)) {
        return false
      }
      if (selectedPackages.length > 0 && !selectedPackages.includes(task.packageId)) {
        return false
      }
      if (selectedSpecifics.length > 0 && !selectedSpecifics.includes(task.specificId)) {
        return false
      }
      if (highlightEnlistment && !task.isEnlistment) {
        return false
      }
      return true
    })
  }, [ganttTasks, selectedOperators, selectedPackages, selectedSpecifics, highlightEnlistment, visibleDateRange])

  // Get unique operators in the filtered tasks
  const filteredOperators = useMemo(() => {
    const operatorIds = new Set(filteredTasks.map((task) => task.operatorId))
    return operators.filter((op) => operatorIds.has(op.id))
  }, [filteredTasks, operators])

  // Get unique specifics from all tasks
  const allSpecifics = useMemo(() => {
    const specifics = new Set<string>()
    ganttTasks.forEach((task) => specifics.add(task.specificId))
    return Array.from(specifics)
  }, [ganttTasks])

  // Handle mouse events for task hover
  const handleTaskMouseEnter = (e: React.MouseEvent, task: GanttTask) => {
    setHoveredTask(task)
    setHoverPosition({ x: e.clientX, y: e.clientY })
  }

  const handleTaskMouseLeave = () => {
    setHoveredTask(null)
  }

  const handleTaskMouseMove = (e: React.MouseEvent) => {
    if (hoveredTask) {
      setHoverPosition({ x: e.clientX, y: e.clientY })
    }
  }

  // Navigation functions
  const navigateBackward = () => {
    if (showDayDetail && focusDate) {
      // Move back one day in day view
      const newFocusDate = new Date(focusDate)
      newFocusDate.setDate(newFocusDate.getDate() - 1)
      setFocusDate(newFocusDate)
    } else {
      // Move back in normal view
      const newStartDate = new Date(startDate)
      newStartDate.setDate(newStartDate.getDate() - 1)
      setStartDate(newStartDate)

      const newEndDate = new Date(endDate)
      newEndDate.setDate(newEndDate.getDate() - 1)
      setEndDate(newEndDate)
    }
  }

  const navigateForward = () => {
    if (showDayDetail && focusDate) {
      // Move forward one day in day view
      const newFocusDate = new Date(focusDate)
      newFocusDate.setDate(newFocusDate.getDate() + 1)
      setFocusDate(newFocusDate)
    } else {
      // Move forward in normal view
      const newStartDate = new Date(startDate)
      newStartDate.setDate(newStartDate.getDate() + 1)
      setStartDate(newStartDate)

      const newEndDate = new Date(endDate)
      newEndDate.setDate(newEndDate.getDate() + 1)
      setEndDate(newEndDate)
    }
  }

  // Zoom functions
  const handleZoomIn = () => {
    if (!showDayDetail) {
      // If not already in day view, focus on the middle date of current range
      const middleMs = (visibleDateRange.start.getTime() + visibleDateRange.end.getTime()) / 2
      const middleDate = new Date(middleMs)
      setFocusDate(middleDate)
      setShowDayDetail(true)
    } else {
      // If already in day view, zoom to working hours (7am-5pm)
      setTimeRange({ start: 7, end: 17 })
    }
  }

  const handleZoomOut = () => {
    if (showDayDetail) {
      if (timeRange.start === 7 && timeRange.end === 17) {
        // If already showing working hours, zoom out to full day
        setTimeRange({ start: 0, end: 23 })
      } else {
        // If showing full day, zoom out to multi-day view
        setShowDayDetail(false)
      }
    }
  }

  // Custom time range zoom for day view
  const handleZoomToWorkingHours = () => {
    setTimeRange({ start: 7, end: 17 }) // 7am to 5pm
  }

  const handleZoomToMorning = () => {
    setTimeRange({ start: 7, end: 12 }) // 7am to 12pm
  }

  const handleZoomToAfternoon = () => {
    setTimeRange({ start: 12, end: 17 }) // 12pm to 5pm
  }

  const handleCustomTimeRangeChange = (type: "start" | "end", value: string) => {
    const numValue = Number.parseInt(value, 10)
    if (!isNaN(numValue) && numValue >= 0 && numValue <= 23) {
      setCustomTimeRange((prev) => ({
        ...prev,
        [type]: numValue,
      }))
    }
  }

  const applyCustomTimeRange = () => {
    if (customTimeRange.start < customTimeRange.end) {
      setTimeRange(customTimeRange)
    }
  }

  // Handle multi-select for operators
  const handleOperatorSelect = (value: string) => {
    setSelectedOperators((prev) => {
      if (prev.includes(value)) {
        return prev.filter((id) => id !== value)
      } else {
        return [...prev, value]
      }
    })
  }

  // Handle multi-select for packages
  const handlePackageSelect = (value: string) => {
    setSelectedPackages((prev) => {
      if (prev.includes(value)) {
        return prev.filter((id) => id !== value)
      } else {
        return [...prev, value]
      }
    })
  }

  // Handle multi-select for specifics
  const handleSpecificSelect = (value: string) => {
    setSelectedSpecifics((prev) => {
      if (prev.includes(value)) {
        return prev.filter((id) => id !== value)
      } else {
        return [...prev, value]
      }
    })
  }

  // Clear all filters
  const clearFilters = () => {
    setSelectedOperators([])
    setSelectedPackages([])
    setSelectedSpecifics([])
    setHighlightEnlistment(false)
  }

  // Export data as CSV
  const exportCSV = () => {
    const headers = "OC,Paquete,Especifica,Descripcion,Codigo Operador,Operador,Inicio,Fin,MinProd,MinTrab,Eficiencia\n"
    const rows = ganttTasks
      .map((task) => {
        return `"","${task.packageId}","${task.specificId}","${
          task.description
        }","${task.operatorId}","${task.operator}","${formatDate(
          task.startDate,
        )}","${formatDate(task.endDate)}",${task.minProd.toFixed(
          2,
        )},${task.minTrab.toFixed(2)},${(task.efficiency * 100).toFixed(2)}%`
      })
      .join("\n")

    const csvContent = `data:text/csv;charset=utf-8,${headers}${rows}`
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "gantt_chart_data.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Export data as Excel
  const exportExcel = () => {
    // Create worksheet from data
    const worksheet = XLSX.utils.json_to_sheet(
      ganttTasks.map((task) => ({
        OC: "",
        Paquete: task.packageId,
        Especifica: task.specificId,
        Descripcion: task.description,
        "Codigo Operador": task.operatorId,
        Operador: task.operator,
        Inicio: formatDate(task.startDate),
        Fin: formatDate(task.endDate),
        "Min. Prod": task.minProd.toFixed(2),
        "Min. Trab": task.minTrab.toFixed(2),
        Eficiencia: (task.efficiency * 100).toFixed(2) + "%",
      })),
    )

    // Create workbook
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Gantt Chart Data")

    // Generate Excel file as array buffer
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    })

    // Create Blob from buffer
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    })

    // Create download link
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "gantt_chart_data.xlsx"

    // Trigger download and cleanup
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target?.result as string)
          const { operators, packages, tasks, chartData } = processExecutionData(jsonData)
          setOperators(operators)
          setPackages(packages)
          setTasks(tasks)
          setChartData(chartData)
          setOperatorEfficiency(jsonData.best_chromosome.operator_efficiency * 100)
          setDataLoaded(true)
        } catch (error) {
          console.error("Error parsing JSON file:", error)
          alert("Error parsing JSON file. Please make sure it's a valid execution data file.")
        }
      }
      reader.readAsText(file)
    }
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center">
          <img src="/logo.jpeg" alt="Nettalco Logo" className="h-10 mr-4 rounded-full" />
          <h1 className="text-2xl font-bold">Diagrama de Gantt</h1>
            <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/")}
            className="flex items-center justify-center ml-4"
            title="Ir a inicio"
            >
            <Home className="h-4 w-4" />
            </Button>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <input type="file" id="file-upload" className="hidden" accept=".json" onChange={handleFileUpload} />
            {/* <label
              htmlFor="file-upload"
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900 dark:text-blue-100 dark:hover:bg-blue-800 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Cargar datos
            </label> */}
          </div>
          <ThemeToggle />
        </div>
      </div>

      <Tabs defaultValue="gantt" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="gantt">Diagrama de Gantt</TabsTrigger>
          <TabsTrigger value="table">Tabla</TabsTrigger>
          <TabsTrigger value="matrix">Matriz Operador-Específica</TabsTrigger>
          <TabsTrigger value="charts">Gráficos</TabsTrigger>
        </TabsList>

        <TabsContent value="gantt">
          <Card className="overflow-hidden border border-blue-200 dark:border-blue-900">
            <div className="flex items-center justify-between p-4 border-b bg-blue-50 dark:bg-blue-950">
              <h2 className="text-xl font-semibold">
                {showDayDetail && focusDate
                  ? `Diagrama de Gantt - ${format(focusDate, "dd/MM/yyyy")} - Línea ${lineInfo}`
                  : `Diagrama de Gantt - Línea ${lineInfo}`}
              </h2>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={navigateBackward}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Calendar className="h-4 w-4 mr-2" />
                      {focusDate ? format(focusDate, "dd/MM/yyyy") : "Seleccionar fecha"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <CalendarComponent
                      mode="single"
                      selected={focusDate || undefined}
                      onSelect={(date) => date && setFocusDate(date)}
                      initialFocus
                      locale={es}
                    />
                  </PopoverContent>
                </Popover>

                <Button variant="outline" size="sm" onClick={navigateForward}>
                  <ChevronRight className="h-4 w-4" />
                </Button>

                <Button variant="outline" size="sm" onClick={handleZoomIn}>
                  <ZoomIn className="h-4 w-4" />
                </Button>

                <Button variant="outline" size="sm" onClick={handleZoomOut}>
                  <ZoomOut className="h-4 w-4" />
                </Button>

                {showDayDetail && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Clock className="h-4 w-4 mr-2" />
                        {timeRange.start}:00 - {timeRange.end}:00
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-2">
                      <div className="space-y-2">
                        <Button size="sm" variant="outline" onClick={handleZoomToWorkingHours} className="w-full">
                          Horario laboral (7:00 - 17:00)
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleZoomToMorning} className="w-full">
                          Mañana (7:00 - 12:00)
                        </Button>
                        <Button size="sm" variant="outline" onClick={handleZoomToAfternoon} className="w-full">
                          Tarde (12:00 - 17:00)
                        </Button>
                        <div className="flex items-center gap-2 mt-2">
                          <Input
                            type="number"
                            min="0"
                            max="23"
                            value={customTimeRange.start}
                            onChange={(e) => handleCustomTimeRangeChange("start", e.target.value)}
                            className="w-20"
                          />
                          <span>a</span>
                          <Input
                            type="number"
                            min="0"
                            max="23"
                            value={customTimeRange.end}
                            onChange={(e) => handleCustomTimeRangeChange("end", e.target.value)}
                            className="w-20"
                          />
                          <Button size="sm" onClick={applyCustomTimeRange}>
                            Aplicar
                          </Button>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                )}

                <Button variant="outline" size="sm" onClick={exportCSV}>
                  <Download className="h-4 w-4 mr-2" />
                  CSV
                </Button>

                <Button variant="outline" size="sm" onClick={exportExcel}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Excel
                </Button>
              </div>
            </div>

            <div className="p-4 border-b">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium">Filtros</h3>
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
                  <X className="h-3 w-3 mr-1" /> Limpiar filtros
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Operators filter with multi-select */}
                <div className="space-y-2">
                  <Label htmlFor="operator-filter">Operadores</Label>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedOperators.map((opId) => {
                      const op = operators.find((o) => o.id === opId)
                      return op ? (
                        <Badge key={op.id} variant="secondary" className="flex items-center gap-1">
                          {op.name.length > 15 ? op.name.substring(0, 15) + "..." : op.name}
                          <X className="h-3 w-3 cursor-pointer" onClick={() => handleOperatorSelect(op.id)} />
                        </Badge>
                      ) : null
                    })}
                  </div>
                  <Select onValueChange={handleOperatorSelect} value="">
                    <SelectTrigger id="operator-filter">
                      <SelectValue placeholder="Seleccionar Operador" />
                    </SelectTrigger>
                    <SelectContent>
                      {operators.map((op) => (
                        <SelectItem key={op.id} value={op.id}>
                          {op.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Packages filter with multi-select */}
                <div className="space-y-2">
                  <Label htmlFor="package-filter">Paquetes</Label>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedPackages.map((pkgId) => {
                      const pkg = packages.find((p) => p.id === pkgId)
                      return pkg ? (
                        <Badge
                          key={pkg.id}
                          variant="secondary"
                          className="flex items-center gap-1"
                          style={{ backgroundColor: `${pkg.color}30` }}
                        >
                          {pkg.name}
                          <X className="h-3 w-3 cursor-pointer" onClick={() => handlePackageSelect(pkg.id)} />
                        </Badge>
                      ) : null
                    })}
                  </div>
                  <Select onValueChange={handlePackageSelect} value="">
                    <SelectTrigger id="package-filter">
                      <SelectValue placeholder="Seleccionar Paquete" />
                    </SelectTrigger>
                    <SelectContent>
                      {packages.map((pkg) => (
                        <SelectItem key={pkg.id} value={pkg.id}>
                          {pkg.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Specifics filter with multi-select */}
                <div className="space-y-2">
                  <Label htmlFor="specific-filter">Específicas</Label>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {selectedSpecifics.map((specId) => (
                      <Badge key={specId} variant="secondary" className="flex items-center gap-1">
                        {specId}
                        <X className="h-3 w-3 cursor-pointer" onClick={() => handleSpecificSelect(specId)} />
                      </Badge>
                    ))}
                  </div>
                  <Select onValueChange={handleSpecificSelect} value="">
                    <SelectTrigger id="specific-filter">
                      <SelectValue placeholder="Seleccionar Específica" />
                    </SelectTrigger>
                    <SelectContent>
                      {allSpecifics.map((spec) => (
                        <SelectItem key={spec} value={spec}>
                          {spec}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center mt-4 justify-between">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="highlight-enlistment"
                    checked={highlightEnlistment}
                    onCheckedChange={(checked) => {
                      setHighlightEnlistment(checked === true)
                    }}
                  />
                  <Label htmlFor="highlight-enlistment">Tiempo Alistamiento</Label>
                </div>

                <div className="text-lg font-medium">Eficiencia Operador: {operatorEfficiency.toFixed(2)}%</div>
              </div>
            </div>

            <div className="flex">
              {/* Names column */}
              <div className="w-64 min-w-64 border-r bg-gray-50 dark:bg-gray-900">
                <div className="h-10 border-b flex items-center px-4 font-semibold">Operador</div>
                {operators.map((operator) => (
                  <div
                    key={operator.id}
                    className={cn(
                      "h-12 border-b flex items-center px-4 text-sm",
                      selectedOperators.length > 0 && !selectedOperators.includes(operator.id) && "opacity-50",
                    )}
                  >
                    {operator.name}
                  </div>
                ))}
              </div>

              {/* Timeline */}
              <div className="flex-1 overflow-x-auto">
                <div className="min-w-full">
                  {/* Date headers */}
                  <div className="flex h-10 border-b">
                    {dates.map((date, index) => (
                      <div
                        key={index}
                        className="flex-1 min-w-24 border-r last:border-r-0 text-xs flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                        onClick={() => {
                          if (!showDayDetail) {
                            setFocusDate(date)
                            setShowDayDetail(true)
                          }
                        }}
                      >
                        {showDayDetail ? (
                          <div>{formatHour(date)}</div>
                        ) : (
                          <>
                            <div>
                              {date.toLocaleDateString("es-ES", {
                                month: "2-digit",
                                day: "2-digit",
                              })}
                            </div>
                            <div>
                              {date.toLocaleDateString("es-ES", {
                                year: "2-digit",
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Task rows */}
                  <div>
                    {operators.map((operator) => (
                      <div
                        key={operator.id}
                        className={cn(
                          "h-12 border-b relative",
                          selectedOperators.length > 0 && !selectedOperators.includes(operator.id) && "opacity-50",
                        )}
                      >
                        {ganttTasks
                          .filter((task) => task.operatorId === operator.id)
                          .map((task) => {
                            // Skip tasks outside the visible range
                            if (task.endDate < visibleDateRange.start || task.startDate > visibleDateRange.end) {
                              return null
                            }

                            const isFiltered =
                              (selectedPackages.length > 0 && !selectedPackages.includes(task.packageId)) ||
                              (selectedSpecifics.length > 0 && !selectedSpecifics.includes(task.specificId)) ||
                              (highlightEnlistment && !task.isEnlistment)

                            return (
                              <div
                                key={task.id}
                                className={cn(
                                  "absolute h-6 top-3 rounded cursor-pointer transition-opacity",
                                  isFiltered ? "opacity-20" : "opacity-100",
                                  "hover:opacity-80 hover:ring-2 hover:ring-blue-500 hover:z-10",
                                )}
                                style={{
                                  ...getTaskPosition(task),
                                  backgroundColor: task.color,
                                }}
                                onMouseEnter={(e) => handleTaskMouseEnter(e, task)}
                                onMouseLeave={handleTaskMouseLeave}
                                onMouseMove={handleTaskMouseMove}
                              />
                            )
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="p-4 border-t">
              <h3 className="font-semibold mb-2">Paquetes</h3>
              <div className="flex flex-wrap gap-2">
                {packages.map((pkg) => (
                  <Badge
                    key={pkg.id}
                    className={cn(
                      "text-white cursor-pointer",
                      selectedPackages.length > 0 && !selectedPackages.includes(pkg.id) ? "opacity-50" : "opacity-100",
                    )}
                    style={{ backgroundColor: pkg.color }}
                    onClick={() => handlePackageSelect(pkg.id)}
                  >
                    {pkg.name}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Task tooltip */}
            {hoveredTask && (
              <div
                className="fixed bg-white dark:bg-gray-800 p-2 shadow-lg rounded border text-xs z-10"
                style={{
                  left: `${hoverPosition.x + 10}px`,
                  top: `${hoverPosition.y + 10}px`,
                }}
              >
                <div className="font-semibold">{hoveredTask.description}</div>
                <div>Paquete: {hoveredTask.packageId}</div>
                <div>Específica: {hoveredTask.specificId}</div>
                <div>Código Operador: {hoveredTask.operatorId}</div>
                <div>Operador: {hoveredTask.operator}</div>
                <div>Inicio: {formatDate(hoveredTask.startDate)}</div>
                <div>Fin: {formatDate(hoveredTask.endDate)}</div>
                <div>Min. Prod: {hoveredTask.minProd.toFixed(2)}</div>
                <div>Min. Trab: {hoveredTask.minTrab.toFixed(2)}</div>
                <div>Eficiencia: {(hoveredTask.efficiency * 100).toFixed(2)}%</div>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="table">
          <GanttTable tasks={ganttTasks} />
        </TabsContent>

        <TabsContent value="matrix">
          <OperatorMatrix tasks={ganttTasks} operators={operators} />
        </TabsContent>

        <TabsContent value="charts">
          {chartData && (
            <div className="space-y-6">
              <SecondaryAxisChart
                fitnessData={chartData.fitnessData}
                operatorEfficiencyData={chartData.operatorEfficiencyData}
              />
              <FinalTimeChart maxEndTimeData={chartData.maxEndTimeData} />
              <CombinedChart
                sumMinutesWorkedData={chartData.sumMinutesWorkedData}
                sumCmaxOrderData={chartData.sumCmaxOrderData}
                leisureTimeData={chartData.leisureTimeData}
              />
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
