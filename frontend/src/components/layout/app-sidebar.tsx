import { useQuery } from "@tanstack/react-query";
import {
  BookOpenIcon,
  FileTextIcon,
  LogOutIcon,
  ReceiptTextIcon,
} from "lucide-react";
import { Link, useLocation } from "react-router";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { accountsQuery } from "@/features/accounts/queries";
import { currentUserQuery } from "@/features/auth/queries";
import { useDocuments } from "@/features/documents/queries";
import { signOut } from "@/lib/session";

export function AppSidebar() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const documents = useDocuments();
  const accounts = useQuery(accountsQuery);
  const user = useQuery(currentUserQuery);

  const links = [
    {
      to: "/",
      label: "Documents",
      Icon: FileTextIcon,
      count: documents.data?.length,
      isActive: pathname === "/" || pathname.startsWith("/documents/"),
    },
    {
      to: "/accounts",
      label: "GL accounts",
      Icon: BookOpenIcon,
      count: accounts.data?.length,
      isActive: pathname === "/accounts",
    },
  ];

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link to="/" onClick={() => setOpenMobile(false)} />}
            >
              <ReceiptTextIcon />
              <div className="flex flex-col">
                <span className="font-medium">Invoice Review</span>
                <span className="text-xs text-muted-foreground">
                  Northstar Facilities
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {links.map(({ to, label, Icon, count, isActive }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    isActive={isActive}
                    render={
                      <Link
                        to={to}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setOpenMobile(false)}
                      />
                    }
                  >
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                  {count !== undefined && (
                    <SidebarMenuBadge>{count}</SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        {user.data && (
          <p
            className="truncate px-2 text-xs text-muted-foreground"
            title={user.data.email}
          >
            {user.data.email}
          </p>
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut}>
              <LogOutIcon />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
