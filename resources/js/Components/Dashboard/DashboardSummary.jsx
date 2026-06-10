import { formatRupiah } from '@/data/products';

export default function DashboardSummary({ summary = {} }) {
    const cards = [
        { label: 'Sales', value: formatRupiah(summary.sales ?? 0) },
        { label: 'Orders', value: String(summary.orders ?? 0) },
        { label: 'Average Order', value: formatRupiah(summary.averageOrder ?? 0) },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-5">
            {cards.map((card) => (
                <section key={card.label} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6">
                    <p className="text-sm font-bold text-stone-500">{card.label}</p>
                    <p className="mt-3 text-2xl font-black text-stone-950">{card.value}</p>
                </section>
            ))}
        </div>
    );
}
