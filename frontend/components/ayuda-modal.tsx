"use client";

import * as React from "react";
import { CircleHelpIcon, SendIcon } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar";
import { createSupabaseBrowserClient } from "@/lib/client";
import type { User } from "@supabase/supabase-js";

export function AyudaModal({ user }: { user: User }) {
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [mensaje, setMensaje] = React.useState("");
  const [enviando, setEnviando] = React.useState(false);
  const [enviado, setEnviado] = React.useState(false);

  React.useEffect(() => { setMounted(true); }, []);

  async function handleEnviar() {
    if (!mensaje.trim()) return;
    setEnviando(true);

    const supabase = createSupabaseBrowserClient();
    await supabase.from("sugerencias").insert({
      email: user.email ?? "",
      mensaje: mensaje.trim(),
    });

    setEnviando(false);
    setEnviado(true);
    setMensaje("");
    setTimeout(() => {
      setEnviado(false);
      setOpen(false);
    }, 2000);
  }

  if (!mounted) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton className="cursor-pointer">
          <CircleHelpIcon />
          <span>Ayuda</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SidebarMenuItem>
        <SheetTrigger asChild>
          <SidebarMenuButton className="cursor-pointer">
            <CircleHelpIcon />
            <span>Ayuda</span>
          </SidebarMenuButton>
        </SheetTrigger>
      </SidebarMenuItem>
      <SheetContent side="left" className="p-6">
        <SheetHeader className="text-left px-0">
          <SheetTitle>¿En qué podemos mejorar?</SheetTitle>
          <SheetDescription className="px-0">
            Envíanos tus sugerencias o reporta un problema. Te respondemos
            pronto.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-3">
          <textarea
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="Escribe tu sugerencia o comentario..."
            rows={4}
            className="w-full rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <button
            onClick={handleEnviar}
            disabled={!mensaje.trim() || enviando || enviado}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-50 ${enviando || enviado ? "cursor-not-allowed" : "cursor-pointer bg-[#171717]"}`}
          >
            {enviado ? (
              "¡Gracias por tu mensaje!"
            ) : (
              <>
                <SendIcon className="w-4 h-4" />
                {enviando ? "Enviando..." : "Enviar sugerencia"}
              </>
            )}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
