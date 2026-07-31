import requests
import json
from services import sql_service as sql
from datetime import date, timedelta

OLLAMA_URL = "http://localhost:11434/api/generate"

def get_global_context():
    """Construye el contexto para CHAT-G (global, AP + AR combinado)."""
    ap_kpis = sql.get_dashboard_kpis()
    ar_kpis = sql.get_sales_dashboard_kpis()

    if not ap_kpis and not ar_kpis:
        return "No hay facturas en el sistema aún."

    ap_total = ap_kpis.get('total_facturas', 0) if ap_kpis else 0
    ap_monto_total = ap_kpis.get('monto_total', 0) if ap_kpis else 0
    ap_pendientes = ap_kpis.get('pendientes', 0) if ap_kpis else 0
    ap_vencidas = ap_kpis.get('vencidas', 0) if ap_kpis else 0
    ap_monto_aprobado = ap_kpis.get('monto_aprobado', 0) if ap_kpis else 0
    ap_monto_pagado = ap_kpis.get('monto_pagado', 0) if ap_kpis else 0

    ar_total = ar_kpis.get('total_facturas', 0) if ar_kpis else 0
    ar_monto_total = ar_kpis.get('monto_total', 0) if ar_kpis else 0
    ar_pendientes = ar_kpis.get('pendientes', 0) if ar_kpis else 0
    ar_vencidas = ar_kpis.get('vencidas', 0) if ar_kpis else 0
    ar_monto_cobrado = ar_kpis.get('monto_cobrado', 0) if ar_kpis else 0

    flujo_neto = float(ar_monto_cobrado) - float(ap_monto_pagado)

    # Monto pendiente real en pesos (no inferido por el LLM)
    monto_pendiente_ap_query = """
    SELECT COALESCE(SUM(total), 0) AS monto
    FROM invoices
    WHERE estado NOT IN ('PAGADA', 'RECHAZADA');
    """
    monto_pendiente_ap = sql.execute_query(monto_pendiente_ap_query, fetch_one=True)
    monto_pendiente_ap = monto_pendiente_ap['monto'] if monto_pendiente_ap else 0

    monto_pendiente_ar_query = """
    SELECT COALESCE(SUM(total), 0) AS monto
    FROM sales_invoices
    WHERE estado != 'PAGADA';
    """
    monto_pendiente_ar = sql.execute_query(monto_pendiente_ar_query, fetch_one=True)
    monto_pendiente_ar = monto_pendiente_ar['monto'] if monto_pendiente_ar else 0

    # Top 5 proveedores
    suppliers = sql.get_invoices_by_supplier()
    top_suppliers = "\n".join([f"- {s['proveedor']}: ${s['monto_total']:,.0f} ({s['facturas']} facturas)" for s in suppliers]) if suppliers else "Ninguno"

    # Top 5 clientes
    customers = sql.get_sales_invoices_by_customer()
    top_customers = "\n".join([f"- {c['cliente']}: ${c['monto_total']:,.0f} ({c['facturas']} facturas)" for c in customers]) if customers else "Ninguno"

    # Facturas de proveedor próximas a vencer (≤ 7 días)
    upcoming_ap_query = """
    SELECT numero_factura, fecha_vencimiento, total
    FROM invoices
    WHERE fecha_vencimiento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
    AND estado NOT IN ('PAGADA', 'RECHAZADA')
    ORDER BY fecha_vencimiento;
    """
    upcoming_ap = sql.execute_query(upcoming_ap_query, fetch_all=True)
    upcoming_ap_text = "\n".join([f"- {i['numero_factura']} vence el {i['fecha_vencimiento']} por ${i['total']:,.0f}" for i in upcoming_ap]) if upcoming_ap else "Ninguna"

    # Facturas de venta próximas a vencer (≤ 7 días)
    upcoming_ar_query = """
    SELECT numero_factura, fecha_vencimiento, total
    FROM sales_invoices
    WHERE fecha_vencimiento BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
    AND estado NOT IN ('PAGADA', 'VENCIDA')
    ORDER BY fecha_vencimiento;
    """
    upcoming_ar = sql.execute_query(upcoming_ar_query, fetch_all=True)
    upcoming_ar_text = "\n".join([f"- {i['numero_factura']} vence el {i['fecha_vencimiento']} por ${i['total']:,.0f}" for i in upcoming_ar]) if upcoming_ar else "Ninguna"

    # Facturas de proveedor vencidas con mora
    overdue_ap_query = """
    SELECT numero_factura, fecha_vencimiento, total, (CURRENT_DATE - fecha_vencimiento) AS dias_mora
    FROM invoices
    WHERE fecha_vencimiento < CURRENT_DATE AND estado NOT IN ('PAGADA', 'RECHAZADA')
    ORDER BY fecha_vencimiento;
    """
    overdue_ap = sql.execute_query(overdue_ap_query, fetch_all=True)
    overdue_ap_text = "\n".join([f"- {i['numero_factura']} vencida hace {i['dias_mora']} días por ${i['total']:,.0f}" for i in overdue_ap]) if overdue_ap else "Ninguna"

    # Facturas de venta vencidas con mora
    overdue_ar_query = """
    SELECT numero_factura, fecha_vencimiento, total, (CURRENT_DATE - fecha_vencimiento) AS dias_mora
    FROM sales_invoices
    WHERE fecha_vencimiento < CURRENT_DATE AND estado NOT IN ('PAGADA')
    ORDER BY fecha_vencimiento;
    """
    overdue_ar = sql.execute_query(overdue_ar_query, fetch_all=True)
    overdue_ar_text = "\n".join([f"- {i['numero_factura']} vencida hace {i['dias_mora']} días por ${i['total']:,.0f}" for i in overdue_ar]) if overdue_ar else "Ninguna"

    context = f"""
Resumen combinado Cuentas por Pagar (AP) y Cuentas por Cobrar (AR) — P11HB-02:

--- CUENTAS POR PAGAR (Proveedores) ---
- Total facturas: {ap_total}
- Monto total facturado: ${ap_monto_total:,.0f}
- Monto YA PAGADO: ${ap_monto_pagado:,.0f}
- Monto PENDIENTE por pagar (ya calculado, no restar de nuevo): ${monto_pendiente_ap:,.0f}
- Cantidad pendientes: {ap_pendientes}
- Vencidas: {ap_vencidas}
- Monto aprobado: ${ap_monto_aprobado:,.0f}

Top 5 proveedores por monto:
{top_suppliers}

Facturas de proveedor próximas a vencer (≤ 7 días):
{upcoming_ap_text}

Facturas de proveedor vencidas con mora:
{overdue_ap_text}

--- CUENTAS POR COBRAR (Clientes) ---
- Total facturas: {ar_total}
- Monto total facturado: ${ar_monto_total:,.0f}
- Monto YA COBRADO: ${ar_monto_cobrado:,.0f}
- Monto PENDIENTE por cobrar (ya calculado, no restar de nuevo): ${monto_pendiente_ar:,.0f}
- Cantidad pendientes: {ar_pendientes}
- Vencidas: {ar_vencidas}

Top 5 clientes por monto:
{top_customers}

Facturas de cliente próximas a vencer (≤ 7 días):
{upcoming_ar_text}

Facturas de cliente vencidas con mora:
{overdue_ar_text}

--- FLUJO NETO ---
Flujo neto (cobrado - pagado): ${flujo_neto:,.0f}
"""
    return context

