"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronDown,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/logo";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Proyek", icon: FolderKanban },
  { href: "/clients", label: "Klien", icon: Users },
  { href: "/analytics", label: "Analitik", icon: BarChart3 },
  { href: "/assistant", label: "Asisten AI", icon: Sparkles },
  { href: "/notifications", label: "Notifikasi", icon: Bell },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

interface ShellUser {
  name: string;
  email: string;
  avatarUrl?: string | null;
}

export function AppShell({
  children,
  user,
  workspaceName,
  unreadCount,
}: {
  children: React.ReactNode;
  user: ShellUser;
  workspaceName: string;
  unreadCount: number;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <SidebarContent
          workspaceName={workspaceName}
          user={user}
          unreadCount={unreadCount}
        />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sidebar text-sidebar-foreground shadow-2xl">
            <button
              type="button"
              aria-label="Tutup menu"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
            <SidebarContent
              workspaceName={workspaceName}
              user={user}
              unreadCount={unreadCount}
              onNavigate={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="lg:col-start-2">
        <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground lg:hidden"
                aria-label="Buka menu"
              >
                <Menu className="size-4" />
              </button>
              <div className="hidden text-sm text-muted-foreground sm:block">
                Workspace
                <span className="mx-2 text-border">/</span>
                <span className="font-medium text-foreground">{workspaceName}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/projects/new">
                  <Plus />
                  Proyek baru
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="icon"
                className="relative size-9"
              >
                <Link href="/notifications" aria-label="Notifikasi">
                  <Bell className="size-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-1 -top-1 inline-flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
              </Button>

              <UserMenu user={user} />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  workspaceName,
  user,
  unreadCount,
  onNavigate,
}: {
  workspaceName: string;
  user: ShellUser;
  unreadCount: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex h-16 items-center px-5">
        <Logo href="/dashboard" inverted />
      </div>

      <div className="mx-3 mt-2 rounded-xl border border-white/10 bg-white/[0.04] p-3">
        <p className="text-[11px] uppercase tracking-wider text-white/40">Workspace</p>
        <p className="mt-1 truncate text-sm font-medium text-white">{workspaceName}</p>
      </div>

      <nav className="mt-5 flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-white/10 font-medium text-white"
                  : "text-white/60 hover:bg-white/5 hover:text-white",
              )}
            >
              <item.icon
                className={cn(
                  "size-4",
                  active ? "text-pine-300" : "text-white/40 group-hover:text-white/70",
                )}
              />
              <span className="flex-1">{item.label}</span>
              {item.href === "/notifications" && unreadCount > 0 ? (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-pine-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <Avatar name={user.name} src={user.avatarUrl} className="bg-white/10 text-white" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-white/45">{user.email}</p>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              aria-label="Keluar"
              className="rounded-md p-1.5 text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg border border-border bg-card p-1 pr-2 text-left shadow-sm transition-colors hover:bg-muted"
        >
          <Avatar name={user.name} src={user.avatarUrl} className="size-7" />
          <span className="hidden max-w-28 truncate text-xs font-medium sm:block">
            {user.name}
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 h-px bg-border" />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings />
            Pengaturan akun
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/notifications">
            <Bell />
            Notifikasi
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator className="my-1 h-px bg-border" />
        <form action={signOut}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full text-red-600">
              <LogOut />
              Keluar
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
