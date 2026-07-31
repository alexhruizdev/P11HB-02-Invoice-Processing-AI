from database import execute_query
from datetime import datetime, date

# ---------- DASHBOARD GENERAL ----------
def get_dashboard_kpis():
    """Retorna KPIs principales del dashboard."""
    query = """
    SELECT
        COUNT(*) AS total_facturas,
        COALESCE(SUM(total), 0) AS monto_total,
        COUNT(*) FILTER (WHERE estado = 'PENDIENTE') AS pendientes,
        COUNT(*) FILTER (WHERE estado = 'VENCIDA' OR (fecha_vencimiento < CURRENT_DATE AND estado != 'PAGADA')) AS vencidas,
        COALESCE(SUM(total) FILTER (WHERE estado = 'APROBADA'), 0) AS monto_aprobado,
        COALESCE(SUM(total) FILTER (WHERE estado = 'PAGADA'), 0) AS monto_pagado
    FROM invoices;
    """
    return execute_query(query, fetch_one=True)

def get_monthly_trend(months=6):
    """Retorna el total de facturas y montos por mes (últimos N meses)."""
    query = """
    SELECT
        TO_CHAR(DATE_TRUNC('month', fecha_emision), 'YYYY-MM') AS mes,
        COUNT(*) AS cantidad,
        COALESCE(SUM(total), 0) AS monto
    FROM invoices
    WHERE fecha_emision >= CURRENT_DATE - INTERVAL '%s months'
    GROUP BY DATE_TRUNC('month', fecha_emision)
    ORDER BY mes ASC;
    """
    return execute_query(query, (months,), fetch_all=True)

def get_invoices_by_supplier():
    """Retorna el monto total por proveedor (top 5)."""
    query = """
    SELECT
        s.nombre AS proveedor,
        COALESCE(SUM(i.total), 0) AS monto_total,
        COUNT(i.invoice_id) AS facturas
    FROM suppliers s
    LEFT JOIN invoices i ON s.supplier_id = i.supplier_id
    GROUP BY s.supplier_id
    ORDER BY monto_total DESC
    LIMIT 5;
    """
    return execute_query(query, fetch_all=True)

def get_invoices_by_status():
    """Retorna conteo de facturas por estado."""
    query = """
    SELECT
        estado,
        COUNT(*) AS cantidad,
        COALESCE(SUM(total), 0) AS monto
    FROM invoices
    GROUP BY estado
    ORDER BY estado;
    """
    return execute_query(query, fetch_all=True)

def get_invoices_by_category():
    """Retorna conteo de facturas por categoría."""
    query = """
    SELECT
        categoria,
        COUNT(*) AS cantidad,
        COALESCE(SUM(total), 0) AS monto
    FROM invoices
    GROUP BY categoria
    ORDER BY categoria;
    """
    return execute_query(query, fetch_all=True)

# ---------- LISTADO DE FACTURAS (con paginación y filtros) ----------
def get_invoices(page=1, per_page=5, estado=None, supplier_id=None):
    """
    Retorna lista paginada de facturas con nombre de proveedor y días al vencimiento.
    """
    offset = (page - 1) * per_page
    where_clauses = []
    params = []
    
    if estado:
        where_clauses.append("i.estado = %s")
        params.append(estado)
    if supplier_id:
        where_clauses.append("i.supplier_id = %s")
        params.append(supplier_id)
    
    where_sql = " AND ".join(where_clauses)
    if where_sql:
        where_sql = "WHERE " + where_sql
    
    query = f"""
    SELECT
        i.invoice_id,
        i.numero_factura,
        i.fecha_emision,
        i.fecha_vencimiento,
        i.total,
        i.estado,
        i.categoria,
        s.nombre AS supplier_name,
        (i.fecha_vencimiento - CURRENT_DATE) AS dias_vencimiento
    FROM invoices i
    JOIN suppliers s ON i.supplier_id = s.supplier_id
    {where_sql}
    ORDER BY i.fecha_emision DESC
    LIMIT %s OFFSET %s;
    """
    params.extend([per_page, offset])
    return execute_query(query, tuple(params), fetch_all=True)

