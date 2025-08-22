"use client"

import { useSearchParams } from "next/navigation"
import GanttChart from "@/components/gantt-chart"

export default function GanttChartPage() {
  const searchParams = useSearchParams()
  const id = searchParams.get("id") || ""

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950 text-black dark:text-white">
      <GanttChart id={id} />
    </main>
  )
}
