import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { postChat } from "../services/api";

/**
 * ChatWidget — CHAT-G (global) y CHAT-R (por factura AP/AR)
 *
 * Props:
 * - invoiceId: number | null — si es null, funciona en modo global (CHAT-G)
 * - tipo: "AP" | "AR" — solo relevante si invoiceId está presente
 * - title: string — texto del encabezado del panel
 */
function ChatWidget({ invoiceId = null, tipo = "AP", title }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const esModoFactura = invoiceId !== null && invoiceId !== undefined;
  const panelTitle =
    title || (esModoFactura ? "Asistente de Factura" : "Asistente General");

  const entidadLabel = tipo === "AR" ? "Cliente" : "Proveedor";
  const bienvenida = esModoFactura
    ? `¡Hola! Soy tu asistente IA para esta factura de ${entidadLabel}. ¿Tienes alguna duda sobre su estado, vencimiento, líneas o pagos?`
    : "¡Hola! Soy tu asistente IA para el informe de Cuentas por Pagar y por Cobrar. ¿Qué te gustaría saber?";

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const handleSend = async () => {
    const question = input.trim();
    if (!question || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      const invoiceIdParam = esModoFactura && tipo === "AP" ? invoiceId : null;
      const salesInvoiceIdParam =
        esModoFactura && tipo === "AR" ? invoiceId : null;

      const res = await postChat(question, invoiceIdParam, salesInvoiceIdParam);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.data.response },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Ocurrió un error al consultar el asistente. Intenta de nuevo.",
        },
      ]);
    }
    setLoading(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {/* Botón flotante con etiqueta */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 pl-4 pr-5 py-3.5 rounded-full shadow-lg transition-transform hover:scale-105"
        style={{ background: "var(--accent)" }}
      >
        <span className="relative flex h-3 w-3">
          {!open && (
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ background: "white" }}
            />
          )}
          <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
        </span>
        {open ? (
          <X className="w-5 h-5 text-white" />
        ) : (
          <MessageCircle className="w-5 h-5 text-white" />
        )}
        <span className="text-sm font-medium text-white whitespace-nowrap">
          {open ? "Cerrar" : "Pregúntame algo"}
        </span>
      </button>

      {/* Panel de chat */}
      {open && (
        <div className="fixed bottom-24 right-6 z-40 w-96 max-w-[calc(100vw-3rem)] h-[520px] bg-[var(--bg-panel)] border border-[var(--border)] rounded-xl shadow-2xl flex flex-col overflow-hidden">
          <div
            className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between"
            style={{ background: "var(--bg-panel-2)" }}
          >
            <div>
              <p className="text-sm font-semibold text-[var(--text-h)]">
                {panelTitle}
              </p>
              <p className="text-[11px] text-[var(--text)] font-mono">
                {esModoFactura
                  ? `Factura ${tipo} · ID ${invoiceId}`
                  : "Cuentas por Pagar y Cobrar"}
              </p>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-4 py-3 space-y-3"
          >
            {messages.length === 0 && (
              <div className="flex justify-start">
                <div
                  className="max-w-[90%] px-3 py-2 rounded-lg text-sm text-[var(--text-h)] border border-[var(--border)]"
                  style={{ background: "var(--code-bg)" }}
                >
                  {bienvenida}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-lg text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "text-white"
                      : "text-[var(--text-h)] border border-[var(--border)]"
                  }`}
                  style={{
                    background:
                      m.role === "user" ? "var(--accent)" : "var(--code-bg)",
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--code-bg)] flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--text)]" />
                  <span className="text-xs text-[var(--text)]">
                    Pensando...
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 border-t border-[var(--border)] flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu pregunta..."
              rows={1}
              className="flex-1 resize-none px-3 py-2 rounded-lg text-sm bg-[var(--code-bg)] border border-[var(--border)] text-[var(--text-h)] focus:outline-none focus:border-[var(--accent-border)]"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="flex items-center justify-center w-10 h-10 rounded-lg text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              style={{ background: "var(--accent)" }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default ChatWidget;
