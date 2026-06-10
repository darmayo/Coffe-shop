import AppShell from '@/Components/POS/AppShell';
import { Head, router } from '@inertiajs/react';

export default function Profile() {
    return (
        <>
            <Head title="Profile" />
            <AppShell active="Profile">
                <div className="mx-auto w-full max-w-[1000px]">
                    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-stone-950 text-3xl font-black text-[#dfaa8a]">
                                    PC
                                </div>
                                <div>
                                    <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">
                                        Posh Coffee Admin
                                    </h1>
                                    <p className="mt-1 text-sm font-semibold text-stone-500">Cashier / Admin</p>
                                    <span className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                                        Active
                                    </span>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                <button
                                    type="button"
                                    onClick={() => router.visit(route('profile.edit'))}
                                    className="h-10 rounded-xl border border-neutral-200 px-4 text-xs font-black hover:bg-[#fff7f1]"
                                >
                                    Edit Profile
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.visit(route('profile.edit'))}
                                    className="h-10 rounded-xl border border-neutral-200 px-4 text-xs font-black hover:bg-[#fff7f1]"
                                >
                                    Change Password
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.post(route('logout'))}
                                    className="h-10 rounded-xl bg-stone-950 px-4 text-xs font-black text-white hover:bg-stone-800"
                                >
                                    Logout
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="mt-5 grid gap-5 lg:grid-cols-2">
                        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="text-lg font-black text-stone-950">Account Information</h2>
                            <div className="mt-5 space-y-4 text-sm">
                                {[
                                    ['Name', 'Posh Coffee Admin'],
                                    ['Role', 'Cashier / Admin'],
                                    ['Email', 'admin@poshcoffee.local'],
                                    ['Status', 'Active'],
                                    ['Last Login', 'Today, 09:00'],
                                ].map(([label, value]) => (
                                    <div key={label} className="flex justify-between gap-4 border-b border-neutral-100 pb-3">
                                        <span className="font-semibold text-stone-500">{label}</span>
                                        <span className="text-right font-black text-stone-950">{value}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="text-lg font-black text-stone-950">Store / Shift Information</h2>
                            <div className="mt-5 space-y-4 text-sm">
                                {[
                                    ['Store', 'Posh Coffee'],
                                    ['Branch', 'Main Store'],
                                    ['Current Shift', 'Morning'],
                                    ['Cashier ID', 'CS-001'],
                                ].map(([label, value]) => (
                                    <div key={label} className="flex justify-between gap-4 border-b border-neutral-100 pb-3">
                                        <span className="font-semibold text-stone-500">{label}</span>
                                        <span className="text-right font-black text-stone-950">{value}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </AppShell>
        </>
    );
}
