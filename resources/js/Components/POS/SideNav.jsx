import { router, usePage } from '@inertiajs/react';
import BrandLogo from '@/Components/POS/BrandLogo';

const navItems = [
    {
        label: 'Point of Sale',
        href: '/pos',
        icon: <path d="M5 5h14v12H5V5Zm3 3h3m-3 3h8M8 17v2m8-2v2M4 19h16" />,
    },
    {
        label: 'Menu',
        href: '/menu',
        adminOnly: true,
        icon: <path d="M7 4h10v16H7V4Zm3 4h4m-4 4h4m-4 4h3" />,
    },
    {
        label: 'Staff',
        href: '/staff',
        adminOnly: true,
        icon: (
            <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a5 5 0 0 1 10 0m-2 0a5 5 0 0 1 10 0" />
        ),
    },
    {
        label: 'Dashboard',
        href: '/dashboard',
        icon: <path d="M5 19V9m5 10V5m5 14v-7m5 7H3" />,
    },
    {
        label: 'Reports',
        href: '/reports',
        adminOnly: true,
        icon: <path d="M4 19h16M7 16V8m5 8V5m5 11v-5" />,
    },
    {
        label: 'Operations',
        href: '/admin/operations',
        adminOnly: true,
        icon: <path d="M4 7h16M4 12h16M4 17h10m4 0 2 2m0-4-2 2" />,
    },
    {
        label: 'Profile',
        href: '/ps-profile',
        icon: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
    },
];

export default function SideNav({ active, className = '' }) {
    const role = usePage().props.auth?.user?.role;
    const items = navItems.filter((item) => !item.adminOnly || ['admin', 'manager'].includes(role));

    return (
        <aside className={`flex w-[150px] shrink-0 flex-col bg-[#dfaa8a] ${className}`}>
            <div className="flex h-32 items-center justify-center border-b border-[#d19877] px-4">
                <BrandLogo />
            </div>

            <nav className="flex flex-1 flex-col gap-2 px-3 py-5">
                {items.map((item) => {
                    const isActive = active === item.label;

                    return (
                        <button
                            key={item.label}
                            type="button"
                            aria-label={item.label}
                            onClick={() => router.visit(item.href)}
                            className={`flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-xl px-2 text-center text-sm font-semibold transition ${
                                isActive
                                    ? 'bg-white text-stone-950 shadow-sm'
                                    : 'text-stone-900 hover:bg-white/40'
                            }`}
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                                <svg
                                    className="h-6 w-6"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    {item.icon}
                                </svg>
                            </span>
                            <span className="leading-tight">{item.label}</span>
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
}