def get_invoices_count(estado=None, supplier_id=None):
    """Retorna el conteo total de facturas (para paginación)."""
    where_clauses = []
    params = []
    if estado:
        where_clauses.append("estado = %s")
        params.append(estado)
    if supplier_id:
        where_clauses.append("supplier_id = %s")
        params.append(supplier_id)
    
    where_sql = " AND ".join(where_clauses)
    if where_sql:
        where_sql = "WHERE " + where_sql
    
    query = f"SELECT COUNT(*) AS total FROM invoices {where_sql};"
    result = execute_query(query, tuple(params), fetch_one=True)
    return result['total'] if result else 0

# ---------- DETALLE DE FACTURA ----------
def get_invoice_detail(invoice_id):
    """Retorna todos los datos de una factura incluyendo proveedor, líneas y validaciones."""
    query = """
    SELECT
        i.invoice_id,
        i.numero_factura,
        i.fecha_emision,
        i.fecha_vencimiento,
        i.fecha_recepcion,
        i.subtotal,
        i.impuestos,
        i.total,
        i.moneda,
        i.estado,
        i.categoria,
        i.descripcion,
        i.observaciones_ia,
        i.archivo_origen,
        s.supplier_id,
        s.nombre AS supplier_name,
        s.nit,
        s.email,
        s.telefono,
        s.direccion
    FROM invoices i
    JOIN suppliers s ON i.supplier_id = s.supplier_id
    WHERE i.invoice_id = %s;
    """
    return execute_query(query, (invoice_id,), fetch_one=True)

def get_invoice_line_items(invoice_id):
    """Retorna todas las líneas de detalle de una factura."""
    query = """
    SELECT
        line_id,
        descripcion,
        cantidad,
        precio_unitario,
        subtotal
    FROM invoice_line_items
    WHERE invoice_id = %s
    ORDER BY line_id;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)

def get_invoice_validations(invoice_id):
    """Retorna todas las validaciones IA de una factura."""
    query = """
    SELECT
        validation_id,
        tipo,
        resultado,
        mensaje,
        created_at
    FROM invoice_validations
    WHERE invoice_id = %s
    ORDER BY validation_id;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)

# ---------- PROVEEDORES ----------
def get_suppliers_with_stats():
    """Retorna lista de proveedores con estadísticas (número facturas y monto total)."""
    query = """
    SELECT
        s.supplier_id,
        s.nombre,
        s.nit,
        s.email,
        s.telefono,
        s.categoria,
        s.estado,
        COUNT(i.invoice_id) AS total_facturas,
        COALESCE(SUM(i.total), 0) AS monto_total
    FROM suppliers s
    LEFT JOIN invoices i ON s.supplier_id = i.supplier_id
    GROUP BY s.supplier_id
    ORDER BY s.nombre;
    """
    return execute_query(query, fetch_all=True)

def get_supplier_detail(supplier_id):
    """Retorna detalle de un proveedor y su historial de facturas."""
    # Datos del proveedor
    query_supplier = """
    SELECT
        supplier_id,
        nombre,
        nit,
        email,
        telefono,
        direccion,
        categoria,
        estado,
        created_at
    FROM suppliers
    WHERE supplier_id = %s;
    """
    supplier = execute_query(query_supplier, (supplier_id,), fetch_one=True)
    if not supplier:
        return None
    
    # Historial de facturas del proveedor (sin líneas, solo resumen)
    query_invoices = """
    SELECT
        invoice_id,
        numero_factura,
        fecha_emision,
        fecha_vencimiento,
        total,
        estado,
        categoria,
        (fecha_vencimiento - CURRENT_DATE) AS dias_vencimiento
    FROM invoices
    WHERE supplier_id = %s
    ORDER BY fecha_emision DESC;
    """
    invoices = execute_query(query_invoices, (supplier_id,), fetch_all=True)
    supplier['invoices'] = invoices
    return supplier

