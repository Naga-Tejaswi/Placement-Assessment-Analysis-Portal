import React from 'react';
import { Navbar } from './Navbar';

export const MainLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <Navbar />
      {children}
    </div>
  );
};
