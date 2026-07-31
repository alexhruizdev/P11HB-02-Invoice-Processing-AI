-- schema_ventas.sql — P11HB-02 — Módulo de Ventas / Cuentas por Cobrar (AR)
-- Se ejecuta ADICIONALMENTE al schema.sql existente. No modifica tablas actuales.

CREATE TABLE customers (
    customer_id     SERIAL PRIMARY KEY,
    nombre          VARCHAR(255) NOT NULL,
    nit             VARCHAR(50) UNIQUE,
    email           VARCHAR(255),
    telefono        VARCHAR(50),
    direccion       TEXT,
    categoria       VARCHAR(100),
    estado          VARCHAR(20) DEFAULT 'ACTIVO',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sales_invoices (
    invoice_id          SERIAL PRIMARY KEY,
    customer_id         INTEGER REFERENCES customers(customer_id),
    numero_factura       VARCHAR(100) NOT NULL,
    fecha_emision        DATE,
    fecha_vencimiento    DATE,
    fecha_recepcion      DATE DEFAULT CURRENT_DATE,
    subtotal             NUMERIC(15,2) DEFAULT 0,
    impuestos             NUMERIC(15,2) DEFAULT 0,
    total                 NUMERIC(15,2) NOT NULL,
    moneda                VARCHAR(10) DEFAULT 'COP',
    estado                VARCHAR(30) DEFAULT 'PENDIENTE',
    categoria             VARCHAR(100),
    descripcion           TEXT,
    observaciones_ia      TEXT,
    archivo_origen        VARCHAR(255),
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- estados: PENDIENTE / PAGADA / VENCIDA / ANULADA

CREATE TABLE sales_invoice_line_items (
    line_id         SERIAL PRIMARY KEY,
    invoice_id      INTEGER REFERENCES sales_invoices(invoice_id),
    descripcion     TEXT NOT NULL,
    cantidad        NUMERIC(10,2) DEFAULT 1,
    precio_unitario NUMERIC(15,2) DEFAULT 0,
    subtotal        NUMERIC(15,2) DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sales_payments (
    payment_id      SERIAL PRIMARY KEY,
    invoice_id      INTEGER REFERENCES sales_invoices(invoice_id),
    fecha_pago      DATE,
    monto           NUMERIC(15,2) NOT NULL,
    metodo          VARCHAR(50) DEFAULT 'TRANSFERENCIA',
    referencia      VARCHAR(100),
    estado          VARCHAR(20) DEFAULT 'PROCESADO',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Nota: processed_files (ya existente) se reutiliza para deduplicar
-- también las facturas de venta — el campo filename es único
-- independientemente de si es compra o venta, así que no requiere cambios.