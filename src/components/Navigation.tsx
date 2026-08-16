import React, { useState } from 'react';
import { useAuth } from '@/lib/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { NotificationsBell } from '@/components/NotificationsBell';
import { CustomerWithSubscription } from '@/types';
import { useLocale } from '@/hooks/useLocale';

interface NavigationProps {
  title?: string;
  notificationsCustomers?: CustomerWithSubscription[];
}

export const Navigation: React.FC<NavigationProps> = ({
  title = 'The Fitbar Subscribers',
  notificationsCustomers,
}) => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [showDropdown, setShowDropdown] = useState(false);
  const { locale, toggleLocale } = useLocale();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const adminNavItems = [
    { label: locale === 'ar' ? '📊 لوحة التحكم' : '📊 Dashboard', path: '/admin' },
    { label: locale === 'ar' ? '🛒 تسجيل طلب' : '🛒 Take Orders', path: '/admin' },
    { label: locale === 'ar' ? '👥 العملاء' : '👥 Customers', path: '/admin' },
    { label: locale === 'ar' ? '➕ إضافة عميل' : '➕ Add Customer', path: '/admin/customers/new' },
    { label: locale === 'ar' ? '📦 الباقات' : '📦 Packages', path: '/admin/packages' },
    { label: locale === 'ar' ? '📈 التقارير' : '📈 Reports', path: '/admin/reports' },
  ];

  const staffNavItems = [
    { label: locale === 'ar' ? '🛒 خدمة العملاء' : '🛒 Customer Service', path: '/staff' },
    { label: locale === 'ar' ? '👥 العملاء' : '👥 Customers', path: '/admin' },
  ];

  const navItems = user?.role === 'admin' ? adminNavItems : staffNavItems;

  return (
    <>
      {/* Main Navigation */}
      <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <img
                src="/thefitbarlogo.png"
                alt="The Fitbar Logo"
                className="h-10 w-auto"
                onError={(e) => {
                  // Hide logo if it fails to load
                  e.currentTarget.style.display = 'none';
                }}
              />
              <h1 className="text-xl font-semibold text-gray-900">{title}</h1>

              {/* Role-specific navigation */}
              {/* Role-specific navigation */}
              {user && (
                <div className="hidden md:flex items-center space-x-2 ml-8">
                  {navItems.map((item) => (
                    <Button
                      key={item.path + item.label}
                      size="sm"
                      variant="secondary"
                      onClick={() => router.push(item.path)}
                    >
                      {item.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center space-x-4">
              {user && (
                <>
                  {notificationsCustomers && (
                    <NotificationsBell customers={notificationsCustomers} />
                  )}

                  <button
                    onClick={toggleLocale}
                    className="text-sm font-medium text-gray-600 hover:text-gray-900 px-2 py-1 rounded-md hover:bg-gray-100"
                    title={locale === 'ar' ? 'English' : 'العربية'}
                  >
                    {locale === 'ar' ? 'EN' : 'عربي'}
                  </button>

                  <span className="hidden sm:inline text-sm text-gray-600">
                    {locale === 'ar' ? `مرحباً، ${user.name} (${user.role})` : `Welcome, ${user.name} (${user.role})`}
                  </span>

                  {/* Mobile menu button */}
                  {navItems.length > 0 && (
                    <button
                      onClick={() => setShowDropdown(!showDropdown)}
                      className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                    </button>
                  )}

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleLogout}
                  >
                    {locale === 'ar' ? 'تسجيل الخروج' : 'Logout'}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile dropdown */}
      {showDropdown && navItems.length > 0 && (
        <div className="md:hidden bg-white border-b border-gray-200">
          <div className="px-4 py-2 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  router.push(item.path);
                  setShowDropdown(false);
                }}
                className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-gray-600 hover:bg-gray-100"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
