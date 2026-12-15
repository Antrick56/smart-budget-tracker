import { Link, useLocation } from 'react-router-dom';
import { HiOutlineChevronRight, HiOutlineHome } from 'react-icons/hi';

export default function Breadcrumbs() {
  const { pathname } = useLocation();

  const getBreadcrumbConfig = () => {
    switch (pathname) {
      case '/dashboard':
        return [
          { label: 'Overview', path: '/dashboard', current: true },
        ];
      case '/transactions':
        return [
          { label: 'Ledger', path: '/transactions' },
          { label: 'Transactions', path: '/transactions', current: true },
        ];
      case '/categories':
        return [
          { label: 'Management', path: '/categories' },
          { label: 'Categories', path: '/categories', current: true },
        ];
      case '/budgets':
        return [
          { label: 'Financial', path: '/budgets' },
          { label: 'Budgets', path: '/budgets', current: true },
        ];
      case '/goals':
        return [
          { label: 'Financial', path: '/goals' },
          { label: 'Goals', path: '/goals', current: true },
        ];
      case '/reports':
        return [
          { label: 'Analytics', path: '/reports' },
          { label: 'Reports', path: '/reports', current: true },
        ];
      case '/settings':
        return [
          { label: 'Account', path: '/settings' },
          { label: 'Settings', path: '/settings', current: true },
        ];
      default:
        return [
          { label: 'Financial Suite', path: '/dashboard', current: true },
        ];
    }
  };

  const crumbs = getBreadcrumbConfig();

  return (
    <nav className="flex items-center gap-1.5 text-xs text-[#A1A1AA] select-none" aria-label="Breadcrumb">
      <Link
        to="/dashboard"
        className="flex items-center gap-1 hover:text-[#F8FAFC] transition-colors p-1 rounded-md hover:bg-[#1A1224]"
        title="Dashboard Home"
      >
        <HiOutlineHome size={14} className="text-[#A855F7]" />
      </Link>

      {crumbs.map((crumb, idx) => (
        <div key={idx} className="flex items-center gap-1.5">
          <HiOutlineChevronRight size={12} className="text-[#71717A]" />
          {crumb.current ? (
            <span className="font-semibold text-[#F8FAFC]">
              {crumb.label}
            </span>
          ) : (
            <Link
              to={crumb.path}
              className="hover:text-[#F8FAFC] transition-colors"
            >
              {crumb.label}
            </Link>
          )}
        </div>
      ))}
    </nav>
  );
}
