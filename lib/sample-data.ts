import type { Operator, Package, Task, ChartData } from "@/components/gantt-chart"

/**
 * Generates sample data for the Gantt chart
 */
export function generateSampleData() {
  // Generate operators
  const operators: Operator[] = [
    { id: "O00D439", name: "TAYPE CHAMPI ERIKA YANETTE" },
    { id: "O00J690", name: "PADILLA OCHOA DE SERNA MARIA YSABEL" },
    { id: "O00H670", name: "LOA VIVANCO DIANA MARICRUZ" },
    { id: "O00J835", name: "PAUCAR CAJALEON JACQUELINE" },
    { id: "O00F042", name: "MORENO VICTORIO BERNABE FELIX" },
    { id: "O00J676", name: "CALDERON DELGADO RAFAEL" },
    { id: "O00K123", name: "SANCHEZ BANDA LUDY NATALIA" },
    { id: "O00L456", name: "FLORES CARDENAS MARYLYN ELENA" },
    { id: "O00M789", name: "CRIOLLO MOLINA SEGUNDO VIDAL" },
    { id: "O00N012", name: "ARELLANO GUERRA GRIMANEZA MARGARITA" },
    { id: "O00P345", name: "REYES CANOVA CARLOS ENRIQUE" },
    { id: "O00Q678", name: "CERNA OBREGON RICHARD" },
    { id: "O00R901", name: "QUISPE DE LA CRUZ STRELLA PRISCILA" },
    { id: "O00S234", name: "DELGADO LOZADA DEYSI" },
    { id: "O00T567", name: "ROSALES REYNOSO MAGALI VERONICA" },
  ]

  // Generate packages with colors
  const packages: Package[] = [
    { id: "897376_2", name: "897376_2", color: "#2563eb" }, // Blue
    { id: "897320_6", name: "897320_6", color: "#e74c3c" }, // Red
    { id: "897689_4", name: "897689_4", color: "#f1c40f" }, // Yellow
    { id: "897320_2", name: "897320_2", color: "#27ae60" }, // Dark Green
    { id: "897689_1", name: "897689_1", color: "#16a085" }, // Teal
    { id: "895894_4", name: "895894_4", color: "#2ecc71" }, // Green
    { id: "897689_2", name: "897689_2", color: "#3498db" }, // Blue
    { id: "897689_11", name: "897689_11", color: "#e84393" }, // Pink
    { id: "895894_6", name: "895894_6", color: "#9b59b6" }, // Purple
    { id: "897322_2", name: "897322_2", color: "#8e44ad" }, // Dark Purple
    { id: "896893_1", name: "896893_1", color: "#2980b9" }, // Dark Blue
    { id: "897320_3", name: "897320_3", color: "#3498db" }, // Blue
    { id: "895894_3", name: "895894_3", color: "#3498db" }, // Blue
    { id: "896893_8", name: "896893_8", color: "#e84393" }, // Pink
    { id: "897689_8", name: "897689_8", color: "#9b59b6" }, // Purple
    { id: "895894_8", name: "895894_8", color: "#e67e22" }, // Orange
    { id: "897376_5", name: "897376_5", color: "#000000" }, // Black
    { id: "896893_6", name: "896893_6", color: "#badc58" }, // Light Green
    { id: "896893_4", name: "896893_4", color: "#7ed6df" }, // Light Blue
    { id: "897689_9", name: "897689_9", color: "#4b4b4b" }, // Dark Gray
    { id: "897320_4", name: "897320_4", color: "#27ae60" }, // Dark Green
    { id: "897314_2", name: "897314_2", color: "#cc8e35" }, // Brown
    { id: "895894_7", name: "895894_7", color: "#fd79a8" }, // Light Pink
    { id: "897320_1", name: "897320_1", color: "#55efc4" }, // Mint
  ]

  // Generate specifics (task types)
  const specifics = [
    "35419",
    "21548",
    "21547",
    "11310",
    "Costura",
    "Corte",
    "Acabado",
    "Planchado",
    "Empaque",
    "Revisión",
    "Bordado",
    "Estampado",
  ]

  // Generate tasks
  const tasks: Task[] = []

  // Create a date range for the Gantt chart (May 2022)
  const baseDate = new Date(2022, 4, 5) // May 5, 2022

  // Generate 3-8 random tasks for each operator
  operators.forEach((operator) => {
    const numTasks = 3 + Math.floor(Math.random() * 6)

    for (let i = 0; i < numTasks; i++) {
      // Random start time within the working day (0-600 minutes from 7am)
      const startTime = Math.floor(Math.random() * 500)

      // Random duration between 30-240 minutes (0.5-4 hours)
      const duration = 30 + Math.floor(Math.random() * 210)
      const endTime = startTime + duration

      // Random package and specific
      const packageId = packages[Math.floor(Math.random() * packages.length)].id
      const specificId = specifics[Math.floor(Math.random() * specifics.length)]

      // Random efficiency between 0.7 and 1.0
      const efficiency = 0.7 + Math.random() * 0.3

      tasks.push({
        id: `task-${operator.id}-${i}`,
        operatorId: operator.id,
        packageId,
        specificId,
        description: `${specificId} - ${packageId}`,
        startTime,
        endTime,
        efficiency,
      })
    }

    // Add some tasks that span multiple days for some operators
    if (Math.random() > 0.7) {
      const startTime = 400 + Math.floor(Math.random() * 200) // Late in the day
      const duration = 300 + Math.floor(Math.random() * 300) // Long duration
      const endTime = startTime + duration

      const packageId = packages[Math.floor(Math.random() * packages.length)].id
      const specificId = specifics[Math.floor(Math.random() * specifics.length)]
      const efficiency = 0.7 + Math.random() * 0.3

      tasks.push({
        id: `task-${operator.id}-multiday`,
        operatorId: operator.id,
        packageId,
        specificId,
        description: `${specificId} - ${packageId} (Multi-day)`,
        startTime,
        endTime,
        efficiency,
      })
    }
  })

  return { operators, packages, tasks }
}

/**
 * Generates sample data for the charts
 */
export function generateChartData(): ChartData {
  // Generate sample data for 50 generations
  const generations = 50

  // Helper function to generate a decreasing trend with some noise
  const generateDecreasingTrend = (start: number, end: number) => {
    const step = (start - end) / generations
    return Array.from({ length: generations }, (_, i) => {
      const base = start - step * i
      const noise = (Math.random() - 0.5) * step * 4
      return Math.max(end, base + noise)
    })
  }

  // Helper function to generate an increasing trend with some noise
  const generateIncreasingTrend = (start: number, end: number) => {
    const step = (end - start) / generations
    return Array.from({ length: generations }, (_, i) => {
      const base = start + step * i
      const noise = (Math.random() - 0.5) * step * 4
      return Math.min(end, base + noise)
    })
  }

  // Generate data for each chart
  const fitnessData = generateIncreasingTrend(0.5, 0.95)
  const operatorEfficiencyData = generateIncreasingTrend(70, 92).map((v) => v)
  const maxEndTimeData = generateDecreasingTrend(1800, 1200)
  const sumMinutesWorkedData = generateIncreasingTrend(5000, 7000)
  const sumCmaxOrderData = generateDecreasingTrend(2500, 1800)
  const leisureTimeData = generateDecreasingTrend(800, 200)

  return {
    fitnessData,
    operatorEfficiencyData,
    maxEndTimeData,
    sumMinutesWorkedData,
    sumCmaxOrderData,
    leisureTimeData,
  }
}
