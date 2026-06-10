import DashboardSummary from '@/Components/Dashboard/DashboardSummary';
import AppShell from '@/Components/POS/AppShell';
import AccessibleDialog from '@/Components/AccessibleDialog';
import { formatRupiah } from '@/data/products';
import { Head, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

function Breakdown({ title, rows, labelKey }) {
    return (
        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-black text-stone-950">{title}</h2>
            <div className="mt-4 space-y-3">
                {rows.length ? rows.map((row) => (
                    <div key={row[labelKey]} className="flex items-center justify-between gap-3 text-sm">
                        <div>
                            <p className="font-black text-stone-900">{row[labelKey]}</p>
                            <p className="text-xs font-semibold text-stone-500">{row.orders ?? row.sold} entries</p>
                        </div>
                        <span className="font-black text-stone-950">{formatRupiah(row.total)}</span>
                    </div>
                )) : (
                    <p className="text-sm font-semibold text-stone-500">Tidak ada data di range ini.</p>
                )}
            </div>
        </section>
    );
}

function Notice({ notice }) {
    if (!notice) {
        return null;
    }

    return (
        <div className={`mt-4 rounded-lg px-4 py-3 text-sm font-semibold ${notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {notice.message}
        </div>
    );
}

function EmptyState({ children }) {
    return (
        <p className="rounded-lg border border-dashed border-neutral-300 p-4 text-sm font-semibold text-stone-500">
            {children}
        </p>
    );
}

function StatusBadge({ status }) {
    const styles = {
        completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        cancelled: 'bg-amber-50 text-amber-700 border-amber-200',
        voided: 'bg-red-50 text-red-700 border-red-200',
        refunded: 'bg-sky-50 text-sky-700 border-sky-200',
    };

    return (
        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-black ${styles[status] ?? 'bg-stone-100 text-stone-600 border-stone-200'}`}>
            {status}
        </span>
    );
}

function ReconciliationLine({ label, value }) {
    return (
        <span className="flex justify-between gap-3">
            <span>{label}</span>
            <strong className="text-stone-900">{formatRupiah(value ?? 0)}</strong>
        </span>
    );
}

const emptyExpenseForm = (date) => ({
    id: null,
    category: '',
    description: '',
    amount: '',
    expense_date: date,
});

export default function Reports({ filters, report }) {
    const [startDate, setStartDate] = useState(filters.start_date);
    const [endDate, setEndDate] = useState(filters.end_date);
    const [expenses, setExpenses] = useState(report.expenses ?? []);
    const [expenseForm, setExpenseForm] = useState(emptyExpenseForm(filters.end_date));
    const [expenseErrors, setExpenseErrors] = useState({});
    const [isExpenseSaving, setIsExpenseSaving] = useState(false);
    const [deletingExpense, setDeletingExpense] = useState(null);
    const [isDeletingExpense, setIsDeletingExpense] = useState(false);
    const [notice, setNotice] = useState(null);
    const [exportType, setExportType] = useState('orders');
    const [exportPaymentMethod, setExportPaymentMethod] = useState('');
    const [exportStatus, setExportStatus] = useState('');
    const [isExporting, setIsExporting] = useState(false);
    const [shiftStatus, setShiftStatus] = useState('open');
    const [shifts, setShifts] = useState([]);
    const [isShiftLoading, setIsShiftLoading] = useState(false);
    const [forceClose, setForceClose] = useState({ shift: null, closing_cash: '', note: '' });
    const [forceCloseErrors, setForceCloseErrors] = useState({});

    useEffect(() => {
        setExpenses(report.expenses ?? []);
    }, [report.expenses]);

    useEffect(() => {
        loadShifts(shiftStatus);
    }, [shiftStatus]);

    const exportStatusOptions = useMemo(() => {
        if (exportType === 'orders') {
            return ['completed', 'cancelled', 'voided', 'refunded'];
        }

        if (exportType === 'shifts') {
            return ['open', 'closed'];
        }

        return [];
    }, [exportType]);

    function applyFilters(event) {
        event.preventDefault();
        router.get('/reports', { start_date: startDate, end_date: endDate }, { preserveState: true });
    }

    function reloadReport() {
        router.reload({ only: ['report'] });
    }

    async function loadShifts(status) {
        setIsShiftLoading(true);

        try {
            const params = status ? { status } : {};
            const response = await window.axios.get('/api/shifts', { params });
            setShifts(response.data.data);
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Shift gagal dimuat.' });
        } finally {
            setIsShiftLoading(false);
        }
    }

    async function exportCsv() {
        setIsExporting(true);

        try {
            const response = await window.axios.get('/reports/export', {
                params: {
                    type: exportType,
                    start_date: startDate,
                    end_date: endDate,
                    payment_method: exportType === 'orders' ? exportPaymentMethod || undefined : undefined,
                    status: exportStatus || undefined,
                },
                responseType: 'blob',
            });
            const blobUrl = URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `${exportType}-${startDate}-${endDate}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(blobUrl);
            setNotice({ type: 'success', message: 'Export success.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Export failed.' });
        } finally {
            setIsExporting(false);
        }
    }

    async function saveExpense(event) {
        event.preventDefault();
        setIsExpenseSaving(true);
        setExpenseErrors({});

        try {
            const payload = {
                category: expenseForm.category,
                description: expenseForm.description,
                amount: Number(expenseForm.amount || 0),
                expense_date: expenseForm.expense_date,
            };
            const response = expenseForm.id
                ? await window.axios.put(`/api/expenses/${expenseForm.id}`, payload)
                : await window.axios.post('/api/expenses', payload);
            const saved = response.data.data;

            setExpenses((items) => {
                if (expenseForm.id) {
                    return items.map((item) => (item.id === saved.id ? saved : item));
                }

                return [saved, ...items];
            });
            setExpenseForm(emptyExpenseForm(endDate));
            setNotice({ type: 'success', message: expenseForm.id ? 'Expense updated.' : 'Expense saved.' });
            reloadReport();
        } catch (error) {
            setExpenseErrors(error.response?.data?.errors ?? {});
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Expense gagal disimpan.' });
        } finally {
            setIsExpenseSaving(false);
        }
    }

    async function deleteExpense() {
        if (!deletingExpense) {
            return;
        }

        setIsDeletingExpense(true);

        try {
            await window.axios.delete(`/api/expenses/${deletingExpense.id}`);
            setExpenses((items) => items.filter((item) => item.id !== deletingExpense.id));
            setDeletingExpense(null);
            setNotice({ type: 'success', message: 'Expense deleted.' });
            reloadReport();
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Expense gagal dihapus.' });
        } finally {
            setIsDeletingExpense(false);
        }
    }

    async function forceCloseShift(event) {
        event.preventDefault();

        if (!forceClose.shift) {
            return;
        }

        setForceCloseErrors({});
        setIsShiftLoading(true);

        try {
            const response = await window.axios.post(`/api/shifts/${forceClose.shift.id}/force-close`, {
                closing_cash: Number(forceClose.closing_cash || 0),
                note: forceClose.note,
            });
            setShifts((items) => items.map((item) => (item.id === response.data.data.id ? response.data.data : item)).filter((item) => shiftStatus !== 'open' || item.status === 'open'));
            setForceClose({ shift: null, closing_cash: '', note: '' });
            setNotice({ type: 'success', message: 'Force close success.' });
            reloadReport();
        } catch (error) {
            setForceCloseErrors(error.response?.data?.errors ?? {});
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Force close gagal.' });
        } finally {
            setIsShiftLoading(false);
        }
    }

    return (
        <>
            <Head title="Reports" />
            <AppShell active="Reports">
                <div className="mx-auto w-full max-w-[1200px]">
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">Reports</h1>
                            <p className="mt-1 text-sm font-semibold text-stone-500">Transaction reporting by date range.</p>
                        </div>
                        <form onSubmit={applyFilters} className="grid gap-2 sm:grid-cols-[150px_150px_auto]">
                            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                            <button type="submit" className="h-11 rounded-xl bg-stone-950 px-4 text-sm font-black text-white">Apply</button>
                        </form>
                    </div>

                    <section className="mb-5 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
                        <div className="grid gap-2 lg:grid-cols-[170px_150px_150px_auto]">
                            <select value={exportType} onChange={(event) => { setExportType(event.target.value); setExportStatus(''); }} className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                <option value="orders">Orders</option>
                                <option value="shifts">Shifts</option>
                                <option value="expenses">Expenses</option>
                                <option value="stock_movements">Stock Movements</option>
                            </select>
                            <select value={exportPaymentMethod} onChange={(event) => setExportPaymentMethod(event.target.value)} disabled={exportType !== 'orders'} className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold disabled:bg-neutral-100 focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                <option value="">All payments</option>
                                <option value="Cash">Cash</option>
                                <option value="QRIS">QRIS</option>
                                <option value="Debit">Debit</option>
                                <option value="Credit">Credit</option>
                            </select>
                            <select value={exportStatus} onChange={(event) => setExportStatus(event.target.value)} disabled={!exportStatusOptions.length} className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold disabled:bg-neutral-100 focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                <option value="">All statuses</option>
                                {exportStatusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
                            </select>
                            <button type="button" onClick={exportCsv} disabled={isExporting} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50 disabled:opacity-50">
                                {isExporting ? 'Exporting' : 'Export CSV'}
                            </button>
                        </div>
                    </section>

                    <DashboardSummary summary={report.summary} />
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-bold text-stone-500">Gross Sales</p>
                            <p className="mt-3 text-2xl font-black text-stone-950">{formatRupiah(report.summary.grossSales ?? 0)}</p>
                        </section>
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-bold text-stone-500">Refund/Void/Cancel</p>
                            <p className="mt-3 text-2xl font-black text-stone-950">{report.summary.nonCompletedOrders ?? 0}</p>
                        </section>
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-bold text-stone-500">Expense</p>
                            <p className="mt-3 text-2xl font-black text-stone-950">{formatRupiah(report.summary.expense ?? 0)}</p>
                        </section>
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <p className="text-sm font-bold text-stone-500">Net Sales</p>
                            <p className="mt-3 text-2xl font-black text-stone-950">{formatRupiah(report.summary.netSales ?? report.summary.sales ?? 0)}</p>
                        </section>
                    </div>
                    {(report.summary.orders ?? 0) === 0 ? (
                        <div className="mt-4">
                            <EmptyState>Tidak ada completed order di range tanggal ini.</EmptyState>
                        </div>
                    ) : null}

                    <section className="mt-4 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <h2 className="text-base font-black text-stone-950">Order Status</h2>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {report.orderStatusCounts?.length ? report.orderStatusCounts.map((row) => (
                                <span key={row.status} className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-xs font-black text-stone-700">
                                    <StatusBadge status={row.status} />
                                    {row.count}
                                </span>
                            )) : (
                                <EmptyState>Tidak ada order di range tanggal ini.</EmptyState>
                            )}
                        </div>
                    </section>

                    <Notice notice={notice} />

                    <div className="mt-6 grid gap-5 lg:grid-cols-2">
                        <Breakdown title="Top Products" rows={report.topProducts} labelKey="name" />
                        <Breakdown title="Sales by Cashier" rows={report.salesByCashier} labelKey="cashier" />
                        <Breakdown title="Payment Methods" rows={report.paymentMethods} labelKey="method" />
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">Shift Breakdown</h2>
                            <div className="mt-4 space-y-3">
                                {report.shiftBreakdown?.length ? report.shiftBreakdown.map((row) => (
                                    <div key={`${row.shiftId}-${row.cashier}`} className="text-sm">
                                        <div className="flex justify-between gap-3">
                                            <span className="font-black text-stone-900">Shift #{row.shiftId ?? '-'} - {row.cashier}</span>
                                            <span className="font-black text-stone-950">{formatRupiah(row.total)}</span>
                                        </div>
                                        <p className="mt-1 text-xs font-semibold text-stone-500">
                                            Cash {formatRupiah(row.cash)} | QRIS {formatRupiah(row.qris)} | Debit {formatRupiah(row.debit)} | Credit {formatRupiah(row.credit)}
                                        </p>
                                    </div>
                                )) : (
                                    <EmptyState>Tidak ada shift di range tanggal ini.</EmptyState>
                                )}
                            </div>
                        </section>
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">Recent Stock Movements</h2>
                            <div className="mt-4 space-y-3">
                                {report.stockMovements?.length ? report.stockMovements.map((movement) => (
                                    <div key={movement.id} className="flex items-center justify-between gap-3 text-sm">
                                        <div>
                                            <p className="font-black text-stone-900">{movement.menuItem ?? '-'}</p>
                                            <p className="text-xs font-semibold text-stone-500">{movement.time} | {movement.type}</p>
                                        </div>
                                        <span className="font-black text-stone-950">{movement.quantityChange > 0 ? '+' : ''}{movement.quantityChange}</span>
                                    </div>
                                )) : (
                                    <EmptyState>Belum ada stock movement di range tanggal ini.</EmptyState>
                                )}
                            </div>
                        </section>
                    </div>

                    <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <h2 className="text-base font-black text-stone-950">Shift Admin</h2>
                            <select value={shiftStatus} onChange={(event) => setShiftStatus(event.target.value)} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                <option value="open">Open</option>
                                <option value="closed">Closed</option>
                                <option value="">All</option>
                            </select>
                        </div>
                        <div className="mt-4 space-y-3">
                            {isShiftLoading && !shifts.length ? (
                                <p className="rounded-lg border border-dashed border-neutral-300 p-4 text-sm font-semibold text-stone-500">Loading shifts...</p>
                            ) : shifts.length ? shifts.map((shift) => (
                                <div key={shift.id} className="rounded-lg border border-neutral-200 p-4">
                                    <div className="grid gap-3 text-sm lg:grid-cols-[1fr_1fr_auto]">
                                        <div>
                                            <p className="font-black text-stone-950">Shift #{shift.id} - {shift.cashier}</p>
                                            <p className="mt-1 text-xs font-semibold text-stone-500">{shift.openedAt} to {shift.closedAt ?? 'open'} | {shift.status}</p>
                                        </div>
                                        <div className="grid gap-1 text-xs font-semibold text-stone-600 sm:grid-cols-2">
                                            <ReconciliationLine label="Opening" value={shift.openingCash} />
                                            <ReconciliationLine label="Expected" value={shift.expectedCash} />
                                            <ReconciliationLine label="Closing" value={shift.closingCash} />
                                            <ReconciliationLine label="Difference" value={shift.cashDifference} />
                                            <ReconciliationLine label="Cash" value={shift.reconciliation?.cashSales} />
                                            <ReconciliationLine label="Non-cash" value={shift.reconciliation?.nonCashSales} />
                                            <ReconciliationLine label="QRIS manual" value={shift.reconciliation?.qrisManual} />
                                            <ReconciliationLine label="Refund/void/cancel" value={shift.reconciliation?.nonRevenueTotal} />
                                        </div>
                                        {shift.status === 'open' ? (
                                            <button type="button" onClick={() => setForceClose({ shift, closing_cash: '', note: '' })} className="h-10 rounded-xl border border-red-200 px-4 text-xs font-black text-red-600 hover:bg-red-50">
                                                Force Close
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            )) : (
                                <EmptyState>Belum ada shift di filter ini.</EmptyState>
                            )}
                        </div>
                    </section>

                    <div className="mt-6 grid gap-5 lg:grid-cols-[420px_minmax(0,1fr)]">
                        <form onSubmit={saveExpense} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">{expenseForm.id ? 'Edit Expense' : 'Add Expense'}</h2>
                            <div className="mt-4 grid gap-3">
                                <input value={expenseForm.category} onChange={(event) => setExpenseForm((form) => ({ ...form, category: event.target.value }))} placeholder="Category" required className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                {expenseErrors.category ? <p className="text-xs font-semibold text-red-600">{expenseErrors.category[0]}</p> : null}
                                <input value={expenseForm.amount} onChange={(event) => setExpenseForm((form) => ({ ...form, amount: event.target.value }))} type="number" min="1" placeholder="Amount" required className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                {expenseErrors.amount ? <p className="text-xs font-semibold text-red-600">{expenseErrors.amount[0]}</p> : null}
                                <input value={expenseForm.expense_date} onChange={(event) => setExpenseForm((form) => ({ ...form, expense_date: event.target.value }))} type="date" required className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                {expenseErrors.expense_date ? <p className="text-xs font-semibold text-red-600">{expenseErrors.expense_date[0]}</p> : null}
                                <textarea value={expenseForm.description} onChange={(event) => setExpenseForm((form) => ({ ...form, description: event.target.value }))} placeholder="Description" className="min-h-20 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                <div className="grid grid-cols-2 gap-2">
                                    {expenseForm.id ? (
                                        <button type="button" onClick={() => setExpenseForm(emptyExpenseForm(endDate))} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50">Cancel</button>
                                    ) : null}
                                    <button type="submit" disabled={isExpenseSaving} className={`${expenseForm.id ? '' : 'col-span-2'} h-11 rounded-xl bg-stone-950 px-4 text-sm font-black text-white disabled:bg-neutral-300`}>
                                        {isExpenseSaving ? 'Saving' : expenseForm.id ? 'Update Expense' : 'Save Expense'}
                                    </button>
                                </div>
                            </div>
                        </form>

                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">Expenses</h2>
                            <div className="mt-4 space-y-3">
                                {expenses.length ? expenses.map((expense) => (
                                    <div key={expense.id} className="flex flex-col gap-3 rounded-lg border border-neutral-100 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="font-black text-stone-900">{expense.category}</p>
                                            <p className="text-xs font-semibold text-stone-500">{expense.expenseDate} {expense.description ? `| ${expense.description}` : ''}</p>
                                            <p className="mt-1 font-black text-stone-950">{formatRupiah(expense.amount)}</p>
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" onClick={() => setExpenseForm({ id: expense.id, category: expense.category, description: expense.description ?? '', amount: expense.amount, expense_date: expense.expenseDate })} className="h-9 rounded-lg border border-neutral-200 px-3 text-xs font-black hover:bg-stone-50">Edit</button>
                                            <button type="button" onClick={() => setDeletingExpense(expense)} className="h-9 rounded-lg border border-red-200 px-3 text-xs font-black text-red-600 hover:bg-red-50">Delete</button>
                                        </div>
                                    </div>
                                )) : (
                                    <EmptyState>Belum ada expense.</EmptyState>
                                )}
                            </div>
                        </section>
                    </div>
                </div>

                {forceClose.shift ? (
                    <AccessibleDialog
                        as="form"
                        labelledBy="reports-force-close-title"
                        onClose={() => setForceClose({ shift: null, closing_cash: '', note: '' })}
                        onSubmit={forceCloseShift}
                        className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl outline-none"
                    >
                            <h2 id="reports-force-close-title" className="text-lg font-black text-stone-950">Force Close Shift #{forceClose.shift.id}</h2>
                            <p className="mt-1 text-sm font-semibold text-stone-500">Expected cash: {formatRupiah(forceClose.shift.expectedCash)}</p>
                            <label className="mt-5 block">
                                <span className="text-sm font-black text-stone-950">Closing cash</span>
                                <input type="number" min="0" value={forceClose.closing_cash} onChange={(event) => setForceClose((form) => ({ ...form, closing_cash: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" required />
                                {forceCloseErrors.closing_cash ? <p className="mt-1 text-xs font-semibold text-red-600">{forceCloseErrors.closing_cash[0]}</p> : null}
                            </label>
                            <label className="mt-4 block">
                                <span className="text-sm font-black text-stone-950">Reason</span>
                                <textarea value={forceClose.note} onChange={(event) => setForceClose((form) => ({ ...form, note: event.target.value }))} className="mt-2 min-h-24 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" required />
                                {forceCloseErrors.note ? <p className="mt-1 text-xs font-semibold text-red-600">{forceCloseErrors.note[0]}</p> : null}
                            </label>
                            <div className="mt-5 grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setForceClose({ shift: null, closing_cash: '', note: '' })} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50">Cancel</button>
                                <button type="submit" disabled={isShiftLoading} className="h-11 rounded-xl bg-red-600 px-4 text-sm font-black text-white disabled:bg-neutral-300">Force Close</button>
                            </div>
                    </AccessibleDialog>
                ) : null}

                {deletingExpense ? (
                    <AccessibleDialog
                        labelledBy="delete-expense-title"
                        onClose={() => setDeletingExpense(null)}
                        className="w-full max-w-[380px] rounded-xl bg-white p-5 shadow-2xl outline-none"
                    >
                            <h2 id="delete-expense-title" className="text-lg font-black text-stone-950">Delete expense?</h2>
                            <p className="mt-2 text-sm font-semibold text-stone-500">{deletingExpense.category} - {formatRupiah(deletingExpense.amount)}</p>
                            <div className="mt-5 grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setDeletingExpense(null)} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50">Cancel</button>
                                <button type="button" onClick={deleteExpense} disabled={isDeletingExpense} className="h-11 rounded-xl bg-red-600 px-4 text-sm font-black text-white disabled:bg-neutral-300">
                                    {isDeletingExpense ? 'Deleting' : 'Delete'}
                                </button>
                            </div>
                    </AccessibleDialog>
                ) : null}
            </AppShell>
        </>
    );
}
