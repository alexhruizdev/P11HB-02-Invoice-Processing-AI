-- schema.sql — P11HB-02 Invoice Processing AI
-- Base de datos: p11hb_02

CREATE DATABASE p11hb_02
    WITH
    OWNER = postgres
    ENCODING = 'UTF8'
    CONNECTION LIMIT = -1;



CREATE TABLE suppliers (
    supplier_id     SERIAL PRIMARY KEY,
    nombre          VARCHAR(255) NOT NULL,
    nit             VARCHAR(50) UNIQUE,
    email           VARCHAR(255),
    telefono        VARCHAR(50),
    direccion       TEXT,
    categoria       VARCHAR(100),
    estado          VARCHAR(20) DEFAULT 'ACTIVO',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
    invoice_id          SERIAL PRIMARY KEY,
    supplier_id         INTEGER REFERENCES suppliers(supplier_id),
    numero_factura       VARCHAR(100) NOT NULL,
    fecha_emision        DATE,
    fecha_vencimiento    DATE,
    fecha_recepcion      DATE DEFAULT CURRENT_DATE,
    subtotal             NUMERIC(15,2) DEFAULT 0,
    impuestos            NUMERIC(15,2) DEFAULT 0,
    total                NUMERIC(15,2) NOT NULL,
    moneda                VARCHAR(10) DEFAULT 'COP',
    estado                VARCHAR(30) DEFAULT 'PENDIENTE',
    categoria             VARCHAR(100),
    descripcion           TEXT,
    observaciones_ia      TEXT,
    archivo_origen        VARCHAR(255),
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoice_line_items (
    line_id         SERIAL PRIMARY KEY,
    invoice_id      INTEGER REFERENCES invoices(invoice_id),
    descripcion     TEXT NOT NULL,
    cantidad        NUMERIC(10,2) DEFAULT 1,
    precio_unitario NUMERIC(15,2) DEFAULT 0,
    subtotal        NUMERIC(15,2) DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoice_validations (
    validation_id   SERIAL PRIMARY KEY,
    invoice_id      INTEGER REFERENCES invoices(invoice_id),
    tipo            VARCHAR(50) NOT NULL,
    resultado       VARCHAR(20) NOT NULL,
    mensaje         TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    payment_id      SERIAL PRIMARY KEY,
    invoice_id      INTEGER REFERENCES invoices(invoice_id),
    fecha_pago      DATE,
    monto           NUMERIC(15,2) NOT NULL,
    metodo          VARCHAR(50) DEFAULT 'TRANSFERENCIA',
    referencia      VARCHAR(100),
    estado          VARCHAR(20) DEFAULT 'PROCESADO',
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE processed_files (
    file_id         SERIAL PRIMARY KEY,
    filename        VARCHAR(255) NOT NULL UNIQUE,
    processed_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status          VARCHAR(20) DEFAULT 'SUCCESS'
);