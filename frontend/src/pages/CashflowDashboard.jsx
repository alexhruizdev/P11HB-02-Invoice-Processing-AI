import React, { useEffect, useState } from "react";
import {
  getDashboardCharts,
  getSalesDashboardCharts,
  getInvoices,
  getSalesInvoices,
} from "../services/api";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import Sidebar from "../components/Sidebar";
import {
  TrendingUp,
  TrendingDown,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
} from "lucide-react";

const TOOLTIP_STYLE = {
  backgroundColor: "#12171F",
  border: "1px solid #232B37",
  borderRadius: "8px",
  color: "#EDF1F5",
};

const formatMoneyShort = (v) => {
  if (Math.abs(v) >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `$${(v / 1000).toFixed(0)}K`;
  return `$${v}`;
};

const KpiCard = ({ title, value, icon: Icon, color, bgColor }) => (
  <div className="bg-[var(--bg-panel)] rounded-xl p-5 border border-[var(--border)] hover:border-[var(--accent-border)] transition-colors">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
          {title}
        </p>
        <p className="text-2xl font-semibold text-[var(--text-h)] mt-1 font-mono">
          ${(value ?? 0).toLocaleString()}
        </p>
      </div>
      <div className="p-2.5 rounded-lg" style={{ background: bgColor }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
    </div>
  </div>
);

const CashflowDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [apCharts, setApCharts] = useState(null);
  const [arCharts, setArCharts] = useState(null);
  const [apPendientes, setApPendientes] = useState([]);
  const [arPendientes, setArPendientes] = useState([]);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [apChartsRes, arChartsRes, apInvRes, arInvRes] = await Promise.all([
        getDashboardCharts(12),
        getSalesDashboardCharts(12),
        getInvoices(1, 20, "PENDIENTE"),
        getSalesInvoices(1, 20, "PENDIENTE"),
      ]);
      setApCharts(apChartsRes.data);
      setArCharts(arChartsRes.data);
      setApPendientes(apInvRes.data.items || []);
      setArPendientes(arInvRes.data.items || []);
    } catch (error) {
      console.error("Error cargando flujo de caja:", error);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[var(--bg)]">
        <div className="text-sm text-[var(--text)] font-mono">
          Cargando datos...
        </div>
      </div>
    );
  }

  // Proyección próximos 30 días, usando dias_vencimiento ya calculado por el backend
  const porPagar30d = apPendientes
    .filter(
      (i) =>
        i.dias_vencimiento !== null &&
        i.dias_vencimiento >= 0 &&
        i.dias_vencimiento <= 30,
    )
    .reduce((acc, i) => acc + Number(i.total || 0), 0);

  const porCobrar30d = arPendientes
    .filter(
      (i) =>
        i.dias_vencimiento !== null &&
        i.dias_vencimiento >= 0 &&
        i.dias_vencimiento <= 30,
    )
    .reduce((acc, i) => acc + Number(i.total || 0), 0);

  const flujoProyectado = porCobrar30d - porPagar30d;

  // Tabla combinada mes a mes con % de crecimiento vs mes anterior (sobre ventas/AR)
  const mesesSet = new Set([
    ...(apCharts?.monthly_trend || []).map((m) => m.mes),
    ...(arCharts?.monthly_trend || []).map((m) => m.mes),
  ]);
  const meses = Array.from(mesesSet).sort();

  const tabla = meses.map((mes, idx) => {
    const montoAP =
      apCharts?.monthly_trend?.find((m) => m.mes === mes)?.monto || 0;
    const montoAR =
      arCharts?.monthly_trend?.find((m) => m.mes === mes)?.monto || 0;
    const flujoNeto = montoAR - montoAP;

    const mesAnteriorAR =
      idx > 0
        ? arCharts?.monthly_trend?.find((m) => m.mes === meses[idx - 1])
            ?.monto || 0
        : null;
    const crecimiento =
      mesAnteriorAR && mesAnteriorAR > 0
        ? ((montoAR - mesAnteriorAR) / mesAnteriorAR) * 100
        : null;

    return { mes, montoAP, montoAR, flujoNeto, crecimiento };
  });

  const chartData = tabla.map((t) => ({
    mes: t.mes,
    "Por Pagar (AP)": t.montoAP,
    "Por Cobrar (AR)": t.montoAR,
    "Flujo Neto": t.flujoNeto,
  }));

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Análisis de Flujo de Caja</h1>
          <p className="text-sm text-[var(--text)] mt-0.5">
            Proyección de pagos vs. cobros y crecimiento mes a mes
          </p>
        </div>

        {/* KPIs de proyección */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <KpiCard
            title="Por Pagar (próx. 30 días)"
            value={porPagar30d}
            icon={ArrowDownCircle}
            color="var(--red)"
            bgColor="var(--red-bg)"
          />
          <KpiCard
            title="Por Cobrar (próx. 30 días)"
            value={porCobrar30d}
            icon={ArrowUpCircle}
            color="var(--accent)"
            bgColor="var(--accent-bg)"
          />
          <div className="bg-[var(--bg-panel)] rounded-xl p-5 border border-[var(--border)]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Flujo Neto Proyectado
                </p>
                <p
                  className="text-2xl font-semibold mt-1 font-mono"
                  style={{
                    color:
                      flujoProyectado >= 0 ? "var(--accent)" : "var(--red)",
                  }}
                >
                  ${flujoProyectado.toLocaleString()}
                </p>
              </div>
              <div
                className="p-2.5 rounded-lg"
                style={{
                  background:
                    flujoProyectado >= 0 ? "var(--accent-bg)" : "var(--red-bg)",
                }}
              >
                <Wallet
                  className="w-4 h-4"
                  style={{
                    color:
                      flujoProyectado >= 0 ? "var(--accent)" : "var(--red)",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Gráfica combinada */}
        <div className="bg-[var(--bg-panel)] p-6 rounded-xl border border-[var(--border)] mb-6">
          <h3 className="font-semibold text-[var(--text-h)] text-sm mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
            Pagos vs. Cobros por Mes
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#8B96A5" }} />
              <YAxis
                tick={{ fontSize: 12, fill: "#8B96A5" }}
                tickFormatter={formatMoneyShort}
              />
              <Tooltip
                formatter={(v) => `$${v.toLocaleString()}`}
                contentStyle={TOOLTIP_STYLE}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="Por Pagar (AP)"
                fill="#C1554A"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="Por Cobrar (AR)"
                fill="#3FAE85"
                radius={[4, 4, 0, 0]}
              />
              <Line
                type="monotone"
                dataKey="Flujo Neto"
                stroke="#5B84B1"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Tabla de crecimiento mes a mes */}
        <div className="bg-[var(--bg-panel)] rounded-xl border border-[var(--border)] p-6">
          <h3 className="font-semibold text-[var(--text-h)] mb-4">
            Crecimiento Mes a Mes (basado en ventas)
          </h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Mes
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Por Pagar (AP)
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Por Cobrar (AR)
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Flujo Neto
                </th>
                <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                  Crecimiento
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {tabla.map((t) => (
                <tr
                  key={t.mes}
                  className="hover:bg-[var(--bg-panel-2)] transition-colors"
                >
                  <td className="px-4 py-3 text-[var(--text-h)] font-mono">
                    {t.mes}
                  </td>
                  <td className="px-4 py-3 text-[var(--red)] font-mono">
                    ${t.montoAP.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-[var(--accent)] font-mono">
                    ${t.montoAR.toLocaleString()}
                  </td>
                  <td
                    className="px-4 py-3 font-mono font-semibold"
                    style={{
                      color: t.flujoNeto >= 0 ? "var(--accent)" : "var(--red)",
                    }}
                  >
                    ${t.flujoNeto.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {t.crecimiento === null ? (
                      <span className="text-[var(--text)]">—</span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1"
                        style={{
                          color:
                            t.crecimiento >= 0 ? "var(--accent)" : "var(--red)",
                        }}
                      >
                        {t.crecimiento >= 0 ? (
                          <TrendingUp size={14} />
                        ) : (
                          <TrendingDown size={14} />
                        )}
                        {t.crecimiento.toFixed(1)}%
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
};

export default CashflowDashboard;
