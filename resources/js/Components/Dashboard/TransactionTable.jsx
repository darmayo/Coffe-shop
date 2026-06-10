import { formatRupiah } from '@/data/products';

export default function TransactionTable({ transactions = [] }) {
    return (
        <div className="mt-6">
            <div className="hidden overflow-hidden rounded-xl bg-white shadow-sm md:block">
                <div className="grid grid-cols-[1fr_1fr_90px_90px_120px_90px] border-b border-neutral-300 px-5 py-3 text-sm font-black">
                    <span>ID</span>
                    <span>Cashier</span>
                    <span>Items</span>
                    <span>Method</span>
                    <span className="text-right">Total</span>
                    <span className="text-right">Time</span>
                </div>
                {transactions.length ? (
                    transactions.map((transaction) => (
                        <div
                            key={transaction.id}
                            className="grid grid-cols-[1fr_1fr_90px_90px_120px_90px] border-b border-neutral-200 px-5 py-3 text-sm hover:bg-[#f7efe9]"
                        >
                            <span className="font-semibold">{transaction.id}</span>
                            <span>{transaction.cashier}</span>
                            <span>{transaction.items}</span>
                            <span>{transaction.method}</span>
                            <span className="text-right font-black">{formatRupiah(transaction.total)}</span>
                            <span className="text-right">{transaction.time}</span>
                        </div>
                    ))
                ) : (
                    <div className="px-5 py-8 text-center text-sm font-semibold text-stone-500">
                        No transactions today
                    </div>
                )}
            </div>

            <div className="grid gap-3 md:hidden">
                {transactions.map((transaction) => (
                    <section key={transaction.id} className="rounded-xl bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <span className="font-black text-stone-950">{transaction.id}</span>
                            <span className="text-sm font-black text-stone-950">
                                {formatRupiah(transaction.total)}
                            </span>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold text-stone-500">
                            <span>{transaction.cashier}</span>
                            <span>{transaction.items} items</span>
                            <span className="text-right">{transaction.method}</span>
                        </div>
                    </section>
                ))}
            </div>
        </div>
    );
}
