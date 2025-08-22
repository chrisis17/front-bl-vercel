// This file contains functions to transform the JSON data from the format in the Python script
// to the format expected by the application

export function transformJsonData(jsonData: any) {
  // Create tables from the JSON data
  const tables = {
    bloques: transformBloques(jsonData.bloques),
    especificas: transformEspecificas(jsonData.especificas),
    estilos_cliente: transformEstilosCliente(jsonData.estilos_cliente),
    estilos_nettalco: transformEstilosNettalco(jsonData.estilos_nettalco),
    operadores: transformOperadores(jsonData.operadores),
    ordenes_costura: transformOrdenesCostura(jsonData.ordenes_costura),
    operador_especifica: transformOperadorEspecifica(jsonData.operador_especifica),
    tickets: transformTickets(jsonData),
  }

  // Extract errors from the JSON data
  const errors = extractErrors(jsonData.errores)

  return { tables, errors }
}

// Transform bloques data
function transformBloques(bloques: any[]) {
  if (!bloques || !Array.isArray(bloques)) return []

  return bloques.map((bloque) => ({
    id: bloque.id_bloque,
    description: bloque.description,
    active: bloque.activo,
  }))
}

// Transform especificas data
function transformEspecificas(especificas: any) {
  if (!especificas) return []

  return Object.entries(especificas).map(([id, data]: [string, any]) => ({
    id: id,
    name: data.descripcion,
    tiempo_estandar: data.tiempo_estandar,
    active: data.activo,
  }))
}

// Transform estilos_cliente data
function transformEstilosCliente(estilosCliente: any) {
  if (!estilosCliente) return []

  return Object.entries(estilosCliente).map(([id, data]: [string, any]) => ({
    id: id,
    active: data.activo,
  }))
}

// Transform estilos_nettalco data
function transformEstilosNettalco(estilosNettalco: any) {
  if (!estilosNettalco) return []

  return Object.entries(estilosNettalco).map(([id, data]: [string, any]) => ({
    id: id,
    id_estilo_cliente: data.id_estilo_cliente,
    id_tarifado: data.id_tarifado,
    active: data.activo,
  }))
}

// Transform operadores data
function transformOperadores(operadores: any) {
  if (!operadores) return []

  return Object.entries(operadores).map(([id, data]: [string, any]) => ({
    id: id,
    name: data.nombre,
    active: data.activo,
  }))
}

// Transform ordenes_costura data
function transformOrdenesCostura(ordenesCostura: any) {
  if (!ordenesCostura) return []

  return Object.entries(ordenesCostura).map(([id, data]: [string, any]) => ({
    id: id,
    id_estilo_nettalco: data.id_estilo_nettalco,
    fecha_despacho: data.fecha_despacho,
    prioridad: data.prioridad,
    active: data.activo,
  }))
}

// Transform operador_especifica data
function transformOperadorEspecifica(operadorEspecifica: any[]) {
  if (!operadorEspecifica || !Array.isArray(operadorEspecifica)) return []

  return operadorEspecifica.map((item) => ({
    id: `${item.id_operador}_${item.id_especifica}`,
    id_operador: item.id_operador,
    nombre: item.nombre,
    id_especifica: item.id_especifica,
    descripcion: item.descripcion,
    eficiencia: item.eficiencia,
    active: item.activo,
  }))
}

// Transform tickets data
function transformTickets(jsonData: any) {
  if (!jsonData.tickets || !Array.isArray(jsonData.tickets)) return []

  return jsonData.tickets.map((ticket) => ({
    id: `${ticket.ORDEN_COSTURA}_${ticket.PAQUETE}_${ticket.ESPECIFICA}`,
    orden_costura: ticket.ORDEN_COSTURA,
    paquete: ticket.PAQUETE,
    especifica: ticket.ESPECIFICA,
    descripcion: ticket.DESCRIPCION,
    estilo_nettalco: ticket.ESTILO_NETTALCO,
    estilo_cliente: ticket.ESTILO_CLIENTE,
    tarifado: ticket.TARIFADO,
    fecha_despacho: ticket.FECHA_DESPACHO,
    cantidad_prendas: ticket.CANTIDAD_PRENDAS,
    active: ticket.activo,
  }))
}

// Extract errors from the JSON data
function extractErrors(errores: any) {
  const errors = []

  // Process especificas_fuera_tarifado
  if (errores.especificas_fuera_tarifado && Array.isArray(errores.especificas_fuera_tarifado)) {
    errores.especificas_fuera_tarifado.forEach((error, index) => {
      errors.push({
        id: `tarifado_${index + 1}`,
        table: "especificas",
        recordId: error.id_especifica || 0,
        field: "tarifado",
        message: `Específica ${error.id_especifica} (${error.descripcion}) no está en el tarifado`,
        severity: "high",
        status: "unfixed",
      })
    })
  }

  // Process especificas_sin_operario
  if (errores.especificas_sin_operario && Array.isArray(errores.especificas_sin_operario)) {
    errores.especificas_sin_operario.forEach((error, index) => {
      errors.push({
        id: `operario_${index + 1}`,
        table: "especificas",
        recordId: error.ESPECÍFICA || 0,
        field: "operario",
        message: `Específica ${error.ESPECÍFICA} (${error.DESCRIPCIÓN}) no tiene operario asignado`,
        severity: "high",
        status: "unfixed",
      })
    })
  }

  return errors
}
