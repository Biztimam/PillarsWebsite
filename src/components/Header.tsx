import React, { useState } from 'react';
import { Search, Menu, X, User, LogOut } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from './ui/sheet';

interface Admin {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface HeaderProps {
  onNavigate: (section: string) => void;
  onSearch: (query: string) => void;
  currentSection: string;
  onAdminAccess: () => void;
  isAdmin: boolean;
  adminInfo?: Admin | null;
  onAdminLogout: () => void;
}

export function Header({ 
  onNavigate, 
  onSearch, 
  currentSection, 
  onAdminAccess, 
  isAdmin, 
  adminInfo,
  onAdminLogout 
}: HeaderProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery.trim());
      setSearchQuery('');
    }
  };

  const navigationItems = [
    { id: 'home', label: 'Home' },
    { id: 'teachings', label: 'Teachings' },
    { id: 'blog', label: 'Blog' },
    { id: 'faq', label: 'FAQ' },
    { id: 'contact', label: 'Contact' },
  ];

  const handleNavClick = (section: string) => {
    onNavigate(section);
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container flex h-14 sm:h-16 items-center justify-between px-3 sm:px-4 md:px-6 lg:px-8 gap-2 sm:gap-4">
        {/* Logo - with better responsive sizing and flex controls */}
        <div 
          className="flex items-center cursor-pointer touch-target flex-shrink-0 min-w-fit" 
          onClick={() => handleNavClick('home')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && handleNavClick('home')}
          aria-label="Go to homepage"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 bg-blue-600 rounded-lg flex items-center justify-center mr-2 sm:mr-3 flex-shrink-0">
            <span className="text-white font-bold text-lg sm:text-xl">P</span>
          </div>
          <span className="text-sm sm:text-base md:text-lg lg:text-xl font-bold text-gray-900 whitespace-nowrap">
            Pillars Ministry
          </span>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-2 lg:space-x-6 flex-shrink-0" role="navigation" aria-label="Main navigation">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`text-sm lg:text-base font-medium transition-colors hover:text-blue-600 touch-target px-2 whitespace-nowrap ${
                currentSection === item.id ? 'text-blue-600' : 'text-gray-700'
              }`}
              aria-current={currentSection === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Search and Admin - with better flex management */}
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 ml-auto md:ml-0">
          {/* Search Form - only show on larger screens to prevent crowding */}
          <form onSubmit={handleSearch} className="hidden lg:flex items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-3 py-2 w-48 xl:w-64"
              />
            </div>
          </form>

          {/* Admin Login/Panel */}
          {!isAdmin ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onAdminAccess}
              className="hidden md:flex whitespace-nowrap"
            >
              <User className="w-4 h-4 mr-2" />
              Admin
            </Button>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="hidden lg:flex items-center text-sm text-gray-600 mr-2">
                <span className="font-medium truncate max-w-[120px] xl:max-w-none">
                  {adminInfo?.name || adminInfo?.email}
                </span>
                <span className="ml-1 text-xs text-gray-500 whitespace-nowrap">
                  ({adminInfo?.role})
                </span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleNavClick('admin')}
                className="hidden md:flex whitespace-nowrap"
              >
                Admin Panel
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onAdminLogout}
                className="hidden md:flex"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Mobile Menu */}
          <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <SheetTrigger asChild>
              <button className="md:hidden p-2 rounded-md hover:bg-gray-100 transition-colors touch-target">
                <Menu className="w-5 h-5" />
                <span className="sr-only">Toggle menu</span>
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80" aria-describedby="mobile-menu-description">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <SheetDescription id="mobile-menu-description" className="sr-only">
                Access navigation links, search, and account options
              </SheetDescription>
              <div className="flex flex-col space-y-6 mt-8">
                {/* Mobile Search */}
                <form onSubmit={handleSearch} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      type="text"
                      placeholder="Search teachings..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 pr-3 py-2 w-full"
                    />
                  </div>
                  <Button type="submit" size="sm" className="flex-shrink-0">
                    Search
                  </Button>
                </form>

                {/* Mobile Navigation */}
                <nav className="flex flex-col space-y-4">
                  {navigationItems.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`text-left text-lg font-medium transition-colors hover:text-blue-600 ${
                        currentSection === item.id ? 'text-blue-600' : 'text-gray-700'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>

                {/* Mobile Admin */}
                {!isAdmin ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      onAdminAccess();
                      setIsMenuOpen(false);
                    }}
                    className="justify-start"
                  >
                    <User className="w-4 h-4 mr-2" />
                    Admin Login
                  </Button>
                ) : (
                  <div className="flex flex-col space-y-2">
                    <div className="text-sm text-gray-600 p-2 bg-gray-100 rounded">
                      <div className="font-medium">{adminInfo?.name || adminInfo?.email}</div>
                      <div className="text-xs text-gray-500">{adminInfo?.role}</div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => handleNavClick('admin')}
                      className="justify-start"
                    >
                      Admin Panel
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        onAdminLogout();
                        setIsMenuOpen(false);
                      }}
                      className="justify-start"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}