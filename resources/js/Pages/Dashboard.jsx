import DashboardSummary from '@/Components/Dashboard/DashboardSummary';
import TransactionTable from '@/Components/Dashboard/TransactionTable';
import AppShell from '@/Components/POS/AppShell';
import { formatRupiah } from '@/data/products';
import { Head } from '@inertiajs/react';

export default function Dashboard({ summary, salesByHour = [], topProducts = [], transactions = [] }) {
    return (
        <>
            <Head title="Dashboard" />
            <AppShell active="Dashboard">
                <div className="mx-auto w-full max-w-[1200px]">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">Dashboard</h1>
                            <p className="mt-1 text-sm font-semibold text-stone-500">
                                Ringkasan transaksi harian
                            </p>
                        </div>
                        <img
                            src="/images/posh-coffee-logo.png"
                            alt="Posh Coffee"
                            width="130"
                            height="55"
                            decoding="async"
                            className="hidden h-12 w-auto sm:block"
                        />
                    </div>
                    <DashboardSummary summary={summary} />
                    <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <div className="flex items-center justify-between">
                                <h2 className="text-base font-black text-stone-950">Orders by Hour</h2>
                                <span className="text-xs font-bold text-stone-500">Today</span>
                            </div>
                            <div className="mt-5 flex h-44 items-end gap-3">
                                {salesByHour.map((item) => (
                                    <div key={item.hour} className="flex flex-1 flex-col items-center gap-2">
                                        <div
                                            className="w-full rounded-t-lg bg-[#dfaa8a]"
                                            style={{ height: `${Math.max(item.orders * 12, 18)}px` }}
                                            aria-label={`${item.orders} orders at ${item.hour}:00`}
                                        />
                                        <span className="text-xs font-bold text-stone-500">{item.hour}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">Top Selling Products</h2>
                            <div className="mt-4 space-y-4">
                                {topProducts.map((product) => (
                                    <div key={product.name}>
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="font-black text-stone-900">{product.name}</span>
                                            <span className="font-semibold text-stone-500">
                                                {product.sold} sold
                                            </span>
                                        </div>
                                        <div className="mt-2 h-2 rounded-full bg-neutral-100">
                                            <div
                                                className="h-full rounded-full bg-stone-950"
                                                style={{ width: `${Math.min(product.sold * 4, 100)}%` }}
                                            />
                                        </div>
                                        <p className="mt-1 text-xs font-semibold text-stone-500">
                                            {formatRupiah(product.total)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                    <TransactionTable transactions={transactions} />
                </div>
            </AppShell>
        </>
    );
}
