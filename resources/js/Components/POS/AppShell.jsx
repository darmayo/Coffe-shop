import MobileNav from '@/Components/POS/MobileNav';
import SideNav from '@/Components/POS/SideNav';

export default function AppShell({ active, children, contentClassName = '' }) {
    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-[#d9d9d9]">
            <div className="flex min-h-screen">
                <SideNav active={active} className="hidden md:flex md:w-[160px] lg:w-[180px]" />

                <main
                    className={`min-w-0 flex-1 overflow-x-hidden bg-[#e5e5e5] px-3 pb-24 pt-3 sm:px-4 md:pb-4 lg:p-6 ${contentClassName}`}
                >
                    {children}
                </main>

                <MobileNav active={active} />
            </div>
        </div>
    );
}
