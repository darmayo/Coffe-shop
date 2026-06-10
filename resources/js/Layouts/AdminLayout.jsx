import { Link } from '@inertiajs/react';

export default function AdminLayout({ children, title = 'Admin Panel' }) {
    return (
        <div className="min-h-screen bg-stone-100">
            <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-stone-200 bg-stone-950 p-6 text-white lg:block">
                <img
                    src="/images/posh-coffee-logo.png"
                    alt="Posh Coffee"
                    width="130"
                    height="55"
                    decoding="async"
                    className="h-12 w-auto"
                />
                <nav className="mt-10 space-y-2">
                    <Link href={route('dashboard')} className="block rounded-md px-3 py-2 hover:bg-white/10">
                        Dashboard
                    </Link>
                    <Link href={route('admin.index')} className="block rounded-md bg-white/10 px-3 py-2">
                        Admin
                    </Link>
                    <Link href={route('home')} className="block rounded-md px-3 py-2 hover:bg-white/10">
                        Website
                    </Link>
                </nav>
            </aside>
            <div className="lg:pl-64">
                <header className="border-b border-stone-200 bg-white px-4 py-5 sm:px-6 lg:px-8">
                    <h1 className="text-2xl font-black text-stone-950">{title}</h1>
                </header>
                <main className="px-4 py-8 sm:px-6 lg:px-8">{children}</main>
            </div>
        </div>
    );
}
