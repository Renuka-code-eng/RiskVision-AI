import * as React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { NAVIGATION_GROUPS } from '@/constants/navigation';
import { useAppContext } from '@/contexts/AppContext';
import { useAuth } from '@/contexts/AuthContext';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Tooltip } from '@/components/common/Tooltip';
import { cn } from '@/utils/cn';

export function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
  } = useAppContext();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  const userDisplay =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Risk Analyst';
  const userInitials = userDisplay
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // Close mobile drawer when navigating
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const sidebarContent = (isMobile: boolean) => {
    const collapsed = !isMobile && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-white border-r border-[#E5EAF1]">
        {/* Brand header */}
        <div
          className={cn(
            'flex h-16 items-center border-b border-[#E5EAF1] px-4 shrink-0',
            collapsed ? 'justify-center' : 'justify-between'
          )}
        >
          <NavLink to="/" className="focus:outline-none">
            <BrandLogo collapsed={collapsed} />
          </NavLink>

          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-[8px] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172033] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Collapse sidebar"
                className="rounded-[8px] p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#172033] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          aria-label="Primary Sidebar Navigation"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
        >
          {NAVIGATION_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              {!collapsed ? (
                <div className="px-2.5 pb-1 text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  {group.title}
                </div>
              ) : (
                <div className="mx-auto my-2 h-px w-6 bg-[#E5EAF1]" />
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const linkEl = (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-[13px] font-medium transition-colors min-h-[38px]',
                        collapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-[#2563EB] text-white shadow-xs'
                          : 'text-[#64748B] hover:bg-[#F7F9FC] hover:text-[#172033]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            isActive
                              ? 'text-white'
                              : 'text-[#64748B] group-hover:text-[#172033]'
                          )}
                          aria-hidden="true"
                        />
                        {!collapsed && (
                          <span className="flex-1 truncate">{item.label}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                );

                if (collapsed) {
                  return (
                    <Tooltip key={item.id} content={item.label} side="right">
                      {linkEl}
                    </Tooltip>
                  );
                }

                return linkEl;
              })}
            </div>
          ))}
        </nav>

        {/* Bottom user profile & expand button */}
        <div className="border-t border-[#E5EAF1] p-3 shrink-0 space-y-2">
          {collapsed && !isMobile && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Expand sidebar"
              className="flex w-full items-center justify-center rounded-[10px] border border-[#E5EAF1] py-2 text-[#64748B] hover:bg-[#F7F9FC] hover:text-[#172033] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          <NavLink
            to="/settings"
            className={cn(
              'flex items-center gap-2.5 rounded-[10px] p-2 transition-colors hover:bg-[#F7F9FC]',
              collapsed && 'justify-center'
            )}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB]/10 text-xs font-bold text-[#2563EB]">
              {userInitials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#172033]">
                  {userDisplay}
                </p>
                <p className="truncate text-[11px] text-[#94A3B8]">
                  {isAuthenticated ? user?.email : 'Preview Workspace'}
                </p>
              </div>
            )}
          </NavLink>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 ease-in-out',
          sidebarCollapsed ? 'w-[76px]' : 'w-[260px]'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#172033]/35 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full">
            {sidebarContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
