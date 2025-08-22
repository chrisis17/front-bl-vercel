"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import dynamic from "next/dynamic"

// Import Plotly dynamically to avoid SSR issues
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false })

interface CombinedChartProps {
  sumMinutesWorkedData: number[]
  sumCmaxOrderData: number[]
  leisureTimeData: number[]
}

export default function CombinedChart({ sumMinutesWorkedData, sumCmaxOrderData, leisureTimeData }: CombinedChartProps) {
  // Generate x-axis labels (generations)
  const generations = Array.from({ length: sumMinutesWorkedData.length }, (_, i) => i + 1)

  // Zoom state
  const [zoomRange, setZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: sumMinutesWorkedData.length - 1,
  })

  // Custom zoom range inputs
  const [customZoomRange, setCustomZoomRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: sumMinutesWorkedData.length - 1,
  })

  // Calculate visible data based on zoom
  const visibleGenerations = generations.slice(zoomRange.start, zoomRange.end + 1)
  const visibleMinutesWorkedData = sumMinutesWorkedData.slice(zoomRange.start, zoomRange.end + 1)
  const visibleCmaxOrderData = sumCmaxOrderData.slice(zoomRange.start, zoomRange.end + 1)
  const visibleLeisureTimeData = leisureTimeData.slice(zoomRange.start, zoomRange.end + 1)

  // Handle custom zoom range input changes
  const handleCustomZoomRangeChange = (type: "start" | "end", value: string) => {
    const numValue = Number.parseInt(value, 10)
    if (!isNaN(numValue) && numValue >= 0 && numValue < generations.length) {
      setCustomZoomRange((prev) => ({
        ...prev,
        [type]: numValue,
      }))
    }
  }

  // Apply custom zoom range
  const applyCustomZoomRange = () => {
    if (
      customZoomRange.start < customZoomRange.end &&
      customZoomRange.start >= 0 &&
      customZoomRange.end < generations.length
    ) {
      setZoomRange(customZoomRange)
    }
  }

  // Handle zoom in
  const handleZoomIn = () => {
    const range = zoomRange.end - zoomRange.start
    if (range <= 10) return // Prevent zooming in too far

    const newStart = zoomRange.start + Math.floor(range / 4)
    const newEnd = zoomRange.end - Math.floor(range / 4)

    setZoomRange({ start: newStart, end: newEnd })
    setCustomZoomRange({ start: newStart, end: newEnd })
  }

  // Handle zoom out
  const handleZoomOut = () => {
    const newStart = Math.max(0, zoomRange.start - Math.floor((zoomRange.end - zoomRange.start) / 2))
    const newEnd = Math.min(generations.length - 1, zoomRange.end + Math.floor((zoomRange.end - zoomRange.start) / 2))

    setZoomRange({ start: newStart, end: newEnd })
    setCustomZoomRange({ start: newStart, end: newEnd })
  }

  // Handle reset zoom
  const handleResetZoom = () => {
    setZoomRange({ start: 0, end: generations.length - 1 })
    setCustomZoomRange({ start: 0, end: generations.length - 1 })
  }

  // Update plot data when zoom changes
  const plotData = [
    {
      x: visibleGenerations,
      y: visibleMinutesWorkedData,
      type: "scatter",
      mode: "lines+markers",
      name: "Minutos Trabajados",
      line: { color: "#3b82f6", width: 2 },
      marker: { color: "#3b82f6", size: 6 },
    },
    {
      x: visibleGenerations,
      y: visibleCmaxOrderData,
      type: "scatter",
      mode: "lines+markers",
      name: "Cmax Orden",
      line: { color: "#ef4444", width: 2 },
      marker: { color: "#ef4444", size: 6 },
    },
    {
      x: visibleGenerations,
      y: visibleLeisureTimeData,
      type: "scatter",
      mode: "lines+markers",
      name: "Tiempo Libre Primer Día",
      line: { color: "#16a34a", width: 2 },
      marker: { color: "#16a34a", size: 6 },
    },
  ]

  // Plot layout
  const plotLayout = {
    autosize: true,
    height: 400,
    margin: { l: 60, r: 40, t: 10, b: 60 },
    xaxis: {
      title: "Generación",
      showgrid: true,
      zeroline: false,
      range: [Math.min(...visibleGenerations) - 0.5, Math.max(...visibleGenerations) + 0.5],
    },
    yaxis: {
      title: "Tiempo (minutos)",
      showgrid: true,
      zeroline: false,
    },
    legend: {
      orientation: "h",
      yanchor: "bottom",
      y: -0.2,
      xanchor: "center",
      x: 0.5,
    },
    hovermode: "closest",
    plot_bgcolor: "rgba(0,0,0,0)",
    paper_bgcolor: "rgba(0,0,0,0)",
  }

  // Plot config
  const plotConfig = {
    responsive: true,
    displayModeBar: true,
    modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d", "toggleSpikelines"],
    displaylogo: false,
  }

  return (
    <Card className="border border-blue-200 dark:border-blue-900">
      <CardHeader className="bg-blue-50 dark:bg-blue-950 border-b border-blue-200 dark:border-blue-900">
        <div className="flex justify-between items-center">
          <CardTitle>Minutos Trabajados, Cmax Orden y Tiempo Libre Primer Día por Generación</CardTitle>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={handleZoomIn}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  <line x1="11" y1="8" x2="11" y2="14"></line>
                  <line x1="8" y1="11" x2="14" y2="11"></line>
                </svg>
              </Button>
              <Button size="sm" variant="outline" onClick={handleZoomOut}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  <line x1="8" y1="11" x2="14" y2="11"></line>
                </svg>
              </Button>
              <Button size="sm" variant="outline" onClick={handleResetZoom}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                  <path d="M3 3v5h5"></path>
                </svg>
              </Button>
            </div>
            <div className="flex items-center gap-1 ml-2">
              <Input
                type="number"
                min="0"
                max={generations.length - 1}
                value={customZoomRange.start}
                onChange={(e) => handleCustomZoomRangeChange("start", e.target.value)}
                className="w-16 h-8 text-xs"
              />
              <span>-</span>
              <Input
                type="number"
                min="0"
                max={generations.length - 1}
                value={customZoomRange.end}
                onChange={(e) => handleCustomZoomRangeChange("end", e.target.value)}
                className="w-16 h-8 text-xs"
              />
              <Button size="sm" className="h-8 text-xs" onClick={applyCustomZoomRange}>
                Aplicar
              </Button>
            </div>
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Mostrando generaciones {zoomRange.start + 1} a {zoomRange.end + 1} de {generations.length}
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="w-full h-[400px]">
          <Plot data={plotData} layout={plotLayout} config={plotConfig} style={{ width: "100%", height: "100%" }} />
        </div>
      </CardContent>
    </Card>
  )
}
