import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FilePlus, Package, Users, Settings, Truck, Plus, UserCheck, Scissors, ReceiptText, Calendar, ClipboardList, TrendingUp, Calculator } from 'lucide-react';

const Sidebar = () => {
    const menuItems = [
        { name: 'Documentos', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
        { name: 'Crear Documento', icon: <FilePlus size={20} />, path: '/dashboard/crear' },
        { name: 'Inventario', icon: <Package size={20} />, path: '/dashboard/inventario' },
        { name: 'Ajuste Stock', icon: <Plus size={20} />, path: '/dashboard/carga-stock' },
        { name: 'Clientes', icon: <Users size={20} />, path: '/dashboard/clientes' },
        { name: 'Despachos', icon: <Truck size={20} />, path: '/dashboard/despachos' },
        { name: 'Dashboard Nómina', icon: <LayoutDashboard size={20} />, path: "/dashboard/payroll" },
        { name: 'Empleados Nómina', icon: <Users size={20} />, path: "/dashboard/personal" },
        { name: 'Productos Nómina', icon: <Package size={20} />, path: "/dashboard/nomina-productos" },
        { name: 'Períodos', icon: <Calendar size={20} />, path: "/dashboard/periodos" },
        { name: 'Producción', icon: <ClipboardList size={20} />, path: "/dashboard/produccion" },
        { name: 'Adelantos', icon: <TrendingUp size={20} />, path: "/dashboard/adelantos" },
        { name: 'Nómina', icon: <Calculator size={20} />, path: "/dashboard/nomina" },
        { name: 'Configuración Nómina', icon: <Settings size={20} />, path: "/dashboard/payroll-config" },
    ];


    return (
        <aside className="w-64 fixed h-full glass-panel z-20 flex flex-col border-r border-white/5 rounded-none backdrop-blur-xl print:hidden">
            <div className="p-6 border-b border-white/5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-blue to-emerald-400 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-neon-blue/20">
                    CH
                </div>
                <div>
                    <h2 className="text-white font-bold text-lg tracking-wider">CHC App</h2>
                    <p className="text-xs text-neon-blue">Inventario Pro</p>
                </div>
            </div>

            <nav className="flex-1 px-4 py-8 flex flex-col gap-2">
                {menuItems.map((item) => (
                    <NavLink
                        end={item.path === '/dashboard'} // exact match for dashboard home
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${isActive
                                ? 'bg-neon-blue/20 text-neon-blue shadow-[0_0_15px_rgba(0,240,255,0.1)] border border-neon-blue/30'
                                : 'text-gray-400 hover:text-white hover:bg-white/5'
                            }`
                        }
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-white/5">
                <NavLink
                    to="/dashboard/configuracion"
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 font-medium ${isActive
                            ? 'bg-neon-blue/20 text-neon-blue shadow-[0_0_15px_rgba(0,240,255,0.1)] border border-neon-blue/30'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`
                    }
                >
                    <Settings size={20} />
                    <span>Configuración</span>
                </NavLink>
            </div>
        </aside>
    );
};

export default Sidebar;
