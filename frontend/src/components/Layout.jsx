import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Menu } from 'lucide-react';

function Layout() {
  const user = JSON.parse(localStorage.getItem('user'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  return (
    <div className="app-container">
      {/* Mobile overlay */}
      <div 
        className={`sidebar-overlay ${isSidebarOpen ? 'open' : ''}`} 
        onClick={closeSidebar}
      ></div>

      <Sidebar role={user?.role} isOpen={isSidebarOpen} closeSidebar={closeSidebar} />
      
      <div className="main-content">
        <header className="topbar">
          <div className="flex items-center">
            <button className="hamburger-btn" onClick={toggleSidebar} aria-label="Toggle Menu">
              <Menu size={24} />
            </button>
            <div className="text-sm text-muted hide-on-mobile">Smart Library Analytics & Recommendation System</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="badge badge-info">{user?.username} ({user?.role})</span>
          </div>
        </header>
        <main className="page-content bg-opacity-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
