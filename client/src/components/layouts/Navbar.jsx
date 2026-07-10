import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useState } from 'react';

const logoUrl = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ6Xa-v91NF0y4KrhPSKMRFkD9qaOe8qoWDTV9e8Pg3svUT8ugC_1-FHEc&s=10';

export const Navbar = () => {
  const { user, logout, isStudent, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="Symbiosis Logo" className="w-10 h-10 rounded-lg object-cover" />
            <span className="text-xl font-bold text-gray-800 hidden sm:inline">
              Placement Assessment Analysis Portal
            </span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {isStudent && (
              <>
                <Link
                  to="/dashboard"
                  className={`transition ${
                    isActive('/dashboard')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/results"
                  className={`transition ${
                    isActive('/results')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Results
                </Link>
                <Link
                  to="/analytics"
                  className={`transition ${
                    isActive('/analytics')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Analytics
                </Link>
              </>
            )}

            {isAdmin && (
              <>
                <Link
                  to="/admin/dashboard"
                  className={`transition ${
                    isActive('/admin/dashboard')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin/students"
                  className={`transition ${
                    isActive('/admin/students')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Students
                </Link>
                <Link
                  to="/admin/rankings"
                  className={`transition ${
                    isActive('/admin/rankings')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Rankings
                </Link>
                <Link
                  to="/admin/submission-windows"
                  className={`transition ${
                    isActive('/admin/submission-windows')
                      ? 'text-blue-600 border-b-2 border-blue-600'
                      : 'text-gray-600 hover:text-blue-600'
                  }`}
                >
                  Submission Windows
                </Link>
              </>
            )}

            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            {isStudent && (
              <>
                <Link
                  to="/dashboard"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Dashboard
                </Link>
                <Link
                  to="/results"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Results
                </Link>
                <Link
                  to="/analytics"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Analytics
                </Link>
              </>
            )}

            {isAdmin && (
              <>
                <Link
                  to="/admin/dashboard"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin/students"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Students
                </Link>
                <Link
                  to="/admin/rankings"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Rankings
                </Link>
                <Link
                  to="/admin/submission-windows"
                  className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Submission Windows
                </Link>
              </>
            )}

            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 rounded"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};
