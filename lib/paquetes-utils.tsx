import { add } from "date-fns";

interface ExecutionResult {
  Descripcion: string;
  Eficiencia: string;
  EficienciaCotificada: number;
  Especifica: string;
  EstiloCliente: string;
  EstiloNettalco: string;
  Fin: string;
  Inicio: string;
  MinProd: number;
  MinTrab: number;
  Operador: string;
  OperadorID: string;
  OrdenCostura: string;
  Paquete: string;
  Ticket: string;
  TSTD: number;
  Orden: number;
  Tarifado: string;
}

interface PaqueteTerminado {
  paqueteId: string;
  tarifado: string;
  estiloNettalco: string;
  estiloCliente: string;
  numeroPrendas: number;
  ultimaEspecifica: string;
  fechaTerminado: string;
  horaTerminado: string;
}

// Función para detectar si es tiempo de Alistamiento
export const isAlistamiento = (item: ExecutionResult) => {
  return item.EstiloNettalco === "Alistamiento" || item.Ticket === "Alistamiento";
};

// Función compartida para calcular paquetes terminados con la nueva lógica
export const calcularPaquetesTerminados = (
  data: ExecutionResult[],
  additionalData: any,
  selectedDate: string,
  selectedEstilosNettalco: string[] = [],
): PaqueteTerminado[] => {
  if (!additionalData || !additionalData.paquetes) {
    return [];
  }

  console.log("=== INICIANDO CÁLCULO DE PAQUETES TERMINADOS (NUEVA LÓGICA REVISADA) ===");
  console.log("Fecha seleccionada:", selectedDate);
  console.log("Estilos Nettalco seleccionados:", selectedEstilosNettalco);

  // 1. Filtrar todas las ejecuciones que NO son Alistamiento.
  const dataSinAlistamiento = data.filter((item) => !isAlistamiento(item));
  console.log("Datos sin Alistamiento:", dataSinAlistamiento.length);

  // 2. Agrupar todas las ejecuciones por Paquete y encontrar el registro con el tiempo 'Fin' más reciente para cada paquete.
  // No filtramos por fecha aquí aún, para asegurarnos de encontrar el *último* 'Fin' global para cada paquete.
  const latestExecutionPerPaquete = new Map<string, ExecutionResult>();

  dataSinAlistamiento.forEach((item) => {
    const paqueteId = item.Paquete;
    const currentFinTime = new Date(item.Fin).getTime();

    if (
      !latestExecutionPerPaquete.has(paqueteId) ||
      currentFinTime > new Date(latestExecutionPerPaquete.get(paqueteId)!.Fin).getTime()
    ) {
      latestExecutionPerPaquete.set(paqueteId, item);
    }
  });

  const paquetesConUltimoFin = Array.from(latestExecutionPerPaquete.values());
  console.log("Paquetes únicos con su última ejecución (basado en el Fin general):", paquetesConUltimoFin.length);
  console.log("paquetes con último 'Fin':", paquetesConUltimoFin );

  // 3. Ahora, de estos paquetes con su último 'Fin', filtraremos aquellos cuyo 'Fin' cayó en la `selectedDate`.
  // Esto define qué paquetes "terminaron" ese día según la nueva lógica.
  let paquetesTerminadosDelDia = paquetesConUltimoFin.filter((item) => {
    const itemDate = new Date(item.Fin).toISOString().split("T")[0];
    return itemDate === selectedDate;
  });

  console.log("Paquetes considerados 'terminados' en la fecha seleccionada:", paquetesTerminadosDelDia.length);
  console.log("Paquetes terminados del día:", paquetesTerminadosDelDia);

  // 4. Aplicar filtro por estilos Nettalco seleccionados si existen.
  if (selectedEstilosNettalco.length > 0) {
    paquetesTerminadosDelDia = paquetesTerminadosDelDia.filter((item) =>
      selectedEstilosNettalco.includes(item.EstiloNettalco),
    );
    console.log("Paquetes terminados después de filtrar por Estilo Nettalco:", paquetesTerminadosDelDia.length);
  } else {
    console.log("No hay estilos Nettalco seleccionados, incluyendo todos los estilos para la fecha.");
  }


  // 5. Construir el array final de PaqueteTerminado.
  const paquetesTerminadosArray: PaqueteTerminado[] = [];

  paquetesTerminadosDelDia.forEach((item) => {
    const paqueteId = item.Paquete;

    // Encontrar la información del paquete en additionalData.paquetes para obtener numero_prendas.
    const paqueteData = Object.values(additionalData.paquetes).find(
      (p: any) => p.id_paquete === paqueteId && p.activo,
    );

    if (!paqueteData) {
      console.log(`Advertencia: No se encontró data adicional activa para el paquete ${paqueteId}. Se omitirá.`);
      return;
    }

    const horaTerminado = new Date(item.Fin).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    const fechaTerminado = new Date(item.Fin).toISOString().split("T")[0];

    paquetesTerminadosArray.push({
      paqueteId: item.Paquete,
      tarifado: item.Tarifado,
      estiloNettalco: item.EstiloNettalco,
      estiloCliente: item.EstiloCliente,
      numeroPrendas: paqueteData.numero_prendas || 0,
      ultimaEspecifica: item.Especifica, // La específica de la ejecución con el 'Fin' más reciente.
      fechaTerminado: fechaTerminado,
      horaTerminado: horaTerminado,
    });
  });

  // Ordenar por hora de terminado para presentación.
  paquetesTerminadosArray.sort((a, b) => {
    const timeA = a.horaTerminado.split(":").map(Number);
    const timeB = b.horaTerminado.split(":").map(Number);
    return timeA[0] * 60 + timeA[1] - (timeB[0] * 60 + timeB[1]);
  });

  console.log(`\n=== RESUMEN FINAL PAQUETES TERMINADOS (NUEVA LÓGICA REVISADA) ===`);
  console.log(`TOTAL PAQUETES TERMINADOS: ${paquetesTerminadosArray.length}`);
  console.log("=== FIN CÁLCULO PAQUETES TERMINADOS (NUEVA LÓGICA REVISADA) ===\n");

  return paquetesTerminadosArray;
};

