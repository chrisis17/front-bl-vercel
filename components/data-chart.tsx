"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function DataChart({ data }) {
  const [chartType, setChartType] = useState("bar")
  const [xField, setXField] = useState("")
  const [yField, setYField] = useState("")
  const canvasRef = useRef(null)

  // Get all possible fields from the data
  const allFields = data.length > 0 ? Object.keys(data[0]) : []

  // Set default fields when data changes
  useEffect(() => {
    if (allFields.length > 0) {
      // Try to find string fields for x-axis and number fields for y-axis
      const stringFields = allFields.filter((field) => typeof data[0][field] === "string")

      const numberFields = allFields.filter((field) => typeof data[0][field] === "number")

      if (stringFields.length > 0) {
        setXField(stringFields[0])
      } else {
        setXField(allFields[0])
      }

      if (numberFields.length > 0) {
        setYField(numberFields[0])
      } else if (allFields.length > 1) {
        setYField(allFields[1])
      } else {
        setYField(allFields[0])
      }
    }
  }, [data, allFields])

  // Draw chart when parameters change
  useEffect(() => {
    if (!canvasRef.current || !xField || !yField) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // Set canvas dimensions
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight

    // Extract data for the chart
    const labels = data.map((item) => item[xField]?.toString() || "")
    const values = data.map((item) => {
      const val = item[yField]
      return typeof val === "number" ? val : 0
    })

    // Find max value for scaling
    const maxValue = Math.max(...values, 1)

    // Set chart dimensions
    const padding = 40
    const chartWidth = canvas.width - padding * 2
    const chartHeight = canvas.height - padding * 2

    // Draw axes
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, canvas.height - padding)
    ctx.lineTo(canvas.width - padding, canvas.height - padding)
    ctx.strokeStyle = "#94a3b8"
    ctx.stroke()

    // Draw y-axis labels
    ctx.textAlign = "right"
    ctx.textBaseline = "middle"
    ctx.fillStyle = "#64748b"
    ctx.font = "12px sans-serif"

    for (let i = 0; i <= 5; i++) {
      const y = padding + chartHeight - (i / 5) * chartHeight
      const value = (i / 5) * maxValue

      ctx.fillText(value.toFixed(0), padding - 10, y)

      // Draw horizontal grid line
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(canvas.width - padding, y)
      ctx.strokeStyle = "#e2e8f0"
      ctx.stroke()
    }

    // Draw chart based on type
    if (chartType === "bar") {
      // Draw bar chart
      const barWidth = (chartWidth / labels.length) * 0.8
      const barSpacing = (chartWidth / labels.length) * 0.2

      ctx.fillStyle = "#3b82f6"

      for (let i = 0; i < values.length; i++) {
        const x = padding + i * (barWidth + barSpacing) + barSpacing / 2
        const barHeight = (values[i] / maxValue) * chartHeight
        const y = canvas.height - padding - barHeight

        ctx.fillRect(x, y, barWidth, barHeight)

        // Draw x-axis label
        ctx.textAlign = "center"
        ctx.textBaseline = "top"
        ctx.fillStyle = "#64748b"
        ctx.font = "12px sans-serif"

        // Truncate long labels
        let label = labels[i]
        if (label.length > 10) {
          label = label.substring(0, 8) + "..."
        }

        ctx.fillText(label, x + barWidth / 2, canvas.height - padding + 10)
      }
    } else if (chartType === "line") {
      // Draw line chart
      ctx.beginPath()

      for (let i = 0; i < values.length; i++) {
        const x = padding + (i / (labels.length - 1 || 1)) * chartWidth
        const y = canvas.height - padding - (values[i] / maxValue) * chartHeight

        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      }

      ctx.strokeStyle = "#3b82f6"
      ctx.lineWidth = 2
      ctx.stroke()

      // Draw points
      for (let i = 0; i < values.length; i++) {
        const x = padding + (i / (labels.length - 1 || 1)) * chartWidth
        const y = canvas.height - padding - (values[i] / maxValue) * chartHeight

        ctx.beginPath()
        ctx.arc(x, y, 4, 0, Math.PI * 2)
        ctx.fillStyle = "#3b82f6"
        ctx.fill()

        // Draw x-axis label
        ctx.textAlign = "center"
        ctx.textBaseline = "top"
        ctx.fillStyle = "#64748b"
        ctx.font = "12px sans-serif"

        // Truncate long labels
        let label = labels[i]
        if (label.length > 10) {
          label = label.substring(0, 8) + "..."
        }

        ctx.fillText(label, x, canvas.height - padding + 10)
      }
    } else if (chartType === "pie") {
      // Draw pie chart
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      const radius = Math.min(chartWidth, chartHeight) / 2

      let total = values.reduce((sum, value) => sum + value, 0)
      if (total === 0) total = 1 // Avoid division by zero

      let startAngle = 0

      // Colors for pie slices
      const colors = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"]

      // Draw legend
      const legendX = canvas.width - padding - 120
      const legendY = padding

      ctx.textAlign = "left"
      ctx.textBaseline = "middle"
      ctx.font = "12px sans-serif"

      for (let i = 0; i < values.length; i++) {
        const value = values[i]
        const sliceAngle = (value / total) * Math.PI * 2
        const endAngle = startAngle + sliceAngle

        // Draw pie slice
        ctx.beginPath()
        ctx.moveTo(centerX, centerY)
        ctx.arc(centerX, centerY, radius, startAngle, endAngle)
        ctx.closePath()

        const colorIndex = i % colors.length
        ctx.fillStyle = colors[colorIndex]
        ctx.fill()

        // Draw legend item
        if (i < 8) {
          // Limit legend items to avoid overflow
          ctx.fillStyle = colors[colorIndex]
          ctx.fillRect(legendX, legendY + i * 20, 12, 12)

          ctx.fillStyle = "#64748b"

          // Truncate long labels
          let label = labels[i]
          if (label.length > 15) {
            label = label.substring(0, 13) + "..."
          }

          ctx.fillText(`${label} (${((value / total) * 100).toFixed(1)}%)`, legendX + 20, legendY + i * 20 + 6)
        }

        startAngle = endAngle
      }
    }
  }, [data, chartType, xField, yField, canvasRef])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={chartType} onValueChange={setChartType} className="w-full sm:w-auto">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="bar">Bar</TabsTrigger>
            <TabsTrigger value="line">Line</TabsTrigger>
            <TabsTrigger value="pie">Pie</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="text-sm">X-Axis:</span>
            <Select value={xField} onValueChange={setXField}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Select field" />
              </SelectTrigger>
              <SelectContent>
                {allFields.map((field) => (
                  <SelectItem key={field} value={field}>
                    {field}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm">Y-Axis:</span>
            <Select value={yField} onValueChange={setYField}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Select field" />
              </SelectTrigger>
              <SelectContent>
                {allFields.map((field) => (
                  <SelectItem key={field} value={field}>
                    {field}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="relative h-[400px] w-full">
            <canvas ref={canvasRef} className="h-full w-full" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
