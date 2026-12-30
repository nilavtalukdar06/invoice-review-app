import { Outlet } from "react-router";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";

export function AppLayout() {
  return (
    <SidebarProvider className="flex h-svh min-h-0 flex-col text-sm">
      <AppHeader />
      <div className="flex min-h-0 flex-1">
        <AppSidebar />
        <Outlet />
      </div>
    </SidebarProvider>
  );
}
