import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Car, AlertTriangle, ShoppingBag, Wrench, MessageCircle } from 'lucide-react';

const navItems = [
  { name: 'Garage', icon: Car, page: 'Garage' },
  { name: 'Diagnostics', icon: AlertTriangle, page: 'Diagnostics' },
  { name: 'Parts', icon: ShoppingBag, page: 'Parts' },
  { name: 'Service', icon: Wrench, page: 'Maintenance' },
  { name: 'AI', icon: MessageCircle, page: 'Assistant' }
];

export default function Layout({ children, currentPageName }) {
  // Pages that should hide the bottom nav
  const hideNav = ['VehicleDetail'].includes(currentPageName);

  return (
    <div className="min-h-screen bg-slate-50">
      <style>{`
        :root {
          --primary: 220 14% 10%;
          --primary-foreground: 0 0% 100%;
          --accent: 217 91% 60%;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        
        /* Mobile-first optimizations */
        @media (max-width: 640px) {
          .card {
            border-radius: 16px;
          }
        }
        
        /* Smooth scrolling */
        html {
          scroll-behavior: smooth;
        }
        
        /* Safe area for mobile */
        .safe-bottom {
          padding-bottom: env(safe-area-inset-bottom, 20px);
        }
      `}</style>

      {/* Main Content */}
      <main className={hideNav ? '' : 'pb-20'}>
        {children}
      </main>

      {/* Bottom Navigation */}
      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 safe-bottom z-50">
          <div className="max-w-lg mx-auto px-2">
            <div className="flex justify-around items-center h-16">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPageName === item.page;
                
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    className={`flex flex-col items-center justify-center w-16 h-full transition-all ${
                      isActive 
                        ? 'text-slate-900' 
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <div className={`p-1.5 rounded-xl transition-all ${
                      isActive ? 'bg-slate-100' : ''
                    }`}>
                      <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : ''}`} />
                    </div>
                    <span className={`text-[10px] mt-0.5 ${isActive ? 'font-semibold' : ''}`}>
                      {item.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}