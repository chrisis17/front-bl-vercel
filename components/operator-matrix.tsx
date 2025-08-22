"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, FileSpreadsheet } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { format, isWithinInterval } from "date-fns";
import { es } from "date-fns/locale";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import type { GanttTask } from "./gantt-chart";
import type { Operator } from "./gantt-chart";
import * as XLSX from "xlsx";

interface OperatorMatrixProps {
  tasks: GanttTask[];
  operators: Operator[];
}

interface SpecificSummary {
  id: string;
  description: string;
  time: number;
  percentage: number;
}

interface OperatorSummary {
  id: string;
  name: string;
  operations: number;
  totalTime: number;
  specifics: SpecificSummary[];
}

export default function OperatorMatrix({
  tasks,
  operators,
}: OperatorMatrixProps) {
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  // Filter tasks by date range if selected
  const filteredTasks = useMemo(() => {
    if (!dateRange || !dateRange.from) {
      return tasks;
    }

    const from = dateRange.from;
    const to = dateRange.to || dateRange.from;

    // Set time to start and end of day
    const fromDate = new Date(from);
    fromDate.setHours(0, 0, 0, 0);

    const toDate = new Date(to);
    toDate.setHours(23, 59, 59, 999);

    return tasks.filter((task) => {
      return (
        isWithinInterval(task.startDate, { start: fromDate, end: toDate }) ||
        isWithinInterval(task.endDate, { start: fromDate, end: toDate }) ||
        (task.startDate <= fromDate && task.endDate >= toDate)
      );
    });
  }, [tasks, dateRange]);

  // Calculate operator-specific matrix
  const operatorSummaries = useMemo(() => {
    const summaries: Record<string, OperatorSummary> = {};

    // Initialize summaries for all operators
    operators.forEach((operator) => {
      summaries[operator.id] = {
        id: operator.id,
        name: operator.name,
        operations: 0,
        totalTime: 0,
        specifics: [],
      };
    });

    // Group tasks by operator and specific
    const operatorSpecificTimes: Record<string, Record<string, number>> = {};

    filteredTasks.forEach((task) => {
      if (!operatorSpecificTimes[task.operatorId]) {
        operatorSpecificTimes[task.operatorId] = {};
      }

      if (!operatorSpecificTimes[task.operatorId][task.specificId]) {
        operatorSpecificTimes[task.operatorId][task.specificId] = 0;
      }

      operatorSpecificTimes[task.operatorId][task.specificId] += task.minTrab;

      // Update total time and operations count
      if (summaries[task.operatorId]) {
        summaries[task.operatorId].totalTime += task.minTrab;

        // Only count unique specifics
        if (
          !summaries[task.operatorId].specifics.some(
            (s) => s.id === task.specificId
          )
        ) {
          summaries[task.operatorId].operations += 1;
        }
      }
    });

    // Calculate percentages and create specific summaries
    Object.keys(operatorSpecificTimes).forEach((operatorId) => {
      if (!summaries[operatorId]) return;

      const specificTimes = operatorSpecificTimes[operatorId];
      const totalTime = summaries[operatorId].totalTime;

      summaries[operatorId].specifics = Object.keys(specificTimes).map(
        (specificId) => {
          const time = specificTimes[specificId];
          const percentage = totalTime > 0 ? (time / totalTime) * 100 : 0;

          return {
            id: specificId,
            description:
              filteredTasks.find((t) => t.specificId === specificId)
                ?.description || specificId,
            time,
            percentage,
          };
        }
      );

      // Sort specifics by time (descending)
      summaries[operatorId].specifics.sort((a, b) => b.time - a.time);
    });

    // Convert to array and sort by total time (descending)
    return Object.values(summaries)
      .filter((summary) => summary.totalTime > 0)
      .sort((a, b) => b.totalTime - a.totalTime);
  }, [filteredTasks, operators]);

  // Export data as Excel
  const exportExcel = () => {
    // Prepare data for export - only include specific fields without subtotals
    const data: any[] = [];

    operatorSummaries.forEach((operator) => {
      operator.specifics.forEach((specific) => {
        data.push({
          "Codigo Operador": operator.id,
          Operador: operator.name,
          Especifica: specific.id,
          Descripción: specific.description,
          "Tiempo (mins)": specific.time.toFixed(2),
          Porcentaje: specific.percentage.toFixed(2) + "%",
        });
      });
    });

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Set column widths
    const colWidths = [
      { wch: 15 }, // Codigo Operador
      { wch: 30 }, // Operador
      { wch: 15 }, // Especifica
      { wch: 30 }, // Descripción
      { wch: 15 }, // Tiempo (mins)
      { wch: 15 }, // Porcentaje
    ];
    worksheet["!cols"] = colWidths;

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Matriz Operador-Específica"
    );

    // Generate Excel file as array buffer
    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    // Create Blob from buffer
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    // Create download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "matriz_operador_especifica.xlsx";

    // Trigger download and cleanup
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border border-blue-200 dark:border-blue-900">
      <CardHeader className="bg-blue-50 dark:bg-blue-950 border-b border-blue-200 dark:border-blue-900">
        <div className="flex justify-between items-center">
          <CardTitle>Matriz Operador-Específica</CardTitle>
          <div className="flex gap-2">
            <Popover>
              {/* <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <Calendar className="h-4 w-4 mr-2" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "dd/MM/yyyy", { locale: es })} -{" "}
                        {format(dateRange.to, "dd/MM/yyyy", { locale: es })}
                      </>
                    ) : (
                      format(dateRange.from, "dd/MM/yyyy", { locale: es })
                    )
                  ) : (
                    "Filtrar por fecha"
                  )}
                </Button>
              </PopoverTrigger> */}
              <PopoverContent className="w-auto p-0" align="end">
                <CalendarComponent
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                  locale={es}
                />
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="sm" onClick={exportExcel}>
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Excel
            </Button>
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          Número de Operadores: {operatorSummaries.length}
          {dateRange?.from && (
            <span className="ml-2">
              • Período: {format(dateRange.from, "dd/MM/yyyy", { locale: es })}
              {dateRange.to &&
                dateRange.to.getTime() !== dateRange.from.getTime() &&
                ` - ${format(dateRange.to, "dd/MM/yyyy", { locale: es })}`}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-6">
          {operatorSummaries.map((operator) => (
            <div
              key={operator.id}
              className="border rounded-lg overflow-hidden"
            >
              <div className="bg-blue-50 dark:bg-blue-950 p-4">
                <div className="font-medium">ID: {operator.id}</div>
                <div className="text-lg font-bold">{operator.name}</div>
                <div className="flex justify-between mt-2">
                  <div>Operaciones: {operator.operations}</div>
                  <div>Tiempo Total: {operator.totalTime.toFixed(2)} mins</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0">
                {operator.specifics.map((specific) => (
                  <div key={specific.id} className="p-4 border-t border-r">
                    <div className="font-medium">Específica: {specific.id}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {specific.description}
                    </div>
                    <div className="mt-2">
                      <div className="flex justify-between items-center">
                        <div>Tiempo: {specific.time.toFixed(2)} mins</div>
                      </div>
                      <div className="mt-1 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                        <div
                          className="h-2.5 rounded-full"
                          style={{
                            width: `${specific.percentage}%`,
                            backgroundColor: "#22c55e",
                          }}
                        ></div>
                      </div>
                      <div className="text-right text-sm font-medium mt-1">
                        {specific.percentage.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
