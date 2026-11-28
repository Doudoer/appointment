import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const Layout = () => {
    const userName = localStorage.getItem('user_name') || 'Usuario';

    return (
        <div className="flex bg-dark-surface min-h-screen font-inter relative">
            <div className="fixed top-[10%] left-[-10%] w-[40vw] h-[40vw] bg-neon-purple rounded-full filter blur-[180px] opacity-10 pointer-events-none"></div>
            <div className="fixed bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] bg-neon-blue rounded-full filter blur-[180px] opacity-10 pointer-events-none"></div>

            {/* Sidebar hidden on small screens for brevity, would need hamburger in real prod */}
            <div className="hidden lg:block print:hidden">
                <Sidebar />
            </div>

            <main className="flex-1 flex flex-col relative z-0 lg:ml-64 w-full print:ml-0 print:w-full">
                <Topbar user={userName} />
                <div className="p-6 md:p-10 w-full animate-fade-in pb-20 print:p-0 print:m-0 print:pb-0">
                    {/* Renders the nested routes */}
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
