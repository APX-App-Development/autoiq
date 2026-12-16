import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Box, Car, AlertTriangle, ShoppingBag, Wrench, MessageCircle, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const navItems = [
  { name: 'Garage', icon: Car, page: 'Garage' },
  { name:'MODSPEC', icon: Box, page:'Modspec' },
  { name: 'Diagnostics', icon: AlertTriangle, page: 'Diagnostics' },
  { name: 'Parts', icon: ShoppingBag, page: 'Parts' },
  { name: 'Service', icon: Wrench, page: 'Maintenance' },
  { name: 'AI Assistant', icon: MessageCircle, page: 'Assistant' }
];

export default function Layout({ children, currentPageName }) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  
  // Pages that should hide the bottom nav
  if (currentPageName === 'Modspec') return children;
  const hideNav = ['VehicleDetail'].includes(currentPageName);

  return (
    <div className="min-h-screen bg-black">
      <style>{`
        :root {
          --primary: 0 0% 0%;
          --primary-foreground: 0 0% 100%;
          --accent: 0 84% 60%;
          --background: 0 0% 0%;
          --foreground: 0 0% 100%;
        }
        
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
          background: #000000;
          color: #ffffff;
        }
        
        /* Scrollbar styling */
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: #1a1a1a;
        }
        
        ::-webkit-scrollbar-thumb {
          background: #333;
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: #444;
        }
        
        /* Card styling */
        .card {
          border-radius: 16px;
        }
        
        /* Smooth scrolling */
        html {
          scroll-behavior: smooth;
        }
        
        /* Safe area for mobile */
        .safe-bottom {
          padding-bottom: env(safe-area-inset-bottom, 20px);
        }
        
        /* Gradient overlays */
        .gradient-red {
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(0, 0, 0, 0) 100%);
        }
        
        .gradient-border {
          position: relative;
          border: 1px solid transparent;
          background: linear-gradient(#0a0a0a, #0a0a0a) padding-box,
                      linear-gradient(135deg, rgba(239, 68, 68, 0.3), rgba(100, 100, 100, 0.3)) border-box;
        }
      `}</style>

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col z-50">
        <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-zinc-950 border-r border-zinc-800 px-6 pb-4">
          {/* Logo */}
          <div className="flex h-20 shrink-0 items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/20">
              <Car className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">AutoIQ</h1>
              <p className="text-xs text-zinc-500">Vehicle Intelligence</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="flex flex-1 flex-col">
            <ul role="list" className="flex flex-1 flex-col gap-y-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPageName === item.page;
                
                return (
                  <li key={item.page}>
                    <Link
                      to={createPageUrl(item.page)}
                      className={`group flex gap-x-3 rounded-xl p-3 text-sm font-semibold leading-6 transition-all ${
                        isActive
                          ? 'bg-red-600 text-white shadow-lg shadow-red-500/20'
                          : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                      }`}
                    >
                      <Icon className={`h-6 w-6 shrink-0 ${isActive ? 'text-white' : 'text-zinc-400 group-hover:text-white'}`} />
                      {item.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* User Section */}
          <div className="border-t border-zinc-800 pt-4">
            <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-zinc-900">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-800 flex items-center justify-center text-sm font-semibold text-white">
                JD
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">John Doe</p>
                <p className="text-xs text-zinc-500 truncate">john@example.com</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-zinc-950 border-b border-zinc-800">
        <div className="flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center shadow-lg shadow-red-500/20">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">AutoIQ</h1>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-zinc-400 hover:text-white hover:bg-zinc-900"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="absolute top-16 left-0 right-0 bg-zinc-950 border-b border-zinc-800 shadow-2xl">
            <nav className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPageName === item.page;
                
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-lg transition-all ${
                      isActive
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      {/* Main Content */}
      <main className={`lg:pl-72 ${hideNav ? 'pt-16 lg:pt-0' : 'pt-16 pb-20 lg:pt-0 lg:pb-0'}`}>
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      {!hideNav && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 safe-bottom z-50">
          <div className="flex justify-around items-center h-16 px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPageName === item.page;
              
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className={`flex flex-col items-center justify-center w-16 h-full transition-all ${
                    isActive 
                      ? 'text-red-500' 
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <div className={`p-1.5 rounded-xl transition-all ${
                    isActive ? 'bg-red-500/10' : ''
                  }`}>
                    <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : ''}`} />
                  </div>
                  <span className={`text-[10px] mt-0.5 ${isActive ? 'font-semibold' : ''}`}>
                    {item.name === 'AI Assistant' ? 'AI' : item.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}