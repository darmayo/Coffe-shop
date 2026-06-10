import { router, usePage } from '@inertiajs/react';

const navItems = [
    {
        label: 'POS',
        href: '/pos',
        active: 'Point of Sale',
        icon: <path d="M5 5h14v12H5V5Zm3 3h3m-3 3h8M8 17v2m8-2v2M4 19h16" />,
    },
    {
        label: 'Menu',
        href: '/menu',
        active: 'Menu',
        adminOnly: true,
        icon: <path d="M7 4h10v16H7V4Zm3 4h4m-4 4h4m-4 4h3" />,
    },
    {
        label: 'Staff',
        href: '/staff',
        active: 'Staff',
        adminOnly: true,
        icon: (
            <path d="M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20a5 5 0 0 1 10 0m-2 0a5 5 0 0 1 10 0" />
        ),
    },
    {
        label: 'Dashboard',
        href: '/dashboard',
        active: 'Dashboard',
        icon: <path d="M5 19V9m5 10V5m5 14v-7m5 7H3" />,
    },
    {
        label: 'Reports',
        href: '/reports',
        active: 'Reports',
        adminOnly: true,
        icon: <path d="M4 19h16M7 16V8m5 8V5m5 11v-5" />,
    },
    {
        label: 'Ops',
        href: '/admin/operations',
        active: 'Operations',
        adminOnly: true,
        icon: <path d="M4 7h16M4 12h16M4 17h10m4 0 2 2m0-4-2 2" />,
    },
    {
        label: 'Profile',
        href: '/ps-profile',
        active: 'Profile',
        icon: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0" />,
    },
];

export default function MobileNav({ active }) {
    const role = usePage().props.auth?.user?.role;
    const items = navItems.filter((item) => !item.adminOnly || ['admin', 'manager'].includes(role));

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-40 grid h-16 auto-cols-fr grid-flow-col border-t border-[#c89273] bg-[#dfaa8a] shadow-[0_-8px_24px_rgba(0,0,0,0.12)] md:hidden">
            {items.map((item) => {
                const isActive = active === item.active;

                return (
                    <button
                        key={item.label}
                        type="button"
                        aria-label={item.active}
                        onClick={() => router.visit(item.href)}
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition ${
                            isActive ? 'bg-white text-stone-950' : 'text-stone-800 hover:bg-white/40'
                        }`}
                    >
                        <svg
                            className="h-5 w-5"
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
                        <span className="leading-none">{item.label}</span>
                    </button>
                );
            })}
        </nav>
    );
}
