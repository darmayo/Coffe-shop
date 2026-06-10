import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

const navItems = [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Services', href: '#services' },
    { label: 'Portfolio', href: '#portfolio' },
    { label: 'Contact', href: '#contact' },
];

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const { auth } = usePage().props;

    return (
        <header className="sticky top-0 z-50 border-b border-stone-200 bg-[#f7efe9]/95 backdrop-blur">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
                <a href="#home" className="flex items-center gap-3">
                    <img
                        src="/images/posh-coffee-logo.png"
                        alt="Posh Coffee"
                        className="h-11 w-auto"
                    />
                </a>

                <div className="hidden items-center gap-8 md:flex">
                    {navItems.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="text-sm font-semibold text-stone-700 transition hover:text-[#b7795f]"
                        >
                            {item.label}
                        </a>
                    ))}
                </div>

                <div className="hidden items-center gap-3 md:flex">
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="rounded-full bg-stone-950 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800"
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={route('login')}
                                className="text-sm font-semibold text-stone-700 transition hover:text-[#b7795f]"
                            >
                                Login
                            </Link>
                            <Link
                                href={route('register')}
                                className="rounded-full bg-[#dfaa8e] px-5 py-2 text-sm font-semibold text-stone-950 shadow-sm transition hover:bg-[#d59778]"
                            >
                                Register
                            </Link>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-stone-300 bg-white md:hidden"
                    onClick={() => setIsOpen((value) => !value)}
                    aria-label="Toggle navigation"
                >
                    <span className="space-y-1.5">
                        <span className="block h-0.5 w-5 bg-stone-900" />
                        <span className="block h-0.5 w-5 bg-stone-900" />
                        <span className="block h-0.5 w-5 bg-stone-900" />
                    </span>
                </button>
            </nav>

            {isOpen && (
                <div className="border-t border-stone-200 bg-[#f7efe9] px-4 py-4 md:hidden">
                    <div className="flex flex-col gap-3">
                        {navItems.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                className="rounded-md px-3 py-2 text-sm font-semibold text-stone-700 hover:bg-white"
                                onClick={() => setIsOpen(false)}
                            >
                                {item.label}
                            </a>
                        ))}
                        <div className="mt-2 flex gap-3 px-3">
                            {auth.user ? (
                                <Link href={route('dashboard')} className="font-semibold text-stone-900">
                                    Dashboard
                                </Link>
                            ) : (
                                <>
                                    <Link href={route('login')} className="font-semibold text-stone-900">
                                        Login
                                    </Link>
                                    <Link href={route('register')} className="font-semibold text-[#9b6048]">
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
