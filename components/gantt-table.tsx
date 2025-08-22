"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { GanttTask } from "./gantt-chart";
import * as XLSX from "xlsx";

interface GanttTableProps {
  tasks: GanttTask[];
}

export default function GanttTable({ tasks }: GanttTableProps) {
  const [searchTerm, setSearchTerm] = useState("");

  // Filter tasks based on search term
  const filteredTasks = tasks.filter((task) => {
    const searchString = searchTerm.toLowerCase();
    return (
      task.operator.toLowerCase().includes(searchString) ||
      task.packageId.toLowerCase().includes(searchString) ||
      task.specificId.toLowerCase().includes(searchString) ||
      task.description.toLowerCase().includes(searchString) ||
      task.operatorId.toLowerCase().includes(searchString)
    );
  });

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
      .replace(/\//g, "-");
  };

  // Export data as CSV
  const exportCSV = () => {
    const headers =
      "OC,Paquete,Especifica,Descripcion,Codigo Operador,Operador,Inicio,Fin,MinProd,MinTrab,Eficiencia\n";
    const rows = tasks
      .map((task) => {
        return `"","${task.packageId}","${task.specificId}","${
          task.description
        }","${task.operatorId}","${task.operator}","${formatDate(
          task.startDate
        )}","${formatDate(task.endDate)}",${task.minProd.toFixed(
          2
        )},${task.minTrab.toFixed(2)},${(task.efficiency * 100).toFixed(2)}%`;
      })
      .join("\n");

    const csvContent = `data:text/csv;charset=utf-8,${headers}${rows}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "gantt_chart_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export data as Excel
  const exportExcel = () => {
    // Create worksheet from data
    const worksheet = XLSX.utils.json_to_sheet(
      tasks.map((task) => ({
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
      }))
    );

    // Create workbook
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Gantt Chart Data");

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
    link.download = "gantt_chart_data.xlsx";

    // Trigger download and cleanup
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border border-blue-200 dark:border-blue-900">
      <CardHeader className="bg-blue-50 dark:bg-blue-950 border-b border-blue-200 dark:border-blue-900">
        <div className="flex flex-row items-center justify-between">
          <CardTitle>Tabla de Datos</CardTitle>
          <div className="flex gap-2">
            <Input
              placeholder="Buscar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64"
            />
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
      </CardHeader>
      <CardContent className="p-0">
        <div className="rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-blue-50 dark:bg-blue-950">
                <TableHead>OC</TableHead>
                <TableHead>Paquete</TableHead>
                <TableHead>Específica</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead>Código Operador</TableHead>
                <TableHead>Operador</TableHead>
                <TableHead>Inicio</TableHead>
                <TableHead>Fin</TableHead>
                <TableHead>Min. Prod</TableHead>
                <TableHead>Min. Trab</TableHead>
                <TableHead>Eficiencia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTasks.map((task) => (
                <TableRow
                  key={task.id}
                  style={{ backgroundColor: `${task.color}10` }}
                >
                  <TableCell></TableCell>
                  <TableCell>{task.packageId}</TableCell>
                  <TableCell>{task.specificId}</TableCell>
                  <TableCell>{task.description}</TableCell>
                  <TableCell>{task.operatorId}</TableCell>
                  <TableCell>{task.operator}</TableCell>
                  <TableCell>{formatDate(task.startDate)}</TableCell>
                  <TableCell>{formatDate(task.endDate)}</TableCell>
                  <TableCell>{task.minProd.toFixed(2)}</TableCell>
                  <TableCell>{task.minTrab.toFixed(2)}</TableCell>
                  <TableCell>{(task.efficiency * 100).toFixed(2)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
