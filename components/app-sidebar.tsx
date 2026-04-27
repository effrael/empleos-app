"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import {
  LayoutDashboardIcon,
  ListIcon,
  ChartBarIcon,
  Settings2Icon,
  CircleHelpIcon,
  CommandIcon,
  CheckIcon,
  LockIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { User } from "@supabase/supabase-js";

const ONBOARDING_STEPS = [
  { label: "Completa tu perfil", path: "/form" },
  { label: "Activa tu acceso", path: "/checkout" },
];

function OnboardingProgress() {
  const pathname = usePathname();
  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.path === pathname);

  return (
    <div className="px-3 py-3 space-y-1">
      <p className="text-xs font-medium text-muted-foreground mb-2.5 uppercase tracking-wider">
        Tu progreso
      </p>
      {ONBOARDING_STEPS.map((step, i) => {
        const isDone = i < currentIndex;
        const isActive = i === currentIndex;
        return (
          <div key={step.path} className="flex items-center gap-2.5 py-1">
            <span
              className={cn(
                "flex w-5 h-5 rounded-full border-2 items-center justify-center text-xs font-bold shrink-0 transition-colors",
                isDone && "border-primary bg-primary text-primary-foreground",
                isActive && "border-primary text-primary bg-primary/10",
                !isDone &&
                  !isActive &&
                  "border-muted-foreground/30 text-muted-foreground"
              )}
            >
              {isDone ? <CheckIcon className="w-3 h-3" /> : i + 1}
            </span>
            <span
              className={cn(
                "text-xs",
                isActive && "font-semibold text-foreground",
                isDone && "text-muted-foreground line-through",
                !isDone && !isActive && "text-muted-foreground"
              )}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
const data = {
  navMain: [
    {
      title: "Para tí",
      url: "/dashboard/for-you",
      icon: <LayoutDashboardIcon />,
    },
    {
      title: "Todas las convocatorias",
      url: "/dashboard/all-employes",
      icon: <ListIcon />,
    },
    {
      title: "Guardados",
      url: "/dashboard/favs",
      icon: <ChartBarIcon />,
    },
  ],
  navSecondary: [
    {
      title: "Ajustes",
      url: "#",
      icon: <Settings2Icon />,
    },
    {
      title: "Ayuda",
      url: "#",
      icon: <CircleHelpIcon />,
    },
  ],
};

export function AppSidebar({
  user,
  locked = false,
  ...props
}: React.ComponentProps<typeof Sidebar> & { user: User; locked?: boolean }) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <a href="#">
                <CommandIcon className="size-5!" />
                <span className="text-base font-semibold">Acme Inc.</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {locked ? (
          <>
            <OnboardingProgress />
            <SidebarSeparator />
            {/* Navegación visible pero bloqueada */}
            <div className="relative pointer-events-none select-none">
              <div className="opacity-35">
                <NavMain items={data.navMain} />
                <NavSecondary items={data.navSecondary} className="mt-auto" />
              </div>
              {/* Icono de candado flotante sobre la nav */}
              <div className="absolute top-4 right-3 flex items-center gap-1 text-muted-foreground">
                <LockIcon className="w-3.5 h-3.5" />
                <span className="text-xs">Bloqueado</span>
              </div>
            </div>
          </>
        ) : (
          <>
            <NavMain items={data.navMain} />
            <NavSecondary items={data.navSecondary} className="mt-auto" />
          </>
        )}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
