export default function Footer() {
    return (
        <footer className="bg-[#dfaa8e] px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-col gap-4 text-stone-950 sm:flex-row sm:items-center sm:justify-between">
                <img src="/images/posh-coffee-logo.png" alt="Posh Coffee" className="h-10 w-auto" />
                <p className="text-sm font-semibold">
                    © 2026 Posh Coffee. Laravel, React, Inertia, Vite, Tailwind.
                </p>
            </div>
        </footer>
    );
}
