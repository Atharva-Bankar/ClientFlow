import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

// Components
import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';
import TaskList from './pages/TaskList';
import TaskForm from './pages/TaskForm';
import UserManagement from './pages/UserManagement';
import TeamManagement from './pages/TeamManagement';
import Profile from './pages/Profile';

// Context
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          {/* Auth routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected routes */}
          <Route
            element={
              <></> // Placeholder for protected routes element
            }
          >
            <Route path="/" element={<Navigate replace to="/dashboard" />}/>
            <Route path="/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/manager/dashboard" element={<ManagerDashboard />} />
            <Route path="/employee/dashboard" element={<EmployeeDashboard />} />

            {/* Task management */}
            <Route path="/tasks" element={<TaskList />} />
            <Route path="/tasks/create" element={<TaskForm />} />
            <Route path="/tasks/edit/:id" element={<TaskForm />} />

            {/* Management */}
            <Route path="/users" element={<UserManagement />} />
            <Route path="/teams" element={<TeamManagement />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;