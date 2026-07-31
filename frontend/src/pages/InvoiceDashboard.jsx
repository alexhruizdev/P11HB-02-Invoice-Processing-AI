import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Truck, Users, Bell, Tag } from "lucide-react";
import Sidebar from "../components/Sidebar";
import {
  getInvoiceDetail,
  getSalesInvoiceDetail,
  getCustomerDetail,
} from "../services/api";

import ChatWidget from "../components/ChatWidget";

const RESULTADO_COLOR = {
  PASSED: "var(--accent)",
  FAILED: "var(--red)",
  WARNING: "var(--amber)",
};

const COMPORTAMIENTO_COLOR = {
  EXCELENTE: "var(--accent)",
  NORMAL: "var(--amber)",
  MAL_PAGADOR: "var(--red)",
  SIN_HISTORIAL: "var(--text)",
};

// Deuda técnica documentada: cálculo derivado en frontend, candidato a
// migrar a backend (ARCH-005) si se reutiliza en más de una pantalla.
function calcularComportamiento(invoices) {
  if (!invoices || invoices.length === 0) {
    return { score: 50, categoria: "SIN_HISTORIAL", label: "Sin historial" };
  }
  const total = invoices.length;
  const vencidas = invoices.filter((i) => i.estado === "VENCIDA").length;
  const ratioVencidas = vencidas / total;

  if (ratioVencidas === 0) {
    return { score: 92, categoria: "EXCELENTE", label: "Excelente pagador" };
  }
  if (ratioVencidas <= 0.34) {
    return { score: 55, categoria: "NORMAL", label: "Cliente normal" };
  }
  return { score: 15, categoria: "MAL_PAGADOR", label: "Mal pagador" };
}

function BarraComportamiento({ score }) {
  return (
    <div className="relative pt-7">
      <span
        className="absolute top-0 text-base font-bold font-mono text-[var(--text-h)] -translate-x-1/2 whitespace-nowrap"
        style={{ left: `${score}%` }}
      >
        {score}%
      </span>
      <div
        className="relative h-3 rounded-full overflow-hidden"
        style={{
          background:
            "linear-gradient(90deg, var(--red) 0%, var(--amber) 50%, var(--accent) 100%)",
        }}
      >
        <div
          className="absolute top-[-3px] w-2 h-[18px] bg-[var(--text-h)] rounded-sm shadow-[0_0_6px_rgba(255,255,255,0.6)]"
          style={{ left: `calc(${score}% - 4px)` }}
        />
      </div>
    </div>
  );
}

function MiniKpi({ label, value }) {
  return (
    <div className="bg-[var(--code-bg)] rounded-lg px-4 py-3">
      <p className="text-[11px] text-[var(--text)] uppercase tracking-wider">
        {label}
      </p>
      <p className="text-lg font-semibold text-[var(--text-h)] font-mono mt-0.5">
        {value}
      </p>
    </div>
  );
}

