import { useQuery } from "@tanstack/react-query";
import { LogOutIcon, MenuIcon } from "lucide-react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSidebar } from "@/components/ui/sidebar";
import { currentUserQuery } from "@/features/auth/queries";
import { signOut } from "@/lib/session";
import { JumpTo } from "./jump-to";

export function AppHeader() {
  const { setOpenMobile } = useSidebar();
  const email = useQuery(currentUserQuery).data?.email;

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3 md:pl-4">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Open menu"
        className="md:hidden"
        onClick={() => setOpenMobile(true)}
      >
        <MenuIcon />
      </Button>
      <Link to="/" className="flex min-w-0 items-center gap-3 font-medium">
        <img src="/logo.svg" alt="" className="size-6 shrink-0" />
        <span className="truncate">Invoice Review</span>
      </Link>
      <span className="hidden min-w-0 items-center gap-2 text-muted-foreground md:flex">
        <span aria-hidden="true">/</span>
        <span className="truncate">Northstar Facilities</span>
      </span>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <JumpTo />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account"
            className="flex size-8 cursor-pointer items-center justify-center border bg-[#594139] font-medium text-white uppercase outline-none focus-visible:border-ring"
          >
            {email?.[0]}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="truncate">
                {email ?? "Account"}
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={signOut}>
                <LogOutIcon />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
