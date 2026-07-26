import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, BarChart2, Library, Users, Search, LogOut, MessageSquare } from 'lucide-react';

function Sidebar({ role, isOpen, closeSidebar }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('user');
    closeSidebar();
    navigate('/login');
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <Library size={24} />
        <span>LibMS</span>
      </div>
      <ul className="nav-links mt-4">
        {role === 'admin' && (
          <>
            <NavLink to="/admin-dashboard" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <BarChart2 size={20} /> Dashboard
            </NavLink>
            <NavLink to="/manage-books" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <BookOpen size={20} /> Manage Books
            </NavLink>
            <NavLink to="/borrow-records" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={20} /> Borrow Records
            </NavLink>
          </>
        )}
        {role === 'student' && (
          <>
            <NavLink to="/student-dashboard" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <BarChart2 size={20} /> Dashboard
            </NavLink>
            <NavLink to="/catalog" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <Search size={20} /> Book Catalog
            </NavLink>
            <NavLink to="/my-borrows" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              <BookOpen size={20} /> My Books
            </NavLink>
          </>
        )}
        <NavLink to="/assistant" onClick={closeSidebar} className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
          <MessageSquare size={20} /> AI Assistant
        </NavLink>
      </ul>
      <div style={{ padding: '1rem' }}>
        <button onClick={handleLogout} className="btn-outline" style={{width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem'}}>
          <LogOut size={16} /> Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
