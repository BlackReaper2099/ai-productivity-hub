import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarCheck, LayoutDashboard, MessagesSquare, Search, Settings } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { isConfigured, PROVIDERS } from "@/lib/ai";
import { settingsStore } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const NAV = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard },
  { title: "Task Planner", to: "/planner", icon: CalendarCheck },
  { title: "Research Assistant", to: "/research", icon: Search },
  { title: "Chatbot", to: "/chat", icon: MessagesSquare },
] as const;

export function AppSidebar() {
  const { state, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed";
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const settings = useStore(settingsStore);
  const ready = isConfigured(settings);
  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <Link to="/" onClick={close} className="flex items-center gap-3 px-1 py-2">
          <BrandMark className="size-8" />
          {!collapsed && (
            <span className="font-display text-sm font-semibold leading-tight">
              AI Workplace
              <br />
              <span className="text-muted-foreground">Productivity Assistant</span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={isActive(item.to)} tooltip={item.title}>
                    <Link to={item.to} onClick={close}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/settings")} tooltip="Settings">
              <Link to="/settings" onClick={close}>
                <Settings />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {!collapsed && (
          <div className="flex items-center gap-2 rounded-lg border border-sidebar-border px-3 py-2 text-xs text-muted-foreground">
            <span className={cn("size-2 rounded-full", ready ? "bg-success" : "bg-warning")} />
            {ready ? `AI connected · ${PROVIDERS[settings.provider].label}` : "AI not set up"}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