function InvoiceDashboard({ tipo = "AP" }) {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [descuento, setDescuento] = useState("");
  const [recordatorioEnviado, setRecordatorioEnviado] = useState(false);

  const esAR = tipo === "AR";
  const entidadLabel = esAR ? "Cliente" : "Proveedor";
  const entidadNombre = esAR ? invoice?.customer_name : invoice?.supplier_name;

  useEffect(() => {
    setLoading(true);
    const fetcher = esAR ? getSalesInvoiceDetail : getInvoiceDetail;
    fetcher(id)
      .then((res) => setInvoice(res.data))
      .finally(() => setLoading(false));
  }, [id, esAR]);

  useEffect(() => {
    if (esAR && invoice?.customer_id) {
      getCustomerDetail(invoice.customer_id).then((res) =>
        setCustomer(res.data),
      );
    }
  }, [esAR, invoice?.customer_id]);

  if (loading) {
    return (
      <div className="flex">
        <Sidebar />
        <main className="ml-64 flex-1 p-8 bg-[var(--bg)] min-h-screen text-[var(--text)]">
          Cargando factura...
        </main>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex">
        <Sidebar />
        <main className="ml-64 flex-1 p-8 bg-[var(--bg)] min-h-screen text-[var(--text)]">
          Factura no encontrada.
        </main>
      </div>
    );
  }

  const lineItems = invoice.line_items || [];
  const validations = invoice.validations || [];
  const payments = invoice.payments || [];
  const historial = customer?.invoices || [];
  const comportamiento = calcularComportamiento(historial);
  const puedeOfrecerDescuento = comportamiento.categoria !== "MAL_PAGADOR";

  const ultimoPago = payments.length > 0 ? payments[payments.length - 1] : null;

  const diasVencimiento = invoice.fecha_vencimiento
    ? Math.ceil(
        (new Date(invoice.fecha_vencimiento) - new Date()) /
          (1000 * 60 * 60 * 24),
      )
    : null;

  const pagadaATiempo =
    ultimoPago && invoice.fecha_vencimiento
      ? new Date(ultimoPago.fecha_pago) <= new Date(invoice.fecha_vencimiento)
      : null;

  // KPIs del cliente calculados sobre el historial completo
  const totalCompras = historial.length;
  const pagadasATiempo = historial.filter(
    (h) =>
      h.fecha_pago &&
      h.fecha_vencimiento &&
      new Date(h.fecha_pago) <= new Date(h.fecha_vencimiento),
  ).length;
  const pctPagoOportuno =
    totalCompras > 0 ? Math.round((pagadasATiempo / totalCompras) * 100) : 0;
  const montoHistorico = historial.reduce(
    (acc, h) => acc + Number(h.total || 0),
    0,
  );

  return (
    <div className="flex">
      <Sidebar />
      <main className="ml-64 flex-1 p-8 bg-[var(--bg)] min-h-screen">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-h)] bg-[var(--bg-panel-2)] border border-[var(--border)] rounded-lg px-4 py-2 mb-6 shadow-[0_2px_8px_rgba(0,0,0,0.3)] hover:bg-[var(--accent-bg)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] transition-colors"
        >
          <ArrowLeft size={16} />
          Volver al Dashboard
        </Link>

        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              {esAR ? (
                <Users className="w-4 h-4 text-[var(--accent)]" />
              ) : (
                <Truck className="w-4 h-4 text-[var(--red)]" />
              )}
              <span className="text-[11px] uppercase tracking-wider text-[var(--text)] font-mono">
                {esAR ? "Cuentas por Cobrar" : "Cuentas por Pagar"}
              </span>
            </div>
            <h1 className="text-2xl font-semibold text-[var(--text-h)]">
              {entidadNombre ?? `${entidadLabel} sin nombre`}
            </h1>
            <h3 className="text-sm text-[var(--text)] mt-1 font-mono">
              {invoice.numero_factura} — {invoice.fecha_emision ?? "—"}
            </h3>
          </div>
          <div className="text-right">
            <span
              className="stamp"
              style={{ color: esAR ? "var(--accent)" : "var(--red)" }}
            >
              {invoice.estado}
            </span>
            {ultimoPago && (
              <p className="text-xs text-[var(--text)] mt-2 font-mono">
                Pagado el {ultimoPago.fecha_pago}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 mb-8">
          <KpiCard
            label="Subtotal"
            value={`$${Number(invoice.subtotal).toLocaleString()}`}
          />
          <KpiCard
            label="Impuestos"
            value={`$${Number(invoice.impuestos).toLocaleString()}`}
          />
          <KpiCard
            label="Total"
            value={`$${Number(invoice.total).toLocaleString()}`}
          />
          {invoice.estado === "PAGADA" ? (
            <KpiCard
              label="Cumplimiento"
              value={pagadaATiempo ? "A tiempo" : "Con retraso"}
              highlight={!pagadaATiempo}
              positive={pagadaATiempo}
            />
          ) : (
            <KpiCard
              label="Días al vencimiento"
              value={diasVencimiento ?? "—"}
              highlight={diasVencimiento !== null && diasVencimiento < 0}
            />
          )}
        </div>

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-[var(--text-h)] mb-3">
            Ficha del {entidadLabel}
          </h2>
          <div className="bg-[var(--bg-panel)] border border-[var(--border)] rounded-xl p-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-[var(--text)] mb-1">Nombre</p>
              <p className="text-sm text-[var(--text-h)]">
                {entidadNombre || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text)] mb-1">NIT</p>
              <p className="text-sm text-[var(--text-h)] font-mono">
                {invoice.nit || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text)] mb-1">Email</p>
              <p className="text-sm text-[var(--text-h)]">
                {invoice.email || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text)] mb-1">Teléfono</p>
              <p className="text-sm text-[var(--text-h)]">
                {invoice.telefono || "—"}
              </p>
            </div>
          </div>
        </section>

        {/* Sección exclusiva CLIENTES (AR) — FE-3 */}
        {esAR && (
          <section className="mb-8">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <h2 className="text-lg font-semibold text-[var(--text-h)]">
                Comportamiento y Gestión del Cliente
              </h2>
              <span
                className="text-sm font-bold tracking-wide"
                style={{
                  color: COMPORTAMIENTO_COLOR[comportamiento.categoria],
                }}
              >
                {comportamiento.categoria.replace("_", " ")}
              </span>
            </div>
            <div className="bg-[var(--bg-panel)] border border-[var(--border)] rounded-xl p-5 space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <MiniKpi label="Cant. Compras" value={totalCompras} />
                <MiniKpi
                  label="% Pago Oportuno"
                  value={`${pctPagoOportuno}%`}
                />
                <MiniKpi
                  label="Monto Histórico"
                  value={`$${montoHistorico.toLocaleString()}`}
                />
              </div>

              <div>
                <p className="text-xs text-[var(--text)] mb-2 uppercase tracking-wider">
                  Comportamiento de Pago
                </p>
                <BarraComportamiento score={comportamiento.score} />
                <div className="flex justify-between text-[11px] text-[var(--text)] mt-1 font-mono">
                  <span>Mal pagador</span>
                  <span>Excelente</span>
                </div>
              </div>

              <div>
                <p className="text-xs text-[var(--text)] mb-2 uppercase tracking-wider">
                  Histórico de Compras ({historial.length})
                </p>
                <div className="space-y-1.5">
                  {historial.length === 0 ? (
                    <p className="text-sm text-[var(--text)]">
                      Sin historial disponible.
                    </p>
                  ) : (
                    historial.map((h) => (
                      <div
                        key={h.invoice_id}
                        className="flex items-center justify-between text-sm bg-[var(--code-bg)] rounded-lg px-3 py-2"
                      >
                        <span className="font-mono text-[var(--text-h)]">
                          {h.numero_factura}
                        </span>
                        <span className="text-[var(--text)]">
                          ${Number(h.total).toLocaleString()}
                        </span>
                        <span className="text-[var(--text)] text-xs font-mono">
                          {h.fecha_pago
                            ? `Pagada: ${h.fecha_pago}`
                            : "Sin pago"}
                        </span>
                        <span
                          className="stamp"
                          style={{
                            color:
                              h.estado === "VENCIDA"
                                ? "var(--red)"
                                : "var(--accent)",
                          }}
                        >
                          {h.estado}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex items-end gap-3 flex-wrap">
                <button
                  onClick={() => setRecordatorioEnviado(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                  style={{ background: "var(--accent)" }}
                >
                  <Bell size={16} />
                  {recordatorioEnviado
                    ? "Recordatorio enviado"
                    : "Enviar recordatorio de pago"}
                </button>

                <div className="flex items-end gap-2">
                  <div>
                    <label className="text-xs text-[var(--text)] block mb-1">
                      % Descuento por pago oportuno
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={descuento}
                      onChange={(e) => setDescuento(e.target.value)}
                      disabled={!puedeOfrecerDescuento}
                      placeholder="0"
                      className="w-24 px-3 py-2 rounded-lg text-sm bg-[var(--code-bg)] border border-[var(--border)] text-[var(--text-h)] disabled:opacity-40"
                    />
                  </div>
                  <button
                    disabled={!puedeOfrecerDescuento}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ borderColor: "var(--blue)", color: "var(--blue)" }}
                  >
                    <Tag size={16} />
                    Enviar oferta/descuento
                  </button>
                </div>
              </div>
              {!puedeOfrecerDescuento && (
                <p className="text-xs text-[var(--red)]">
                  Oferta deshabilitada: el cliente tiene historial de facturas
                  vencidas.
                </p>
              )}
            </div>
          </section>
        )}

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-[var(--text-h)] mb-3">
            Líneas de Detalle
          </h2>
          <div className="bg-[var(--bg-panel)] border border-[var(--border)] rounded-xl overflow-hidden">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col className="w-[50%]" />
                <col className="w-[15%]" />
                <col className="w-[17%]" />
                <col className="w-[18%]" />
              </colgroup>
              <thead className="bg-[var(--code-bg)] text-[var(--text)]">
                <tr>
                  <th className="text-left px-4 py-3">Descripción</th>
                  <th className="text-left px-4 py-3">Cantidad</th>
                  <th className="text-left px-4 py-3">Precio Unit.</th>
                  <th className="text-left px-4 py-3">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {lineItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan="4"
                      className="text-center px-4 py-6 text-[var(--text)]"
                    >
                      Sin líneas registradas.
                    </td>
                  </tr>
                ) : (
                  lineItems.map((item) => (
                    <tr
                      key={item.line_id}
                      className="border-t border-[var(--border)]"
                    >
                      <td className="px-4 py-3 truncate">{item.descripcion}</td>
                      <td className="px-4 py-3 font-mono">{item.cantidad}</td>
                      <td className="px-4 py-3 font-mono">
                        ${Number(item.precio_unitario).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        ${Number(item.subtotal).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-8">
          <h2 className="text-lg font-semibold text-[var(--text-h)] mb-3">
            Validaciones IA
          </h2>
          <div className="space-y-2">
            {validations.length === 0 ? (
              <p className="text-sm text-[var(--text)]">
                Sin validaciones registradas.
              </p>
            ) : (
              validations.map((v) => (
                <div
                  key={v.validation_id}
                  className="flex items-center justify-between bg-[var(--bg-panel)] border border-[var(--border)] rounded-lg px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--text-h)]">
                      {v.tipo}
                    </p>
                    <p className="text-xs text-[var(--text)] mt-1">
                      {v.mensaje}
                    </p>
                  </div>
                  <span
                    className="stamp"
                    style={{
                      color: RESULTADO_COLOR[v.resultado] || "var(--text)",
                    }}
                  >
                    {v.resultado}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-[var(--text-h)] mb-3">
            Pagos
          </h2>
          {payments.length === 0 ? (
            <p className="text-sm text-[var(--text)]">Sin pagos registrados.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div
                  key={p.payment_id}
                  className="flex items-center justify-between bg-[var(--bg-panel)] border border-[var(--border)] rounded-lg px-4 py-3"
                >
                  <p className="text-sm text-[var(--text-h)]">
                    {p.fecha_pago} — {p.metodo}
                  </p>
                  <p className="text-sm font-medium text-[var(--text-h)] font-mono">
                    ${Number(p.monto).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
      <ChatWidget invoiceId={invoice.invoice_id} tipo={tipo} />
    </div>
  );
}

function KpiCard({ label, value, highlight, positive }) {
  const borderColor = highlight
    ? "var(--red)"
    : positive
      ? "var(--accent)"
      : "var(--border)";
  const bg = highlight
    ? "var(--red-bg)"
    : positive
      ? "var(--accent-bg)"
      : "var(--bg-panel)";
  const textColor = highlight
    ? "var(--red)"
    : positive
      ? "var(--accent)"
      : "var(--text-h)";
  return (
    <div
      className="p-5 rounded-xl border"
      style={{ borderColor, background: bg }}
    >
      <p className="text-xs text-[var(--text)] mb-1">{label}</p>
      <p
        className="text-2xl font-semibold font-mono"
        style={{ color: textColor }}
      >
        {value}
      </p>
    </div>
  );
}

export default InvoiceDashboard;
