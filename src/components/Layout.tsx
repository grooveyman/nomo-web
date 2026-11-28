import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import {
  Activity, ChevronsUpDown, Download, FlaskConical, Gauge, Hash, Layers, LogOut, Moon, Network, ScrollText,
  ShieldCheck, Sun, Target, type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/api/types';
import { Api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader,
  SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail,
  SidebarTrigger, useSidebar,
} from '@/components/ui/sidebar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LogoMark } from './Logo';
import { ServerStatus } from './HealthBanner';
import { ThemeToggle } from './theme';

interface NavItem { to: string; label: string; icon: LucideIcon; roles?: Role[]; badge?: 'review' }
interface NavGroup { label: string; items: NavItem[] }

const NAV: NavGroup[] = [
  {
    label: 'Monitor',
    items: [
      { to: '/', label: 'Overview', icon: Gauge },
      { to: '/alerts', label: 'Live alerts', icon: Activity },
      { to: '/numbers', label: 'Numbers', icon: Hash },
      { to: '/network', label: 'Network', icon: Network, roles: ['ADMIN', 'REVIEWER'] },
    ],
  },
  {
    label: 'Rules',
    items: [
      { to: '/review', label: 'Review queue', icon: ShieldCheck, roles: ['ADMIN', 'REVIEWER'], badge: 'review' },
      { to: '/sequences', label: 'Sequences', icon: Layers, roles: ['ADMIN', 'REVIEWER'] },
      { to: '/tactics', label: 'Tactics', icon: Target },
    ],
  },
  {
    label: 'Data',
    items: [
      { to: '/exports', label: 'Telco reports', icon: Download },
      { to: '/audit', label: 'Audit log', icon: ScrollText, roles: ['ADMIN'] },
      { to: '/demo', label: 'Demo control', icon: FlaskConical, roles: ['ADMIN'] },
    ],
  },
];

export const PAGE_TITLES: Record<string, string> = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.to, i.label])));

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function UserMenu() {
  const { user, logout } = useAuth();
  const { isMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  if (!user) return null;
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg text-xs">{initials(user.name)}</AvatarFallback>
              </Avatar>
              <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {user.role.charAt(0) + user.role.slice(1).toLowerCase()}
                  {user.provider ? ` · ${user.provider}` : ''}
                </span>
              </span>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-60 rounded-lg" side={isMobile ? 'bottom' : 'right'} align="end" sideOffset={6}>
            <DropdownMenuLabel className="font-normal">
              <div className="grid gap-0.5">
                <span className="font-medium">{user.name}</span>
                <span className="text-xs text-muted-foreground">{user.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem onSelect={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
                {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
                {resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={logout}>
              <LogOut /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function AppSidebar() {
  const { user, hasRole } = useAuth();
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const canReview = hasRole('ADMIN', 'REVIEWER');
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: Api.stats, refetchInterval: 10_000, enabled: canReview });
  const waiting = stats ? stats.pending_corrections + stats.open_candidates + stats.open_appeals : 0;

  const isActive = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(to + '/'));

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/">
                <LogoMark />
                <span className="grid flex-1 text-left leading-tight">
                  <span className="font-semibold tracking-tight">Nomo</span>
                  <span className="text-xs text-muted-foreground">MoMo Fraud Shield</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.roles || (user && i.roles.includes(user.role)));
          if (!items.length) return null;
          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={isActive(item.to)} tooltip={item.label}>
                        <NavLink to={item.to} end={item.to === '/'} onClick={() => setOpenMobile(false)}>
                          <item.icon />
                          <span>{item.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                      {item.badge === 'review' && waiting > 0 && <SidebarMenuBadge className="tabular">{waiting}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function Header() {
  const { pathname } = useLocation();
  const title = pathname.startsWith('/numbers/') ? 'Number' : PAGE_TITLES[pathname] ?? '';
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 rounded-t-xl border-b bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <span className="ml-1 border-l pl-3 text-sm font-medium">{title}</span>
      <div className="ml-auto flex items-center gap-2">
        <ServerStatus />
        <ThemeToggle />
      </div>
    </header>
  );
}

export function Layout() {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