def get_invoice_context(invoice_id):
    """Construye el contexto para CHAT-R (factura de proveedor, AP)."""
    invoice = sql.get_invoice_detail(invoice_id)
    if not invoice:
        return None

    lines = sql.get_invoice_line_items(invoice_id)
    validations = sql.get_invoice_validations(invoice_id)
    payments = sql.get_invoice_payments(invoice_id)

    lines_text = "\n".join([f"- {l['descripcion']}: {l['cantidad']} x ${l['precio_unitario']:,.0f} = ${l['subtotal']:,.0f}" for l in lines]) if lines else "Sin líneas"
    validations_text = "\n".join([f"- {v['tipo']}: {v['resultado']} - {v['mensaje']}" for v in validations]) if validations else "Sin validaciones"
    payments_text = "\n".join([f"- {p['fecha_pago']}: ${p['monto']:,.0f} ({p['metodo']})" for p in payments]) if payments else "Sin pagos registrados"

    context = f"""
Detalle de Factura de Proveedor (AP) ID {invoice_id}:
- Proveedor: {invoice['supplier_name']} (NIT: {invoice['nit']})
- Número: {invoice['numero_factura']}
- Emisión: {invoice['fecha_emision']}
- Vencimiento: {invoice['fecha_vencimiento']}
- Subtotal: ${invoice['subtotal']:,.0f}
- Impuestos: ${invoice['impuestos']:,.0f}
- Total: ${invoice['total']:,.0f}
- Estado: {invoice['estado']}
- Categoría: {invoice['categoria']}
- Observaciones IA: {invoice['observaciones_ia'] or 'Ninguna'}

Líneas de detalle:
{lines_text}

Validaciones IA:
{validations_text}

Historial de pagos:
{payments_text}
"""
    return context

