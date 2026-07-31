from fastapi import APIRouter, Query, HTTPException
from typing import Optional
from services import sql_service as sql

router = APIRouter()

# ---------- ROOT & HEALTH ----------
@router.get("/")
def root():
    return {"message": "P11HB-02 Invoice Processing AI API", "version": "1.0"}

@router.get("/health")
def health():
    return {"status": "ok"}

# ---------- DASHBOARD KPIs ----------
@router.get("/dashboard")
def get_dashboard():
    """
    Retorna todos los KPIs principales del dashboard ejecutivo.
    """
    kpis = sql.get_dashboard_kpis()
    if not kpis:
        # Si no hay facturas, devolvemos valores por defecto
        return {
            "total_facturas": 0,
            "monto_total": 0,
            "pendientes": 0,
            "vencidas": 0,
            "monto_aprobado": 0,
            "monto_pagado": 0
        }
    return dict(kpis)

@router.get("/dashboard/charts")
def get_dashboard_charts(months: int = Query(6, ge=1, le=12)):
    """
    Retorna todos los datos necesarios para las gráficas del dashboard.
    """
    return {
        "monthly_trend": sql.get_monthly_trend(months),
        "by_supplier": sql.get_invoices_by_supplier(),
        "by_status": sql.get_invoices_by_status(),
        "by_category": sql.get_invoices_by_category()
    }

# ---------- LISTADO DE FACTURAS (con paginación y filtros) ----------
@router.get("/invoices")
def get_invoices(
    page: int = Query(1, ge=1),
    per_page: int = Query(5, ge=1, le=20),
    estado: Optional[str] = None,
    supplier_id: Optional[int] = None
):
    """
    Retorna lista paginada de facturas con nombre de proveedor y días al vencimiento.
    """
    total = sql.get_invoices_count(estado, supplier_id)
    items = sql.get_invoices(page, per_page, estado, supplier_id)
    
    # Convertir días al vencimiento a entero (puede ser None si fecha_vencimiento es null)
    for item in items:
        if item.get('dias_vencimiento') is not None:
            item['dias_vencimiento'] = int(item['dias_vencimiento'])
    
    return {
        "page": page,
        "per_page": per_page,
        "total": total,
        "items": items
    }

