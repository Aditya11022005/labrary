import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sun, Moon, Globe, User, Bell, Menu } from 'lucide-react';
import api from '../utils/api';

const Navbar = ({ onToggleSidebar }) => {
  const { t, i18n } = useTranslation();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // Sync theme
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Fetch alerts/notifications count
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await api.get('/dashboard');
        if (data.success) {
          if (data.data.isMember) {
            // Unread count based on reservations or outstanding fines
            setUnreadNotifications(data.data.kpis.outstandingFines > 0 ? 1 : 0);
          } else {
            // Count low stock + overdue items
            const count = data.data.lowStockBooks.length + data.data.overdueList.length;
            setUnreadNotifications(count);
          }
        }
      } catch (err) {
        console.error('Failed to load dashboard notifications');
      }
    };
    fetchDashboard();
  }, []);

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'en' ? 'mr' : 'en';
    i18n.changeLanguage(nextLang);
  };

  return (
    <header className="h-16 border-b border-border bg-card flex items-center justify-between px-4 md:px-8 select-none">
      <div className="flex items-center gap-3">
        {/* Hamburger Menu Toggle on Mobile */}
        <button
          onClick={onToggleSidebar}
          className="p-2 -ml-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground md:hidden transition-colors"
          title="Toggle Navigation Menu"
        >
          <Menu size={20} />
        </button>
        
        <h2 className="text-sm font-semibold text-muted-foreground capitalize truncate max-w-[180px] sm:max-w-none">
          {t('welcome')}, <span className="text-foreground font-bold">{user.name || 'User'}</span>
        </h2>
      </div>

      <div className="flex items-center gap-4">
        {/* Language selector */}
        <button
          onClick={toggleLanguage}
          className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors flex items-center gap-1.5 text-xs font-semibold uppercase"
          title="Toggle Language"
        >
          <Globe size={18} />
          <span>{i18n.language === 'en' ? 'English' : 'मराठी'}</span>
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          title="Toggle Theme"
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* Notifications Icon */}
        <div className="relative">
          <button className="p-2 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <Bell size={18} />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            )}
          </button>
        </div>

        {/* Divider */}
        <div className="w-px h-6 bg-border" />

        {/* User Card */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
            {user.photo ? (
              <img src={user.photo} alt={user.name} className="w-full h-full object-cover rounded-xl" />
            ) : (
              user.name ? user.name.charAt(0).toUpperCase() : <User size={16} />
            )}
          </div>
          <div className="text-left hidden md:block">
            <h4 className="text-xs font-bold leading-none">{user.name}</h4>
            <span className="text-[10px] text-muted-foreground font-medium">{user.email}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
