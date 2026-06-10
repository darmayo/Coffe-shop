import CategoryTabs from '@/Components/POS/CategoryTabs';
import SearchBar from '@/Components/POS/SearchBar';
import { Link, usePage } from '@inertiajs/react';

export default function POSHeader({ activeCategory, onCategoryChange, query, onQueryChange }) {
    const { auth } = usePage().props;

    return (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                <div className="shrink-0 text-xl font-black text-stone-950">Point of Sale</div>
                <CategoryTabs activeCategory={activeCategory} onChange={onCategoryChange} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
                <SearchBar value={query} onChange={onQueryChange} />
                <span className="rounded-md border border-[#d39a7e] bg-white px-3 py-2 text-xs font-bold text-[#8b5b47]">
                    Dine In
                </span>
                {auth.user ? (
                    <Link
                        href={route('dashboard')}
                        className="rounded-md bg-stone-950 px-3 py-2 text-xs font-bold text-white"
                    >
                        Dashboard
                    </Link>
                ) : (
                    <Link
                        href={route('login')}
                        className="rounded-md bg-stone-950 px-3 py-2 text-xs font-bold text-white"
                    >
                        Login
                    </Link>
                )}
            </div>
        </div>
    );
}
