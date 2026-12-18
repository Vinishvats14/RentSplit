// src/components/Layout.jsx
import React from "react";
import Sidebar from "./Sidebar";
import { Outlet } from "react-router-dom";
import PageHeader from "./PageHeader";

const Layout = () => {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="min-h-screen min-w-0 bg-gray-50 pb-20 lg:ml-64 lg:pb-0">
        <PageHeader />
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
