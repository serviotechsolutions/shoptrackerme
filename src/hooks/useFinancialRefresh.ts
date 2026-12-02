import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Existing table realtime plus a focused fallback for a missed websocket event. */
export function useFinancialRefresh(refresh: () => void) {
  const latest = useRef(refresh);
  latest.current = refresh;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => latest.current(), 250);
    };
    const channel = supabase.channel(`financial-refresh-${crypto.randomUUID()}`);
    for (const table of ["products", "sales", "payments", "goods_received_notes", "purchase_orders"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, schedule);
    }
    channel.subscribe();
    window.addEventListener("shoptracker:financial-change", schedule);
    window.addEventListener("focus", schedule);
    const interval = setInterval(() => { if (!document.hidden) schedule(); }, 60000);
    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("shoptracker:financial-change", schedule);
      window.removeEventListener("focus", schedule);
      void supabase.removeChannel(channel);
    };
  }, []);
}