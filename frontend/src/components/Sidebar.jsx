import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Boxes,
  ShoppingCart,
  Truck,
  Users,
  Repeat,
  FileBarChart,
  Settings as SettingsIcon,
  LogOut,
  Library,
  History,
  FileText,
  X
} from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const { t } = useTranslation();
  const location = useLocation();
  
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = user.role || 'member';

  const menuItems = [
    {
      title: t('dashboard'),
      path: '/',
      icon: LayoutDashboard,
      roles: ['librarian', 'staff', 'member'],
    },
    {
      title: t('books'),
      path: '/books',
      icon: BookOpen,
      roles: ['librarian', 'staff', 'member'],
    },
    {
      title: t('inventory'),
      path: '/inventory',
      icon: Boxes,
      roles: ['librarian', 'staff'],
    },
    {
      title: t('procurement'),
      path: '/procurement',
      icon: ShoppingCart,
      roles: ['librarian'],
    },
    {
      title: t('suppliers'),
      path: '/suppliers',
      icon: Truck,
      roles: ['librarian', 'staff'],
    },
    {
      title: t('members'),
      path: '/members',
      icon: Users,
      roles: ['librarian', 'staff'],
    },
    {
      title: t('circulation'),
      path: '/circulation',
      icon: Repeat,
      roles: ['librarian', 'staff', 'member'],
    },
    {
      title: t('ledger'),
      path: '/ledger',
      icon: History,
      roles: ['librarian', 'staff', 'member'],
    },
    {
      title: t('sales'),
      path: '/sales',
      icon: FileText,
      roles: ['librarian', 'staff', 'member'],
    },
    {
      title: t('reports'),
      path: '/reports',
      icon: FileBarChart,
      roles: ['librarian', 'staff'],
    },
    {
      title: t('settings'),
      path: '/settings',
      icon: SettingsIcon,
      roles: ['librarian'],
    },
  ];

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  const filteredItems = menuItems.filter((item) => item.roles.includes(role));

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border h-screen flex flex-col justify-between select-none transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="p-6 flex items-center gap-3 border-b border-border relative">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-md shadow-primary/30 shrink-0">
              <Library size={22} className="animate-pulse" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-bold text-lg leading-none tracking-tight font-display truncate">{t('appName')}</h1>
              <span className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider block truncate">{t(`roles.${role}`)}</span>
            </div>
            
            {/* Close Button on Mobile */}
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 bg-muted/50 border border-border text-muted-foreground hover:text-foreground rounded-lg md:hidden transition-colors"
              title="Close Menu"
            >
              <X size={16} />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5 overflow-y-auto max-h-[calc(100vh-180px)]">
            {filteredItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              const Icon = item.icon;

              return (
                <Link key={item.path} to={item.path} onClick={() => setIsOpen(false)}>
                  <div
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon size={18} className={isActive ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'} />
                    <span>{item.title}</span>

                    {isActive && (
                      <motion.div
                        layoutId="activeIndicator"
                        className="absolute right-2 w-1.5 h-6 rounded-full bg-primary-foreground"
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout Action */}
        <div className="p-4 border-t border-border">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut size={18} />
            <span>{t('logout')}</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
