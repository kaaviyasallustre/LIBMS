import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageBooks from './pages/admin/ManageBooks';
import BorrowRecords from './pages/admin/BorrowRecords';
import StudentDashboard from './pages/student/StudentDashboard';
import BookCatalog from './pages/student/BookCatalog';
import MyBorrows from './pages/student/MyBorrows';
import Layout from './components/Layout';
import AIAssistantPage from './pages/AIAssistantPage';

function App() {
  const user = JSON.parse(localStorage.getItem('user'));

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={user ? <Navigate to={`/${user.role}-dashboard`} /> : <Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Protected Routes inside Layout */}
        <Route element={<Layout />}>
          {/* Admin Routes */}
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/manage-books" element={<ManageBooks />} />
          <Route path="/borrow-records" element={<BorrowRecords />} />
          
          {/* Student Routes */}
          <Route path="/student-dashboard" element={<StudentDashboard />} />
          <Route path="/catalog" element={<BookCatalog />} />
          <Route path="/my-borrows" element={<MyBorrows />} />
          
          {/* Shared Routes */}
          <Route path="/assistant" element={<AIAssistantPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