def get_sales_invoice_context(invoice_id):
    """Construye el contexto para CHAT-R (factura de venta, AR)."""
    invoice = sql.get_sales_invoice_detail(invoice_id)
    if not invoice:
        return None

    lines = sql.get_sales_invoice_line_items(invoice_id)
    validations = sql.get_sales_invoice_validations(invoice_id)
    payments = sql.get_sales_invoice_payments(invoice_id)

    lines_text = "\n".join([f"- {l['descripcion']}: {l['cantidad']} x ${l['precio_unitario']:,.0f} = ${l['subtotal']:,.0f}" for l in lines]) if lines else "Sin líneas"
    validations_text = "\n".join([f"- {v['tipo']}: {v['resultado']} - {v['mensaje']}" for v in validations]) if validations else "Sin validaciones"
    payments_text = "\n".join([f"- {p['fecha_pago']}: ${p['monto']:,.0f} ({p['metodo']})" for p in payments]) if payments else "Sin pagos registrados"

    context = f"""
Detalle de Factura de Venta (AR) ID {invoice_id}:
- Cliente: {invoice['customer_name']} (NIT: {invoice['nit']})
- Número: {invoice['numero_factura']}
- Emisión: {invoice['fecha_emision']}
- Vencimiento: {invoice['fecha_vencimiento']}
- Subtotal: ${invoice['subtotal']:,.0f}
- Impuestos: ${invoice['impuestos']:,.0f}
- Total: ${invoice['total']:,.0f}
- Estado: {invoice['estado']}
- Categoría: {invoice['categoria']}
- Observaciones IA: {invoice['observaciones_ia'] or 'Ninguna'}

Líneas de detalle:
{lines_text}

Validaciones IA:
{validations_text}

Historial de pagos:
{payments_text}
"""
    return context

def ask_ollama(prompt, system_prompt=None, model="granite4.1:3b", max_tokens=512, timeout=180, temperature_override=None):
    """Envía un prompt a Ollama y retorna la respuesta."""
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "num_predict": max_tokens,
            "temperature": temperature_override if temperature_override is not None else 0.3
        }
    }
    if system_prompt:
        payload["system"] = system_prompt

    try:
        response = requests.post(OLLAMA_URL, json=payload, timeout=timeout)
        response.raise_for_status()
        return response.json().get('response', '').strip()
    except requests.exceptions.ConnectionError:
        return (
            "🤖 El asistente IA usa un modelo de lenguaje que corre localmente (Ollama) "
            "y no está disponible en esta demo pública, ya que requiere más recursos de los "
            "que ofrece el hosting gratuito. En el entorno de desarrollo local, este chat "
            "responde con datos reales del sistema. Puedes ver un ejemplo en el video demo del proyecto."
        )
    except Exception as e:
        return f"Error al consultar el asistente: {str(e)}"

def chat_global(question):
    """CHAT-G: pregunta global sobre cuentas por pagar y por cobrar (combinado)."""
    context = get_global_context()
    system = (
        "Eres un asistente financiero experto en cuentas por pagar y por cobrar. "
        "REGLA ABSOLUTA: tienes PROHIBIDO hacer sumas, restas o cualquier operación matemática. "
        "Todos los montos que necesitas ya vienen calculados en el contexto. "
        "Si te preguntan cuánto hay pendiente por pagar, copia textualmente el valor que aparece "
        "junto a 'Monto PENDIENTE por pagar' — no lo combines con 'Monto total facturado' ni con "
        "'Monto YA PAGADO', esos son solo referencia informativa, no se usan en la respuesta. "
        "Responde en 2 o 3 frases, tono cercano y natural, mencionando de cuántas facturas proviene el dato. "
        "No uses listas ni encabezados."
    )
    prompt = f"Contexto:\n{context}\n\nPregunta: {question}\n\nRespuesta:"
    return ask_ollama(prompt, system_prompt=system, temperature_override=0.1)

def chat_invoice(question, invoice_id):
    """CHAT-R: pregunta sobre una factura de proveedor (AP)."""
    context = get_invoice_context(invoice_id)
    if not context:
        return f"No se encontró la factura de proveedor con ID {invoice_id}"
    system = "Eres un asistente financiero especializado en facturas de proveedores. Responde SIEMPRE en 2 o 3 frases, en tono cercano y natural, nunca solo un número aislado. Explica brevemente el contexto del dato (ej. estado, fecha o proveedor relevante) basándote ÚNICAMENTE en el contexto proporcionado. Si la respuesta no está en el contexto, dilo brevemente. No uses listas ni encabezados, responde en prosa corta."
    prompt = f"Contexto:\n{context}\n\nPregunta: {question}\n\nRespuesta:"
    return ask_ollama(prompt, system_prompt=system)

def chat_sales_invoice(question, invoice_id):
    """CHAT-R: pregunta sobre una factura de venta (AR)."""
    context = get_sales_invoice_context(invoice_id)
    if not context:
        return f"No se encontró la factura de venta con ID {invoice_id}"
    system = "Eres un asistente financiero especializado en facturas de venta a clientes. Responde SIEMPRE en 2 o 3 frases, en tono cercano y natural, nunca solo un número aislado. Explica brevemente el contexto del dato (ej. estado, fecha o cliente relevante) basándote ÚNICAMENTE en el contexto proporcionado. Si la respuesta no está en el contexto, dilo brevemente. No uses listas ni encabezados, responde en prosa corta."
    prompt = f"Contexto:\n{context}\n\nPregunta: {question}\n\nRespuesta:"
    return ask_ollama(prompt, system_prompt=system)