# ---------- DASHBOARD DE VENTAS (CLIENTES) ----------
def get_sales_dashboard_kpis():
    query = """
    SELECT
        COUNT(*) AS total_facturas,
        COALESCE(SUM(total), 0) AS monto_total,
        COUNT(*) FILTER (WHERE estado = 'PENDIENTE') AS pendientes,
        COUNT(*) FILTER (WHERE estado = 'VENCIDA' OR (fecha_vencimiento < CURRENT_DATE AND estado != 'PAGADA')) AS vencidas,
        COALESCE(SUM(total) FILTER (WHERE estado = 'PAGADA'), 0) AS monto_cobrado
    FROM sales_invoices;
    """
    return execute_query(query, fetch_one=True)

def get_sales_monthly_trend(months=6):
    query = """
    SELECT
        TO_CHAR(DATE_TRUNC('month', fecha_emision), 'YYYY-MM') AS mes,
        COUNT(*) AS cantidad,
        COALESCE(SUM(total), 0) AS monto
    FROM sales_invoices
    WHERE fecha_emision >= CURRENT_DATE - INTERVAL '%s months'
    GROUP BY DATE_TRUNC('month', fecha_emision)
    ORDER BY mes ASC;
    """
    return execute_query(query, (months,), fetch_all=True)

def get_sales_invoices_by_customer():
    query = """
    SELECT
        c.nombre AS cliente,
        COALESCE(SUM(si.total), 0) AS monto_total,
        COUNT(si.invoice_id) AS facturas
    FROM customers c
    LEFT JOIN sales_invoices si ON c.customer_id = si.customer_id
    GROUP BY c.customer_id
    ORDER BY monto_total DESC
    LIMIT 5;
    """
    return execute_query(query, fetch_all=True)

def get_sales_invoices_by_status():
    query = """
    SELECT estado, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS monto
    FROM sales_invoices GROUP BY estado ORDER BY estado;
    """
    return execute_query(query, fetch_all=True)

def get_sales_invoices_by_category():
    query = """
    SELECT categoria, COUNT(*) AS cantidad, COALESCE(SUM(total), 0) AS monto
    FROM sales_invoices GROUP BY categoria ORDER BY categoria;
    """
    return execute_query(query, fetch_all=True)

def get_sales_invoices(page=1, per_page=5, estado=None, customer_id=None):
    offset = (page - 1) * per_page
    where_clauses = []
    params = []

    if estado:
        where_clauses.append("si.estado = %s")
        params.append(estado)
    if customer_id:
        where_clauses.append("si.customer_id = %s")
        params.append(customer_id)

    where_sql = " AND ".join(where_clauses)
    if where_sql:
        where_sql = "WHERE " + where_sql

    query = f"""
    SELECT
        si.invoice_id,
        si.numero_factura,
        si.fecha_emision,
        si.fecha_vencimiento,
        si.total,
        si.estado,
        si.categoria,
        c.nombre AS customer_name,
        (si.fecha_vencimiento - CURRENT_DATE) AS dias_vencimiento
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.customer_id
    {where_sql}
    ORDER BY si.fecha_emision DESC
    LIMIT %s OFFSET %s;
    """
    params.extend([per_page, offset])
    return execute_query(query, tuple(params), fetch_all=True)

def get_sales_invoices_count(estado=None, customer_id=None):
    where_clauses = []
    params = []
    if estado:
        where_clauses.append("estado = %s")
        params.append(estado)
    if customer_id:
        where_clauses.append("customer_id = %s")
        params.append(customer_id)

    where_sql = " AND ".join(where_clauses)
    if where_sql:
        where_sql = "WHERE " + where_sql

    query = f"SELECT COUNT(*) AS total FROM sales_invoices {where_sql};"
    result = execute_query(query, tuple(params), fetch_one=True)
    return result['total'] if result else 0

