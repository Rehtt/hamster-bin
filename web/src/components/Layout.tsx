import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { LayoutDashboard, Package, ClipboardList, FolderTree, History, Menu, X, PanelLeftClose, PanelLeftOpen, LogOut, Sparkles } from 'lucide-react';
import { cn } from '../utils/cn';
import { useAuth } from '../context/useAuth';
import { ThemeSelect } from './ThemeSelect';
import { Button } from './ui/Button';
import { useTasks, taskPending } from '../context/tasks';

const navItems = [
  { name: '仪表盘', href: '/', icon: LayoutDashboard },
  { name: '元件管理', href: '/components', icon: Package },
  { name: '预入库', href: '/pre-stocks', icon: ClipboardList },
  { name: '分类管理', href: '/categories', icon: FolderTree },
  { name: '任务中心', href: '/tasks', icon: Sparkles },
  { name: '库存记录', href: '/logs', icon: History },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarPreference, setSidebarPreference] = useState<boolean | null>(() => {
    try {
      const saved = localStorage.getItem('hamster-sidebar-collapsed');
      return saved === 'true' ? true : saved === 'false' ? false : null;
    } catch {
      return null;
    }
  });
  const [wideScreen, setWideScreen] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 1280px)').matches);
  const collapsed = sidebarPreference ?? !wideScreen;
  const location = useLocation();
  const navigate = useNavigate();
  const { authEnabled, isAuthenticated, username, logout } = useAuth();
  const { tasks } = useTasks();
  const running = Object.values(tasks).filter(taskPending).length;
  const current = navItems.find(item => item.href === location.pathname)?.name || '库存管理';
  const taskLabel = running ? `${running} 项解析中` : '任务中心';

  useEffect(() => { document.title = `${current} · Hamster Bin`; }, [current]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1280px)');
    const update = () => setWideScreen(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia('(min-width: 768px)');
    const closeDrawer = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener('change', closeDrawer);
    return () => desktop.removeEventListener('change', closeDrawer);
  }, [mobileOpen]);

  const toggleSidebar = () => {
    const next = !collapsed;
    setSidebarPreference(next);
    try { localStorage.setItem('hamster-sidebar-collapsed', String(next)); } catch { /* 保留会话选择 */ }
  };

  const nav = (compact: boolean) => <>
    <Link to="/" aria-label="Hamster Bin 首页" title={compact ? 'Hamster Bin' : undefined} onClick={() => setMobileOpen(false)} className={cn('flex h-16 shrink-0 items-center gap-3 border-b px-5', compact && 'justify-center px-2')}>
      <img src="/logo.svg" alt="" className="size-8 shrink-0" />
      {!compact && <span className="text-lg font-semibold tracking-tight">Hamster Bin</span>}
    </Link>
    <nav aria-label="主导航" className={cn('min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4', compact && 'px-2')}>
      {navItems.map(item => <Link key={item.href} to={item.href} aria-label={item.name} aria-current={location.pathname === item.href ? 'page' : undefined} title={compact ? item.name : undefined} onClick={() => setMobileOpen(false)} className={cn('relative flex min-h-11 items-center gap-3 rounded-md px-3 transition-colors', compact && 'justify-center px-0', location.pathname === item.href ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
        <item.icon className="size-[18px] shrink-0" />
        {!compact && <span>{item.name}</span>}
        {item.href === '/tasks' && running > 0 && (compact ? <span aria-label={`${running} 项解析中`} className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary" /> : <span className="ml-auto rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{running}</span>)}
      </Link>)}
    </nav>
    {authEnabled && isAuthenticated && <div className="shrink-0 border-t p-3">
      {!compact && <p className="truncate px-3 pb-2 text-xs text-muted-foreground">{username || '管理员'}</p>}
      <Button variant="ghost" className={cn('w-full justify-start text-muted-foreground', compact && 'justify-center px-0')} aria-label="退出登录" title={compact ? '退出登录' : undefined} onClick={async () => { await logout(); navigate('/login'); }}>
        <LogOut className="size-4 shrink-0" />{!compact && <span className="ml-3">退出登录</span>}
      </Button>
    </div>}
  </>;

  return <div className="min-h-dvh">
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-md focus:bg-card focus:p-3">跳到主要内容</a>
    <aside className={cn('fixed inset-y-0 left-0 z-30 hidden min-h-0 flex-col border-r bg-card md:flex', collapsed ? 'w-[72px]' : 'w-60')}>
      {nav(collapsed)}
      <Button variant="ghost" className="m-3 shrink-0 border" onClick={toggleSidebar} aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'} title={collapsed ? '展开侧边栏' : undefined}>
        {collapsed ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="mr-2 size-4" />收起侧边栏</>}
      </Button>
    </aside>
    <div className={cn('flex min-h-dvh min-w-0 flex-col', collapsed ? 'md:ml-[72px]' : 'md:ml-60')}>
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur-sm sm:h-16 sm:gap-3 sm:px-6 xl:px-8">
        <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
          <Dialog.Trigger asChild><Button variant="ghost" size="icon" aria-label="打开导航" className="shrink-0 md:hidden"><Menu className="size-5" /></Button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 md:hidden" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 flex min-h-0 w-72 max-w-[85vw] flex-col bg-card shadow-xl md:hidden">
              <Dialog.Title className="sr-only">导航</Dialog.Title>
              <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="关闭导航" className="absolute right-2 top-3"><X className="size-4" /></Button></Dialog.Close>
              {nav(false)}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <span className="hidden text-xs text-muted-foreground lg:inline">工作空间</span>
        <span className="hidden text-muted-foreground/40 lg:inline">/</span>
        <Link to="/" className="flex-1 truncate font-semibold md:hidden">Hamster Bin</Link>
        <span className="hidden min-w-0 flex-1 truncate text-sm font-medium md:block">{current}</span>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link to="/tasks" aria-label={taskLabel} title={taskLabel} className="relative flex size-10 items-center justify-center gap-2 rounded-md text-xs text-muted-foreground hover:bg-muted sm:w-auto sm:px-3">
            <Sparkles className="size-4 shrink-0" />
            <span className="hidden whitespace-nowrap sm:inline">{taskLabel}</span>
            {running > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary sm:static" />}
          </Link>
          <ThemeSelect />
          {authEnabled && isAuthenticated && <div className="ml-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary" title={username || '管理员'}>{username?.slice(0, 1).toUpperCase() || 'HB'}</div>}
        </div>
      </header>
      <main id="main-content" className="mx-auto w-full min-w-0 max-w-[1800px] flex-1 p-4 sm:p-6 xl:p-8">{children}</main>
    </div>
  </div>;
}