// Función para calcular solo el total de prendas (para producción meta)
export const calcularProduccionMeta = (
  data: ExecutionResult[],
  additionalData: any,
  selectedDate: string,
  selectedEstilosNettalco: string[] = [],
): number => {
  const paquetesTerminados = calcularPaquetesTerminados(data, additionalData, selectedDate, selectedEstilosNettalco);
  return paquetesTerminados.reduce((sum, paquete) => sum + paquete.numeroPrendas, 0);
};

// Nueva función para calcular eficiencia de salida
export const calcularEficienciaSalida = (
  data: ExecutionResult[],
  additionalData: any,
  selectedDate: string,
  numeroOperarios: number,
  selectedEstilosNettalco: string[] = [],
): number => {
  const paquetesTerminados = calcularPaquetesTerminados(data, additionalData, selectedDate, selectedEstilosNettalco);
  const paquetesTerminadosIds = new Set(paquetesTerminados.map((p) => p.paqueteId));
  const minutosProducidos = data
    .filter((item) => paquetesTerminadosIds.has(item.Paquete))
    .reduce((sum, item) => sum + (item.MinProd || 0), 0);
  const numeroOperariosCalculado = Object.keys(additionalData.operadores).length;
  const minutosProducidosPorOperario = (minutosProducidos / (600 * numeroOperariosCalculado)) * 100;

  return minutosProducidosPorOperario;
  console.log("=== FIN CÁLCULO DE EFICIENCIA DE SALIDA ===\n");

  
};

// Nueva función para calcular eficiencia de salida
export const calcularEficienciaSalidaCorrecta = (
  produccionMeta: number,
  numeroOperarios: number,
  tsd_100: number
): number => {
  const salida = produccionMeta * tsd_100;
  const eficienciaSalida = (salida / (600 * numeroOperarios)) * 100;

  return eficienciaSalida;
  console.log("=== FIN CÁLCULO DE EFICIENCIA DE SALIDA ===\n");
  
};