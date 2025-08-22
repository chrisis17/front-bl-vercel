import type { Operator, Package, Task, ChartData } from "@/components/gantt-chart"

export interface ExecutionData {
  best_chromosome: {
    genes: Array<{
      id: string
      ticket: {
        id: string
        sewing_order: {
          id: string
          nettalco_style_id: string
          priority: number
          dispatch_date: string
          packages: string[]
        }
        package: {
          id: string
          number_garments: number
          sewing_order_id: string
          specifics: string[]
        }
        specific: {
          id: string
          description: string
          standard_time: number
          operators: string[]
        }
      }
      operator: {
        id: string
        name: string
        specifics: Record<string, number>
      }
    }>
    fitness: number
    dict_wrapper_gene: Record<string, { start_time: number; end_time: number }>
    dict_enlistment_times?: Record<string, { start_time: number; end_time: number }>
    operator_efficiency: number
    max_end_time: number
    sum_cmax_order: number
    sum_minutes_produced: number
    time_worked_on_first_day: number
    leisure_time_on_first_day: number
    weight_sum_minutes_produced_from_finished_packages: number
  }
  best_fitness_by_generation: number[]
  max_end_time_by_generation: number[]
  sum_minutes_produced_by_generation: number[]
  sum_cmax_order_by_generation: number[]
  leisure_time_on_first_day_by_generation: number[]
  operator_efficiency_by_generation: number[]
  weight_sum_minutes_produced_from_finished_packages: number[]
}

export async function loadExecutionData(url: string): Promise<ExecutionData | null> {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      console.error("Failed to load execution data:", response.statusText)
      return null
    }
    const data: ExecutionData = await response.json()
    const executionData = data.ejecucion
    // return await response.json()
    return executionData
  } catch (error) {
    console.error("Error loading execution data:", error)
    return null
  }
}

export function processExecutionData(data: ExecutionData): {
  operators: Operator[]
  packages: Package[]
  tasks: Task[]
  chartData: ChartData
} {
  // Extract unique operators
  const operatorsMap = new Map<string, Operator>()
  data.best_chromosome.genes.forEach((gene) => {
    if (!operatorsMap.has(gene.operator.id)) {
      operatorsMap.set(gene.operator.id, {
        id: gene.operator.id,
        name: gene.operator.name,
      })
    }
  })
  const operators = Array.from(operatorsMap.values())

  // Extract unique packages with colors
  const packagesMap = new Map<string, Package>()
  const colors = [
    "#2563eb",
    "#e74c3c",
    "#f1c40f",
    "#27ae60",
    "#16a085",
    "#2ecc71",
    "#3498db",
    "#e84393",
    "#9b59b6",
    "#8e44ad",
    "#2980b9",
    "#3498db",
    "#3498db",
    "#e84393",
    "#9b59b6",
    "#e67e22",
    "#000000",
    "#badc58",
    "#7ed6df",
    "#4b4b4b",
  ]

  let colorIndex = 0
  data.best_chromosome.genes.forEach((gene) => {
    const packageId = gene.ticket.package.id
    if (!packagesMap.has(packageId)) {
      packagesMap.set(packageId, {
        id: packageId,
        name: packageId,
        color: colors[colorIndex % colors.length],
      })
      colorIndex++
    }
  })
  const packages = Array.from(packagesMap.values())

  // Create tasks from genes
  const tasks: Task[] = data.best_chromosome.genes.map((gene) => {
    const geneId = gene.id
    const times = data.best_chromosome.dict_wrapper_gene[geneId]

    return {
      id: geneId,
      operatorId: gene.operator.id,
      packageId: gene.ticket.package.id,
      specificId: gene.ticket.specific.id,
      description: gene.ticket.specific.description,
      startTime: times.start_time,
      endTime: times.end_time,
      efficiency: gene.operator.specifics[gene.ticket.specific.id] || 0.8,
    }
  })

  // Add enlistment tasks if available
  if (data.best_chromosome.dict_enlistment_times) {
    Object.entries(data.best_chromosome.dict_enlistment_times).forEach(([geneId, times]) => {
      const originalGene = data.best_chromosome.genes.find((g) => g.id === geneId)
      if (originalGene) {
        tasks.push({
          id: `${geneId}-enlistment`,
          operatorId: originalGene.operator.id,
          packageId: originalGene.ticket.package.id,
          specificId: "Alistamiento",
          description: "Alistamiento",
          startTime: times.start_time,
          endTime: times.end_time,
          efficiency: 1.0,
        })
      }
    })
  }

  // Create chart data
  const chartData: ChartData = {
    fitnessData: data.best_fitness_by_generation,
    operatorEfficiencyData: data.operator_efficiency_by_generation.map((e) => e * 100), // Convert to percentage
    maxEndTimeData: data.max_end_time_by_generation,
    sumMinutesWorkedData: data.sum_minutes_produced_by_generation,
    sumCmaxOrderData: data.sum_cmax_order_by_generation,
    leisureTimeData: data.leisure_time_on_first_day_by_generation,
    weight_sum_minutes_produced_from_finished_packages: data.weight_sum_minutes_produced_from_finished_packages
  }

  return { operators, packages, tasks, chartData }
}
