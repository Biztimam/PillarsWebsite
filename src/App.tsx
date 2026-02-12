import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { FeaturedTeachings } from './components/FeaturedTeachings';
import { SubscriptionCard } from './components/SubscriptionCard';
import { LatestContent } from './components/LatestContent';
import { TeachingLibrary } from './components/TeachingLibrary';
import { BlogSection } from './components/BlogSection';
import { PaybillSection } from './components/PaybillSection';
import { FAQ } from './components/FAQ';
import { ContactForms } from './components/ContactForms';
import { Footer } from './components/Footer';
import { AdminPanel } from './components/AdminPanel';
import { AdminLogin } from './components/AdminLogin';
import { SearchResults } from './components/SearchResults';
import { TeachingDetail } from './components/TeachingDetail';
import { BlogDetail } from './components/BlogDetail';
import { SessionMonitor } from './components/SessionMonitor';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { Toaster } from './components/ui/sonner';
import { Button } from './components/ui/button';
import { useAdminAuth } from './utils/adminAuth';

export default function App() {
  // Initialize state from localStorage for persistence across refreshes
  const [currentSection, setCurrentSection] = useState(() => {
    if (typeof window !== 'undefined') {
      const savedSection = localStorage.getItem('currentSection');
      return savedSection || 'home';
    }
    return 'home';
  });
  
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('searchQuery') || '';
    }
    return '';
  });
  
  const [showSearch, setShowSearch] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  
  const [selectedTeachingId, setSelectedTeachingId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedTeachingId') || null;
    }
    return null;
  });
  
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('selectedBlogId') || null;
    }
    return null;
  });

  const { isAuthenticated, admin, loading, signOut } = useAdminAuth();

  // Check if URL contains unsubscribe token on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      setCurrentSection('unsubscribe');
      localStorage.setItem('currentSection', 'unsubscribe');
    }
  }, []);
  
  // Persist state changes to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('currentSection', currentSection);
    }
  }, [currentSection]);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('searchQuery', searchQuery);
    }
  }, [searchQuery]);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (selectedTeachingId) {
        localStorage.setItem('selectedTeachingId', selectedTeachingId);
      } else {
        localStorage.removeItem('selectedTeachingId');
      }
    }
  }, [selectedTeachingId]);
  
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (selectedBlogId) {
        localStorage.setItem('selectedBlogId', selectedBlogId);
      } else {
        localStorage.removeItem('selectedBlogId');
      }
    }
  }, [selectedBlogId]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setShowSearch(true);
    setCurrentSection('search');
    setSelectedTeachingId(null);
    setSelectedBlogId(null);
    // Scroll to top when performing search
    window.scrollTo(0, 0);
  };

  const navigateToSection = (section: string) => {
    setCurrentSection(section);
    setShowSearch(false);
    setSelectedTeachingId(null);
    setSelectedBlogId(null);
    // Scroll to top when navigating to sections
    window.scrollTo(0, 0);
  };

  const handleViewTeaching = (teachingId: string) => {
    setSelectedTeachingId(teachingId);
    setCurrentSection('teaching-detail');
    setShowSearch(false);
    setSelectedBlogId(null);
    // Scroll to top when viewing teaching details
    window.scrollTo(0, 0);
  };

  const handleViewBlog = (blogId: string) => {
    setSelectedBlogId(blogId);
    setCurrentSection('blog-detail');
    setShowSearch(false);
    setSelectedTeachingId(null);
    // Scroll to top when viewing blog details
    window.scrollTo(0, 0);
  };

  const handleBackFromDetail = () => {
    if (selectedTeachingId) {
      setCurrentSection('teachings');
    } else if (selectedBlogId) {
      setCurrentSection('blog');
    }
    setSelectedTeachingId(null);
    setSelectedBlogId(null);
  };

  const handleAdminAccess = () => {
    if (isAuthenticated) {
      // User is already authenticated, go to admin panel
      navigateToSection('admin');
    } else {
      // Show login dialog
      setShowAdminLogin(true);
    }
  };

  const handleAdminLoginSuccess = () => {
    setShowAdminLogin(false);
    navigateToSection('admin');
  };

  const handleAdminLoginCancel = () => {
    setShowAdminLogin(false);
  };

  const handleAdminLogout = async () => {
    await signOut();
    navigateToSection('home');
  };

  const renderCurrentSection = () => {
    // Priority 1: If we have a selected teaching, show it
    if (selectedTeachingId && currentSection === 'teaching-detail') {
      return (
        <TeachingDetail 
          teachingId={selectedTeachingId}
          onBack={handleBackFromDetail}
        />
      );
    }

    // Priority 2: If we have a selected blog, show it
    if (selectedBlogId && currentSection === 'blog-detail') {
      return (
        <BlogDetail 
          blogId={selectedBlogId}
          onBack={handleBackFromDetail}
        />
      );
    }

    // Priority 3: If we're in search mode, show search results
    if (currentSection === 'search' && searchQuery) {
      return <SearchResults 
        query={searchQuery} 
        onClose={() => {
          setShowSearch(false);
          setCurrentSection('home');
        }} 
        onSelectTeaching={handleViewTeaching}
        onSelectBlog={handleViewBlog}
      />;
    }

    switch (currentSection) {
      case 'home':
        return (
          <>
            <Hero 
              onNavigateToTeachings={() => navigateToSection('teachings')}
              onViewTeaching={handleViewTeaching}
            />
            <LatestContent 
              onNavigateToTeachings={() => navigateToSection('teachings')}
              onNavigateToBlogs={() => navigateToSection('blog')}
            />
            <SubscriptionCard />
            <FeaturedTeachings 
              onViewTeaching={handleViewTeaching}
              onNavigateToTeachings={() => navigateToSection('teachings')}
            />
            <BlogSection 
              onViewAll={() => navigateToSection('blog')}
              onViewBlog={handleViewBlog}
            />
            <PaybillSection />
          </>
        );
      case 'teachings':
        return (
          <TeachingLibrary 
            onViewTeaching={handleViewTeaching}
          />
        );
      case 'blog':
        return (
          <BlogSection 
            fullView={true}
            onViewBlog={handleViewBlog}
          />
        );
      case 'faq':
        return <FAQ />;
      case 'contact':
        return <ContactForms />;
      case 'admin':
        return isAuthenticated ? (
          <AdminPanel onClose={() => navigateToSection('home')} />
        ) : (
          <div className="container mx-auto px-4 py-8">
            <div className="text-center">
              <h1 className="text-2xl font-bold mb-4">Admin Access Required</h1>
              <p className="text-gray-600 mb-6">You need to be logged in as an admin to access this section.</p>
              <Button onClick={handleAdminAccess}>Login as Admin</Button>
            </div>
          </div>
        );
      case 'unsubscribe':
        return <UnsubscribePage />;
      default:
        return (
          <>
            <Hero 
              onNavigateToTeachings={() => navigateToSection('teachings')}
              onViewTeaching={handleViewTeaching}
            />
            <LatestContent 
              onNavigateToTeachings={() => navigateToSection('teachings')}
              onNavigateToBlogs={() => navigateToSection('blog')}
            />
            <SubscriptionCard />
            <FeaturedTeachings 
              onViewTeaching={handleViewTeaching}
              onNavigateToTeachings={() => navigateToSection('teachings')}
            />
            <BlogSection 
              onViewAll={() => navigateToSection('blog')}
              onViewBlog={handleViewBlog}
            />
            <PaybillSection />
          </>
        );
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <SessionMonitor />
      {currentSection !== 'unsubscribe' && (
        <Header 
          onNavigate={navigateToSection}
          onSearch={handleSearch}
          currentSection={currentSection}
          onAdminAccess={handleAdminAccess}
          isAdmin={isAuthenticated}
          adminInfo={admin}
          onAdminLogout={handleAdminLogout}
        />
      )}
      
      <main>
        {renderCurrentSection()}
      </main>

      {currentSection !== 'unsubscribe' && (
        <Footer onNavigate={navigateToSection} />
      )}
      <Toaster />

      {showAdminLogin && (
        <AdminLogin
          onSuccess={handleAdminLoginSuccess}
          onCancel={handleAdminLoginCancel}
        />
      )}
    </div>
  );
}