def get_sales_invoice_detail(invoice_id):
    query = """
    SELECT
        si.invoice_id,
        si.numero_factura,
        si.fecha_emision,
        si.fecha_vencimiento,
        si.fecha_recepcion,
        si.subtotal,
        si.impuestos,
        si.total,
        si.moneda,
        si.estado,
        si.categoria,
        si.descripcion,
        si.observaciones_ia,
        si.archivo_origen,
        c.customer_id,
        c.nombre AS customer_name,
        c.nit,
        c.email,
        c.telefono,
        c.direccion
    FROM sales_invoices si
    JOIN customers c ON si.customer_id = c.customer_id
    WHERE si.invoice_id = %s;
    """
    return execute_query(query, (invoice_id,), fetch_one=True)

def get_sales_invoice_line_items(invoice_id):
    query = """
    SELECT line_id, descripcion, cantidad, precio_unitario, subtotal
    FROM sales_invoice_line_items
    WHERE invoice_id = %s
    ORDER BY line_id;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)

def get_sales_invoice_validations(invoice_id):
    query = """
    SELECT validation_id, tipo, resultado, mensaje, created_at
    FROM invoice_validations
    WHERE invoice_id = %s
    ORDER BY validation_id;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)

# ---------- CLIENTES ----------
def get_customers_with_stats():
    query = """
    SELECT
        c.customer_id,
        c.nombre,
        c.nit,
        c.email,
        c.telefono,
        c.categoria,
        c.estado,
        COUNT(si.invoice_id) AS total_facturas,
        COALESCE(SUM(si.total), 0) AS monto_total
    FROM customers c
    LEFT JOIN sales_invoices si ON c.customer_id = si.customer_id
    GROUP BY c.customer_id
    ORDER BY c.nombre;
    """
    return execute_query(query, fetch_all=True)

def get_customer_detail(customer_id):
    query_customer = """
    SELECT customer_id, nombre, nit, email, telefono, direccion, categoria, estado, created_at
    FROM customers
    WHERE customer_id = %s;
    """
    customer = execute_query(query_customer, (customer_id,), fetch_one=True)
    if not customer:
        return None

    query_invoices = """
    SELECT
        si.invoice_id, si.numero_factura, si.fecha_emision, si.fecha_vencimiento,
        si.total, si.estado, si.categoria,
        (si.fecha_vencimiento - CURRENT_DATE) AS dias_vencimiento,
        sp.fecha_pago
    FROM sales_invoices si
    LEFT JOIN sales_payments sp ON sp.invoice_id = si.invoice_id
    WHERE si.customer_id = %s
    ORDER BY si.fecha_emision DESC;
    """
    invoices = execute_query(query_invoices, (customer_id,), fetch_all=True)
    customer['invoices'] = invoices
    return customer

# ---------- DASHBOARD COMBINADO (AP + AR) ----------
def get_combined_dashboard_kpis():
    ap = get_dashboard_kpis()
    ar = get_sales_dashboard_kpis()
    return {
        "ap": ap,
        "ar": ar,
        "flujo_neto": float(ar["monto_cobrado"]) - float(ap["monto_pagado"])
    }

# ---------- PAGOS ----------
def get_invoice_payments(invoice_id):
    """Retorna todos los pagos registrados de una factura de proveedor."""
    query = """
    SELECT payment_id, fecha_pago, monto, metodo, referencia, estado
    FROM payments
    WHERE invoice_id = %s
    ORDER BY fecha_pago;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)

def get_sales_invoice_payments(invoice_id):
    """Retorna todos los pagos registrados de una factura de venta."""
    query = """
    SELECT payment_id, fecha_pago, monto, metodo, referencia, estado
    FROM sales_payments
    WHERE invoice_id = %s
    ORDER BY fecha_pago;
    """
    return execute_query(query, (invoice_id,), fetch_all=True)