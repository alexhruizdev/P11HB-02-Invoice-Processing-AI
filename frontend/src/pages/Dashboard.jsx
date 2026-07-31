import React, { useEffect, useState } from "react";
import {
  getDashboard,
  getDashboardCharts,
  getInvoices,
  getSalesDashboard,
  getSalesDashboardCharts,
  getSalesInvoices,
  getCombinedDashboard,
} from "../services/api";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LabelList,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";
import Sidebar from "../components/Sidebar";
import {
  FileText,
  DollarSign,
  AlertCircle,
  CheckCircle,
  CreditCard,
  TrendingUp,
  Users,
  Truck,
  Wallet,
} from "lucide-react";

import ChatWidget from "../components/ChatWidget";

const ESTADO_COLOR = {
  PAGADA: "var(--accent)",
  APROBADA: "var(--blue)",
  PENDIENTE: "var(--amber)",
  VENCIDA: "var(--red)",
  RECHAZADA: "var(--text)",
};

const formatMoneyShort = (v) => {
  if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`;
  return `$${v}`;
};

const TOOLTIP_STYLE = {
  backgroundColor: "#12171F",
  border: "1px solid #232B37",
  borderRadius: "8px",
  color: "#EDF1F5",
};

const PIE_COLORS = ["#3FAE85", "#5B84B1", "#D6A24C", "#C1554A", "#8B7FB1"];

const KpiCard = ({
  title,
  value,
  icon: Icon,
  color,
  bgColor,
  isCurrency = true,
}) => (
  <div className="bg-[var(--bg-panel)] rounded-xl p-5 border border-[var(--border)] hover:border-[var(--accent-border)] transition-colors">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-[var(--text)] uppercase tracking-wider truncate">
          {title}
        </p>
        <p className="text-2xl font-semibold text-[var(--text-h)] mt-1 font-mono truncate">
          {isCurrency ? `$${(value ?? 0).toLocaleString()}` : (value ?? 0)}
        </p>
      </div>
      <div
        className="p-2.5 rounded-lg shrink-0"
        style={{ background: bgColor }}
      >
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const [filtro, setFiltro] = useState("TODOS"); // TODOS | PROVEEDORES | CLIENTES
  const [loading, setLoading] = useState(true);

  const [combined, setCombined] = useState(null);
  const [apCharts, setApCharts] = useState(null);
  const [arCharts, setArCharts] = useState(null);

  const [apInvoices, setApInvoices] = useState([]);
  const [arInvoices, setArInvoices] = useState([]);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [combinedRes, apChartsRes, arChartsRes, apInvRes, arInvRes] =
        await Promise.all([
          getCombinedDashboard(),
          getDashboardCharts(6),
          getSalesDashboardCharts(6),
          getInvoices(1, 20),
          getSalesInvoices(1, 20),
        ]);
      setCombined(combinedRes.data);
      setApCharts(apChartsRes.data);
      setArCharts(arChartsRes.data);
      setApInvoices(apInvRes.data.items || []);
      setArInvoices(arInvRes.data.items || []);
    } catch (error) {
      console.error("Error cargando dashboard combinado:", error);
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

  const ap = combined?.ap || {};
  const ar = combined?.ar || {};

  const showAP = filtro === "TODOS" || filtro === "PROVEEDORES";
  const showAR = filtro === "TODOS" || filtro === "CLIENTES";

  // Tendencia mensual combinada (line + area)
  const mesesSet = new Set([
    ...(apCharts?.monthly_trend || []).map((m) => m.mes),
    ...(arCharts?.monthly_trend || []).map((m) => m.mes),
  ]);
  const tendenciaCombinada = Array.from(mesesSet)
    .sort()
    .map((mes) => ({
      mes,
      montoAP: apCharts?.monthly_trend?.find((m) => m.mes === mes)?.monto || 0,
      montoAR: arCharts?.monthly_trend?.find((m) => m.mes === mes)?.monto || 0,
    }));

  // Radar comparativo AP vs AR (normalizado 0-100 sobre el máximo de cada métrica)
  const maxTotal = Math.max(ap.total_facturas || 0, ar.total_facturas || 1);
  const maxMonto = Math.max(ap.monto_total || 0, ar.monto_total || 1);
  const maxPend = Math.max(ap.pendientes || 0, ar.pendientes || 1);
  const maxVenc = Math.max(ap.vencidas || 0, ar.vencidas || 1);
  const radarData = [
    {
      metrica: "Facturas",
      Proveedores: ((ap.total_facturas || 0) / maxTotal) * 100,
      Clientes: ((ar.total_facturas || 0) / maxTotal) * 100,
    },
    {
      metrica: "Monto",
      Proveedores: ((ap.monto_total || 0) / maxMonto) * 100,
      Clientes: ((ar.monto_total || 0) / maxMonto) * 100,
    },
    {
      metrica: "Pendientes",
      Proveedores: ((ap.pendientes || 0) / maxPend) * 100,
      Clientes: ((ar.pendientes || 0) / maxPend) * 100,
    },
    {
      metrica: "Vencidas",
      Proveedores: ((ap.vencidas || 0) / maxVenc) * 100,
      Clientes: ((ar.vencidas || 0) / maxVenc) * 100,
    },
  ];

  // Barras horizontales top proveedores / top clientes
  const topEntidades =
    filtro === "CLIENTES"
      ? (arCharts?.by_customer || []).map((c) => ({
          nombre: c.cliente,
          monto: c.monto_total,
        }))
      : filtro === "PROVEEDORES"
        ? (apCharts?.by_supplier || []).map((s) => ({
            nombre: s.proveedor,
            monto: s.monto_total,
          }))
        : [
            ...(apCharts?.by_supplier || []).map((s) => ({
              nombre: s.proveedor,
              monto: s.monto_total,
              tipo: "Proveedor",
            })),
            ...(arCharts?.by_customer || []).map((c) => ({
              nombre: c.cliente,
              monto: c.monto_total,
              tipo: "Cliente",
            })),
          ]
            .sort((a, b) => b.monto - a.monto)
            .slice(0, 8);

  // Totales para las tablas
  const totalAPMonto = apInvoices.reduce(
    (acc, i) => acc + Number(i.total || 0),
    0,
  );
  const totalARMonto = arInvoices.reduce(
    (acc, i) => acc + Number(i.total || 0),
    0,
  );
  const totalGeneral = totalAPMonto + totalARMonto;
  const pctAP =
    totalGeneral > 0 ? ((totalAPMonto / totalGeneral) * 100).toFixed(1) : 0;
  const pctAR =
    totalGeneral > 0 ? ((totalARMonto / totalGeneral) * 100).toFixed(1) : 0;

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      <Sidebar />
      <main className="flex-1 ml-64 p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold">Dashboard General</h1>
            <p className="text-sm text-[var(--text)] mt-0.5">
              Cuentas por pagar y por cobrar
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-[var(--text)] font-mono">
              {format(new Date(), "EEEE, dd/MM/yyyy")}
            </span>
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-[var(--accent-bg)] text-[var(--accent)] rounded-full text-xs font-medium font-mono">
              <span className="w-1.5 h-1.5 bg-[var(--accent)] rounded-full"></span>
              Actualizado
            </span>
          </div>
        </div>

        {/* Filtro + Flujo Neto */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            {[
              { key: "TODOS", label: "Todos", icon: Wallet },
              { key: "PROVEEDORES", label: "Proveedores", icon: Truck },
              { key: "CLIENTES", label: "Clientes", icon: Users },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setFiltro(f.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                  filtro === f.key
                    ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                    : "bg-[var(--bg-panel)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent-border)]"
                }`}
              >
                <f.icon className="w-4 h-4" />
                {f.label}
              </button>
            ))}
          </div>
          {filtro === "TODOS" && (
            <div
              className="flex items-center gap-3 px-4 py-2 rounded-lg border"
              style={{
                borderColor:
                  combined?.flujo_neto >= 0
                    ? "var(--accent-border)"
                    : "var(--red)",
                background:
                  combined?.flujo_neto >= 0
                    ? "var(--accent-bg)"
                    : "var(--red-bg)",
              }}
            >
              <TrendingUp
                className="w-4 h-4"
                style={{
                  color:
                    combined?.flujo_neto >= 0 ? "var(--accent)" : "var(--red)",
                }}
              />
              <span className="text-xs uppercase tracking-wider text-[var(--text)]">
                Flujo Neto
              </span>
              <span
                className="text-sm font-semibold font-mono"
                style={{
                  color:
                    combined?.flujo_neto >= 0 ? "var(--accent)" : "var(--red)",
                }}
              >
                ${(combined?.flujo_neto ?? 0).toLocaleString()}
              </span>
            </div>
          )}
        </div>

        {/* KPIs combinados — Fila 1: Proveedores */}
        {filtro === "TODOS" && (
          <>
            <p className="text-[11px] font-semibold text-[var(--text)] uppercase tracking-wider mb-2">
              Proveedores
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-4">
              <KpiCard
                title="Facturas Proveedores"
                value={ap.total_facturas}
                isCurrency={false}
                icon={Truck}
                color="var(--blue)"
                bgColor="var(--blue-bg)"
              />
              <KpiCard
                title="Monto Pagar (AP)"
                value={ap.monto_total}
                icon={DollarSign}
                color="var(--red)"
                bgColor="var(--red-bg)"
              />
              <KpiCard
                title="Monto Pagado (AP)"
                value={ap.monto_pagado}
                icon={CreditCard}
                color="var(--blue)"
                bgColor="var(--blue-bg)"
              />
              <KpiCard
                title="Facturas Pendientes"
                value={ap.pendientes}
                isCurrency={false}
                icon={FileText}
                color="var(--amber)"
                bgColor="var(--amber-bg)"
              />
              <KpiCard
                title="Facturas Vencidas"
                value={ap.vencidas}
                isCurrency={false}
                icon={AlertCircle}
                color="var(--red)"
                bgColor="var(--red-bg)"
              />
            </div>

            <p className="text-[11px] font-semibold text-[var(--text)] uppercase tracking-wider mb-2">
              Clientes
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
              <KpiCard
                title="Facturas Clientes"
                value={ar.total_facturas}
                isCurrency={false}
                icon={Users}
                color="var(--violet)"
                bgColor="var(--violet-bg)"
              />
              <KpiCard
                title="Monto Cobrar (AR)"
                value={ar.monto_total}
                icon={DollarSign}
                color="var(--accent)"
                bgColor="var(--accent-bg)"
              />
              <KpiCard
                title="Monto Cobrado (AR)"
                value={ar.monto_cobrado}
                icon={CreditCard}
                color="var(--violet)"
                bgColor="var(--violet-bg)"
              />
              <KpiCard
                title="Facturas Pendientes"
                value={ar.pendientes}
                isCurrency={false}
                icon={FileText}
                color="var(--amber)"
                bgColor="var(--amber-bg)"
              />
              <KpiCard
                title="Facturas Vencidas Clientes"
                value={ar.vencidas}
                isCurrency={false}
                icon={AlertCircle}
                color="var(--red)"
                bgColor="var(--red-bg)"
              />
            </div>
          </>
        )}

        {showAP && filtro === "PROVEEDORES" && (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
            <KpiCard
              title="Cant. Facturas"
              value={ap.total_facturas}
              isCurrency={false}
              icon={FileText}
              color="var(--blue)"
              bgColor="var(--blue-bg)"
            />
            <KpiCard
              title="Total Facturas"
              value={ap.monto_total}
              icon={DollarSign}
              color="var(--accent)"
              bgColor="var(--accent-bg)"
            />
            <KpiCard
              title="Pendientes"
              value={ap.pendientes}
              isCurrency={false}
              icon={AlertCircle}
              color="var(--amber)"
              bgColor="var(--amber-bg)"
            />
            <KpiCard
              title="Vencidas"
              value={ap.vencidas}
              isCurrency={false}
              icon={AlertCircle}
              color="var(--red)"
              bgColor="var(--red-bg)"
            />
            <KpiCard
              title="Monto Aprobado"
              value={ap.monto_aprobado}
              icon={CheckCircle}
              color="var(--blue)"
              bgColor="var(--blue-bg)"
            />
            <KpiCard
              title="Monto Pagado"
              value={ap.monto_pagado}
              icon={CreditCard}
              color="var(--violet)"
              bgColor="var(--violet-bg)"
            />
          </div>
        )}

        {showAR && filtro === "CLIENTES" && (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
            <KpiCard
              title="Cant. Facturas"
              value={ar.total_facturas}
              isCurrency={false}
              icon={FileText}
              color="var(--blue)"
              bgColor="var(--blue-bg)"
            />
            <KpiCard
              title="Total Facturas"
              value={ar.monto_total}
              icon={DollarSign}
              color="var(--accent)"
              bgColor="var(--accent-bg)"
            />
            <KpiCard
              title="Pendientes"
              value={ar.pendientes}
              isCurrency={false}
              icon={AlertCircle}
              color="var(--amber)"
              bgColor="var(--amber-bg)"
            />
            <KpiCard
              title="Vencidas"
              value={ar.vencidas}
              isCurrency={false}
              icon={AlertCircle}
              color="var(--red)"
              bgColor="var(--red-bg)"
            />
            <KpiCard
              title="Monto Cobrado"
              value={ar.monto_cobrado}
              icon={CreditCard}
              color="var(--violet)"
              bgColor="var(--violet-bg)"
            />
          </div>
        )}

        {/* Fila 1 de gráficas: Tendencia (Area+Line) + Radar comparativo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-[var(--bg-panel)] p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold text-[var(--text-h)] text-sm mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
              Tendencia Mensual — Monto AP vs AR
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={tendenciaCombinada}
                margin={{ top: 20, right: 10, left: 0, bottom: 0 }}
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
                {showAP && (
                  <Area
                    type="monotone"
                    dataKey="montoAP"
                    name="Proveedores (AP)"
                    stroke="#C1554A"
                    fill="#C1554A"
                    fillOpacity={0.25}
                  />
                )}
                {showAR && (
                  <Area
                    type="monotone"
                    dataKey="montoAR"
                    name="Clientes (AR)"
                    stroke="#3FAE85"
                    fill="#3FAE85"
                    fillOpacity={0.25}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-[var(--bg-panel)] p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold text-[var(--text-h)] text-sm mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[var(--accent)]" />
              Comparativo Proveedores vs Clientes (normalizado)
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis
                  dataKey="metrica"
                  tick={{ fontSize: 12, fill: "#8B96A5" }}
                />
                <PolarRadiusAxis tick={{ fontSize: 10, fill: "#8B96A5" }} />
                <Radar
                  name="Proveedores"
                  dataKey="Proveedores"
                  stroke="#C1554A"
                  fill="#C1554A"
                  fillOpacity={0.35}
                />
                <Radar
                  name="Clientes"
                  dataKey="Clientes"
                  stroke="#3FAE85"
                  fill="#3FAE85"
                  fillOpacity={0.35}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fila 2: Barras horizontales top entidades + donas estado/categoría */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-[var(--bg-panel)] p-6 rounded-xl border border-[var(--border)]">
            <h3 className="font-semibold text-[var(--text-h)] text-sm mb-4">
              {filtro === "CLIENTES"
                ? "Top Clientes por Monto"
                : filtro === "PROVEEDORES"
                  ? "Top Proveedores por Monto"
                  : "Top Entidades por Monto (AP+AR)"}
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={topEntidades}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "#8B96A5" }}
                  tickFormatter={formatMoneyShort}
                />
                <YAxis
                  type="category"
                  dataKey="nombre"
                  width={140}
                  tick={{ fontSize: 11, fill: "#8B96A5" }}
                />
                <Tooltip
                  formatter={(v) => `$${v.toLocaleString()}`}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Bar dataKey="monto" radius={[0, 4, 4, 0]}>
                  {topEntidades.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={entry.tipo === "Cliente" ? "#3FAE85" : "#C1554A"}
                    />
                  ))}
                  <LabelList
                    dataKey="monto"
                    position="right"
                    formatter={formatMoneyShort}
                    style={{ fill: "#8B96A5", fontSize: 11 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {showAP && (
              <div className="bg-[var(--bg-panel)] p-4 rounded-xl border border-[var(--border)]">
                <h4 className="font-semibold text-[var(--text-h)] text-sm mb-3">
                  Proveedores — Por Estado
                </h4>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart
                    margin={{ top: 20, right: 20, bottom: 10, left: 20 }}
                  >
                    <Pie
                      data={apCharts?.by_status}
                      dataKey="cantidad"
                      nameKey="estado"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {apCharts?.by_status?.map((entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % 5]} />
                      ))}
                    </Pie>
                    <Legend
                      wrapperStyle={{ fontSize: 10 }}
                      formatter={(v) => (
                        <span style={{ color: "#8B96A5" }}>{v}</span>
                      )}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {showAR && (
              <div className="bg-[var(--bg-panel)] p-4 rounded-xl border border-[var(--border)]">
                <h4 className="font-semibold text-[var(--text-h)] text-sm mb-3">
                  Clientes — Por Estado
                </h4>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart
                    margin={{ top: 20, right: 20, bottom: 10, left: 20 }}
                  >
                    <Pie
                      data={arCharts?.by_status}
                      dataKey="cantidad"
                      nameKey="estado"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {arCharts?.by_status?.map((entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % 5]} />
                      ))}
                    </Pie>
                    <Legend
                      wrapperStyle={{ fontSize: 10 }}
                      formatter={(v) => (
                        <span style={{ color: "#8B96A5" }}>{v}</span>
                      )}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {showAP && (
              <div className="bg-[var(--bg-panel)] p-4 rounded-xl border border-[var(--border)]">
                <h4 className="font-semibold text-[var(--text-h)] text-sm mb-3">
                  Proveedores — Por Categoría
                </h4>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart
                    margin={{ top: 20, right: 20, bottom: 10, left: 20 }}
                  >
                    <Pie
                      data={apCharts?.by_category}
                      dataKey="cantidad"
                      nameKey="categoria"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {apCharts?.by_category?.map((entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % 5]} />
                      ))}
                    </Pie>
                    <Legend
                      wrapperStyle={{ fontSize: 10 }}
                      formatter={(v) => (
                        <span style={{ color: "#8B96A5" }}>{v}</span>
                      )}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            {showAR && (
              <div className="bg-[var(--bg-panel)] p-4 rounded-xl border border-[var(--border)]">
                <h4 className="font-semibold text-[var(--text-h)] text-sm mb-3">
                  Clientes — Por Categoría
                </h4>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart
                    margin={{ top: 20, right: 20, bottom: 10, left: 20 }}
                  >
                    <Pie
                      data={arCharts?.by_category}
                      dataKey="cantidad"
                      nameKey="categoria"
                      cx="50%"
                      cy="50%"
                      outerRadius={52}
                      label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                    >
                      {arCharts?.by_category?.map((entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % 5]} />
                      ))}
                    </Pie>
                    <Legend
                      wrapperStyle={{ fontSize: 10 }}
                      formatter={(v) => (
                        <span style={{ color: "#8B96A5" }}>{v}</span>
                      )}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Tabla facturas de Proveedores */}
        {showAP && (
          <div className="bg-[var(--bg-panel)] rounded-xl border border-[var(--border)] p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-h)] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[var(--red)]" />
                Facturas de Proveedores (AP)
              </h3>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[rgba(148,163,184,0.18)] bg-[rgba(15,23,42,0.72)] text-[var(--text-h)] text-sm font-medium shadow-sm">
                <span className="text-[var(--text-h)]">
                  {apInvoices.length} facturas
                </span>
                <span className="text-[rgba(148,163,184,0.45)]">·</span>
                <span className="font-semibold text-[var(--accent)]">
                  ${totalAPMonto.toLocaleString()}
                </span>
                <span className="text-[rgba(148,163,184,0.45)]">·</span>
                <span className="text-[var(--text)]">{pctAP}% del total</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-sm">
                <colgroup>
                  <col className="w-[6%]" />
                  <col className="w-[15%]" />
                  <col className="w-[22%]" />
                  <col className="w-[13%]" />
                  <col className="w-[15%]" />
                  <col className="w-[15%]" />
                  <col className="w-[14%]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      N°
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Número
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Proveedor
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Días Vto.
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {apInvoices.map((inv, idx) => (
                    <tr
                      key={inv.invoice_id}
                      className="hover:bg-[var(--bg-panel-2)] cursor-pointer transition-colors"
                      onClick={() =>
                        (window.location.href = `/invoice/${inv.invoice_id}`)
                      }
                    >
                      <td className="px-4 py-3 text-[var(--text)] font-mono">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 text-[var(--accent)] font-medium font-mono truncate">
                        {inv.numero_factura}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-h)] truncate">
                        {inv.supplier_name}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--text-h)] font-mono">
                        ${Number(inv.total || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="stamp"
                          style={{
                            color: ESTADO_COLOR[inv.estado] || "var(--text)",
                          }}
                        >
                          {inv.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--text)] truncate">
                        {inv.categoria}
                      </td>
                      <td
                        className="px-4 py-3 font-medium font-mono"
                        style={{
                          color:
                            inv.dias_vencimiento < 0
                              ? "var(--red)"
                              : inv.dias_vencimiento <= 7
                                ? "var(--amber)"
                                : "var(--accent)",
                        }}
                      >
                        {inv.dias_vencimiento !== null
                          ? `${inv.dias_vencimiento}d`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--border)] font-semibold">
                    <td className="px-4 py-3 text-[var(--text-h)]" colSpan={3}>
                      Total Proveedores
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--text-h)]">
                      ${totalAPMonto.toLocaleString()}
                    </td>
                    <td className="px-4 py-3" colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Tabla facturas de Clientes */}
        {showAR && (
          <div className="bg-[var(--bg-panel)] rounded-xl border border-[var(--border)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text-h)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--accent)]" />
                Facturas de Clientes (AR)
              </h3>
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[rgba(148,163,184,0.18)] bg-[rgba(15,23,42,0.72)] text-[var(--text-h)] text-sm font-medium shadow-sm">
                <span className="text-[var(--text-h)]">
                  {arInvoices.length} facturas
                </span>
                <span className="text-[rgba(148,163,184,0.45)]">·</span>
                <span className="font-semibold text-[var(--accent)]">
                  ${totalARMonto.toLocaleString()}
                </span>
                <span className="text-[rgba(148,163,184,0.45)]">·</span>
                <span className="text-[var(--text)]">{pctAR}% del total</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-sm">
                <colgroup>
                  <col className="w-[6%]" />
                  <col className="w-[15%]" />
                  <col className="w-[22%]" />
                  <col className="w-[13%]" />
                  <col className="w-[15%]" />
                  <col className="w-[15%]" />
                  <col className="w-[14%]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      N°
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Número
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Categoría
                    </th>
                    <th className="px-4 py-3 text-left text-[11px] font-medium text-[var(--text)] uppercase tracking-wider">
                      Días Vto.
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {arInvoices.map((inv, idx) => (
                    <tr
                      key={inv.invoice_id}
                      className="hover:bg-[var(--bg-panel-2)] cursor-pointer transition-colors"
                      onClick={() =>
                        (window.location.href = `/sales-invoice/${inv.invoice_id}`)
                      }
                    >
                      <td className="px-4 py-3 text-[var(--text)] font-mono">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 text-[var(--accent)] font-medium font-mono truncate">
                        {inv.numero_factura}
                      </td>
                      <td className="px-4 py-3 text-[var(--text-h)] truncate">
                        {inv.customer_name}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--text-h)] font-mono">
                        ${Number(inv.total || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="stamp"
                          style={{
                            color: ESTADO_COLOR[inv.estado] || "var(--text)",
                          }}
                        >
                          {inv.estado}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[var(--text)] truncate">
                        {inv.categoria}
                      </td>
                      <td
                        className="px-4 py-3 font-medium font-mono"
                        style={{
                          color:
                            inv.dias_vencimiento < 0
                              ? "var(--red)"
                              : inv.dias_vencimiento <= 7
                                ? "var(--amber)"
                                : "var(--accent)",
                        }}
                      >
                        {inv.dias_vencimiento !== null
                          ? `${inv.dias_vencimiento}d`
                          : "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--border)] font-semibold">
                    <td className="px-4 py-3 text-[var(--text-h)]" colSpan={3}>
                      Total Clientes
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--text-h)]">
                      ${totalARMonto.toLocaleString()}
                    </td>
                    <td className="px-4 py-3" colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </main>
      <ChatWidget />
    </div>
  );
};

export default Dashboard;