# ---------- DETALLE DE FACTURA ----------
@router.get("/invoice/{invoice_id}")
def get_invoice_detail(invoice_id: int):
    """
    Retorna el detalle completo de una factura: encabezado, líneas y validaciones.
    """
    invoice = sql.get_invoice_detail(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    
    lines = sql.get_invoice_line_items(invoice_id)
    validations = sql.get_invoice_validations(invoice_id)
    
    # Convertir datos a diccionario y agregar las relaciones
    result = dict(invoice)
    result["line_items"] = lines if lines else []
    result["validations"] = validations if validations else []
    result["payments"] = sql.get_invoice_payments(invoice_id) or []
    
    return result

@router.get("/invoice/{invoice_id}/dashboard")
def get_invoice_dashboard(invoice_id: int):
    """
    Retorna KPIs específicos de una factura:
    subtotal, impuestos, total, días al vencimiento y estado de validaciones.
    """
    invoice = sql.get_invoice_detail(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    
    # Calcular días al vencimiento
    dias_vencimiento = None
    if invoice.get('fecha_vencimiento'):
        from datetime import date
        dias_vencimiento = (invoice['fecha_vencimiento'] - date.today()).days
    
    validations = sql.get_invoice_validations(invoice_id)
    
    # Resumen de validaciones
    total_validations = len(validations) if validations else 0
    passed = sum(1 for v in validations if v.get('resultado') == 'PASSED') if validations else 0
    failed = sum(1 for v in validations if v.get('resultado') == 'FAILED') if validations else 0
    warnings = sum(1 for v in validations if v.get('resultado') == 'WARNING') if validations else 0
    
    return {
        "invoice_id": invoice['invoice_id'],
        "numero_factura": invoice['numero_factura'],
        "subtotal": invoice['subtotal'],
        "impuestos": invoice['impuestos'],
        "total": invoice['total'],
        "estado": invoice['estado'],
        "dias_vencimiento": dias_vencimiento,
        "validation_summary": {
            "total": total_validations,
            "passed": passed,
            "failed": failed,
            "warnings": warnings
        }
    }

# ---------- PROVEEDORES ----------
@router.get("/suppliers")
def get_suppliers():
    """
    Retorna lista de todos los proveedores con estadísticas de facturación.
    """
    suppliers = sql.get_suppliers_with_stats()
    return suppliers if suppliers else []

@router.get("/supplier/{supplier_id}")
def get_supplier_detail(supplier_id: int):
    """
    Retorna detalle de un proveedor y su historial de facturas.
    """
    supplier = sql.get_supplier_detail(supplier_id)
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")
    return supplier

# ---------- DASHBOARD DE VENTAS (CLIENTES) ----------
@router.get("/sales-dashboard")
def get_sales_dashboard():
    kpis = sql.get_sales_dashboard_kpis()
    if not kpis:
        return {
            "total_facturas": 0,
            "monto_total": 0,
            "pendientes": 0,
            "vencidas": 0,
            "monto_cobrado": 0
        }
    return dict(kpis)

@router.get("/sales-dashboard/charts")
def get_sales_dashboard_charts(months: int = Query(6, ge=1, le=12)):
    return {
        "monthly_trend": sql.get_sales_monthly_trend(months),
        "by_customer": sql.get_sales_invoices_by_customer(),
        "by_status": sql.get_sales_invoices_by_status(),
        "by_category": sql.get_sales_invoices_by_category()
    }

# ---------- LISTADO DE FACTURAS DE VENTA ----------
@router.get("/sales-invoices")
def get_sales_invoices(
    page: int = Query(1, ge=1),
    per_page: int = Query(5, ge=1, le=20),
    estado: Optional[str] = None,
    customer_id: Optional[int] = None
):
    total = sql.get_sales_invoices_count(estado, customer_id)
    items = sql.get_sales_invoices(page, per_page, estado, customer_id)

    for item in items:
        if item.get('dias_vencimiento') is not None:
            item['dias_vencimiento'] = int(item['dias_vencimiento'])

    return {
        "page": page,
        "per_page": per_page,
        "total": total,
        "items": items
    }

# ---------- DETALLE DE FACTURA DE VENTA ----------
@router.get("/sales-invoice/{invoice_id}")
def get_sales_invoice_detail(invoice_id: int):
    invoice = sql.get_sales_invoice_detail(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")

    lines = sql.get_sales_invoice_line_items(invoice_id)
    validations = sql.get_sales_invoice_validations(invoice_id)

    result = dict(invoice)
    result["line_items"] = lines if lines else []
    result["validations"] = validations if validations else []
    result["payments"] = sql.get_sales_invoice_payments(invoice_id) or []

    return result

@router.get("/sales-invoice/{invoice_id}/dashboard")
def get_sales_invoice_dashboard(invoice_id: int):
    invoice = sql.get_sales_invoice_detail(invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")

    dias_vencimiento = None
    if invoice.get('fecha_vencimiento'):
        from datetime import date
        dias_vencimiento = (invoice['fecha_vencimiento'] - date.today()).days

    validations = sql.get_sales_invoice_validations(invoice_id)

    total_validations = len(validations) if validations else 0
    passed = sum(1 for v in validations if v.get('resultado') == 'PASSED') if validations else 0
    failed = sum(1 for v in validations if v.get('resultado') == 'FAILED') if validations else 0
    warnings = sum(1 for v in validations if v.get('resultado') == 'WARNING') if validations else 0

    return {
        "invoice_id": invoice['invoice_id'],
        "numero_factura": invoice['numero_factura'],
        "subtotal": invoice['subtotal'],
        "impuestos": invoice['impuestos'],
        "total": invoice['total'],
        "estado": invoice['estado'],
        "dias_vencimiento": dias_vencimiento,
        "validation_summary": {
            "total": total_validations,
            "passed": passed,
            "failed": failed,
            "warnings": warnings
        }
    }

# ---------- CLIENTES ----------
@router.get("/customers")
def get_customers():
    customers = sql.get_customers_with_stats()
    return customers if customers else []

@router.get("/customer/{customer_id}")
def get_customer_detail(customer_id: int):
    customer = sql.get_customer_detail(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Cliente no encontrado")
    return customer

# ---------- DASHBOARD COMBINADO (AP + AR) ----------
@router.get("/combined-dashboard")
def get_combined_dashboard():
    return sql.get_combined_dashboard_kpis()