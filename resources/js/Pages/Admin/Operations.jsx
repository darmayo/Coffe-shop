import AppShell from '@/Components/POS/AppShell';
import AccessibleDialog from '@/Components/AccessibleDialog';
import { formatRupiah } from '@/data/products';
import { Head } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';

const today = () => new Date().toISOString().slice(0, 10);
const tabs = ['Shift Control', 'Stock Movements', 'Audit Logs', 'Exports'];
const exportTypes = ['orders', 'shifts', 'expenses', 'stock_movements'];
const auditEntityOptions = [
    { label: 'All entities', value: '' },
    { label: 'Order', value: 'App\\Models\\Order' },
    { label: 'Staff/User', value: 'App\\Models\\User' },
    { label: 'Menu Item', value: 'App\\Models\\MenuItem' },
    { label: 'Cashier Shift', value: 'App\\Models\\CashierShift' },
    { label: 'Expense', value: 'App\\Models\\Expense' },
    { label: 'Stock Movement', value: 'App\\Models\\StockMovement' },
];

function Notice({ notice }) {
    if (!notice) {
        return null;
    }

    return (
        <div className={`rounded-lg px-4 py-3 text-sm font-semibold ${notice.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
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

function Pager({ meta, onPage }) {
    if (!meta || meta.lastPage <= 1) {
        return null;
    }

    return (
        <div className="mt-4 flex items-center justify-end gap-2 text-xs font-black">
            <button type="button" disabled={meta.currentPage <= 1} onClick={() => onPage(meta.currentPage - 1)} className="h-9 rounded-lg border border-neutral-200 px-3 disabled:opacity-40">
                Prev
            </button>
            <span className="text-stone-500">Page {meta.currentPage} / {meta.lastPage}</span>
            <button type="button" disabled={meta.currentPage >= meta.lastPage} onClick={() => onPage(meta.currentPage + 1)} className="h-9 rounded-lg border border-neutral-200 px-3 disabled:opacity-40">
                Next
            </button>
        </div>
    );
}

function MoneyLine({ label, value }) {
    return (
        <span className="flex justify-between gap-3">
            <span>{label}</span>
            <strong className="text-stone-900">{formatRupiah(value ?? 0)}</strong>
        </span>
    );
}

function JsonBlock({ title, values }) {
    return (
        <div>
            <h3 className="text-sm font-black text-stone-950">{title}</h3>
            <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-stone-950 p-3 text-xs font-semibold text-white">
                {JSON.stringify(values ?? {}, null, 2)}
            </pre>
        </div>
    );
}

export default function Operations() {
    const [activeTab, setActiveTab] = useState('Shift Control');
    const [notice, setNotice] = useState(null);
    const [shiftStatus, setShiftStatus] = useState('open');
    const [shifts, setShifts] = useState([]);
    const [isShiftLoading, setIsShiftLoading] = useState(false);
    const [shiftError, setShiftError] = useState(null);
    const [forceClose, setForceClose] = useState({ shift: null, closing_cash: '', note: '', confirm: false });
    const [forceCloseErrors, setForceCloseErrors] = useState({});
    const [movements, setMovements] = useState([]);
    const [movementMeta, setMovementMeta] = useState(null);
    const [movementType, setMovementType] = useState('');
    const [isMovementLoading, setIsMovementLoading] = useState(false);
    const [movementError, setMovementError] = useState(null);
    const [auditLogs, setAuditLogs] = useState([]);
    const [auditMeta, setAuditMeta] = useState(null);
    const [auditFilters, setAuditFilters] = useState({ action: '', auditable_type: '', start_date: '', end_date: '' });
    const [selectedAuditLog, setSelectedAuditLog] = useState(null);
    const [isAuditLoading, setIsAuditLoading] = useState(false);
    const [auditError, setAuditError] = useState(null);
    const [exportRange, setExportRange] = useState({ start_date: today(), end_date: today() });
    const [exportingType, setExportingType] = useState(null);

    useEffect(() => {
        loadShifts();
    }, [shiftStatus]);

    useEffect(() => {
        loadMovements(1);
    }, [movementType]);

    useEffect(() => {
        loadAuditLogs(1);
    }, []);

    const exportRangeParams = useMemo(() => ({
        start_date: exportRange.start_date || today(),
        end_date: exportRange.end_date || today(),
    }), [exportRange]);

    async function loadShifts() {
        setIsShiftLoading(true);
        setShiftError(null);

        try {
            const response = await window.axios.get('/api/shifts', {
                params: shiftStatus ? { status: shiftStatus } : {},
            });
            setShifts(response.data.data);
        } catch (error) {
            const message = error.response?.data?.message ?? 'Shift gagal dimuat.';
            setShiftError(message);
            setNotice({ type: 'error', message });
        } finally {
            setIsShiftLoading(false);
        }
    }

    async function loadMovements(page = 1) {
        setIsMovementLoading(true);
        setMovementError(null);

        try {
            const response = await window.axios.get('/api/stock-movements', {
                params: { page, type: movementType || undefined },
            });
            setMovements(response.data.data);
            setMovementMeta(response.data.meta);
        } catch (error) {
            const message = error.response?.data?.message ?? 'Stock movement gagal dimuat.';
            setMovementError(message);
            setNotice({ type: 'error', message });
        } finally {
            setIsMovementLoading(false);
        }
    }

    async function loadAuditLogs(page = 1) {
        setIsAuditLoading(true);
        setAuditError(null);

        try {
            const response = await window.axios.get('/api/audit-logs', {
                params: {
                    page,
                    action: auditFilters.action || undefined,
                    auditable_type: auditFilters.auditable_type || undefined,
                    start_date: auditFilters.start_date || undefined,
                    end_date: auditFilters.end_date || undefined,
                },
            });
            setAuditLogs(response.data.data);
            setAuditMeta(response.data.meta);
        } catch (error) {
            const message = error.response?.data?.message ?? 'Audit log gagal dimuat.';
            setAuditError(message);
            setNotice({ type: 'error', message });
        } finally {
            setIsAuditLoading(false);
        }
    }

    async function submitForceClose(event) {
        event.preventDefault();

        if (!forceClose.shift) {
            return;
        }

        if (!forceClose.confirm) {
            setForceClose((form) => ({ ...form, confirm: true }));
            return;
        }

        setIsShiftLoading(true);
        setForceCloseErrors({});

        try {
            await window.axios.post(`/api/shifts/${forceClose.shift.id}/force-close`, {
                closing_cash: Number(forceClose.closing_cash || 0),
                note: forceClose.note,
            });
            setForceClose({ shift: null, closing_cash: '', note: '', confirm: false });
            setNotice({ type: 'success', message: 'Force close success.' });
            loadShifts();
            loadAuditLogs(1);
        } catch (error) {
            setForceCloseErrors(error.response?.data?.errors ?? {});
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Force close gagal.' });
        } finally {
            setIsShiftLoading(false);
        }
    }

    async function exportCsv(type) {
        setExportingType(type);

        try {
            const response = await window.axios.get('/reports/export', {
                params: { type, ...exportRangeParams },
                responseType: 'blob',
            });
            const blobUrl = URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = `${type}-${exportRangeParams.start_date}-${exportRangeParams.end_date}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(blobUrl);
            setNotice({ type: 'success', message: 'Export success.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Export failed.' });
        } finally {
            setExportingType(null);
        }
    }

    return (
        <>
            <Head title="Admin Operations" />
            <AppShell active="Operations">
                <div className="mx-auto w-full max-w-[1200px] space-y-5">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">Admin Operations</h1>
                            <p className="mt-1 text-sm font-semibold text-stone-500">Operational controls, stock audit, and recent activity.</p>
                        </div>
                    </div>

                    <Notice notice={notice} />

                    <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white p-1 shadow-sm">
                        <div className="grid min-w-[640px] grid-cols-4 gap-1">
                            {tabs.map((tab) => (
                                <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`h-11 rounded-lg text-sm font-black ${activeTab === tab ? 'bg-stone-950 text-white' : 'text-stone-600 hover:bg-stone-50'}`}>
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>

                    {activeTab === 'Shift Control' ? (
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <h2 className="text-base font-black text-stone-950">Shift Control</h2>
                                <select value={shiftStatus} onChange={(event) => setShiftStatus(event.target.value)} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                    <option value="open">Open</option>
                                    <option value="closed">Closed</option>
                                    <option value="">All</option>
                                </select>
                            </div>
                            <div className="mt-4 space-y-3">
                                {isShiftLoading && !shifts.length ? <EmptyState>Loading shifts...</EmptyState> : null}
                                {shiftError ? <EmptyState>{shiftError}</EmptyState> : null}
                                {!isShiftLoading && !shiftError && shifts.length ? shifts.map((shift) => (
                                    <div key={shift.id} className="rounded-lg border border-neutral-200 p-4">
                                        <div className="grid gap-3 text-sm lg:grid-cols-[1fr_1fr_auto]">
                                            <div>
                                                <p className="font-black text-stone-950">Shift #{shift.id} - {shift.cashier}</p>
                                                <p className="mt-1 text-xs font-semibold text-stone-500">{shift.openedAt} to {shift.closedAt ?? 'open'} | {shift.status}</p>
                                            </div>
                                            <div className="grid gap-1 text-xs font-semibold text-stone-600 sm:grid-cols-2">
                                                <MoneyLine label="Opening" value={shift.openingCash} />
                                                <MoneyLine label="Expected" value={shift.expectedCash} />
                                                <MoneyLine label="Closing" value={shift.closingCash} />
                                                <MoneyLine label="Difference" value={shift.cashDifference} />
                                                <MoneyLine label="Cash" value={shift.reconciliation?.cashSales} />
                                                <MoneyLine label="Non-cash" value={shift.reconciliation?.nonCashSales} />
                                            </div>
                                            {shift.status === 'open' ? (
                                                <button type="button" onClick={() => setForceClose({ shift, closing_cash: '', note: '', confirm: false })} className="h-10 rounded-xl border border-red-200 px-4 text-xs font-black text-red-600 hover:bg-red-50">
                                                    Force Close
                                                </button>
                                            ) : null}
                                        </div>
                                    </div>
                                )) : null}
                                {!isShiftLoading && !shiftError && !shifts.length ? <EmptyState>Belum ada shift di filter ini.</EmptyState> : null}
                            </div>
                        </section>
                    ) : null}

                    {activeTab === 'Stock Movements' ? (
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <h2 className="text-base font-black text-stone-950">Stock Movements</h2>
                                <select value={movementType} onChange={(event) => setMovementType(event.target.value)} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                    <option value="">All types</option>
                                    <option value="sale">Sale</option>
                                    <option value="restore">Restore</option>
                                    <option value="adjustment">Adjustment</option>
                                    <option value="restock">Restock</option>
                                </select>
                            </div>
                            <div className="mt-4 overflow-x-auto">
                                {isMovementLoading && !movements.length ? <EmptyState>Loading stock movements...</EmptyState> : null}
                                {movementError ? <EmptyState>{movementError}</EmptyState> : null}
                                {!isMovementLoading && !movementError && movements.length ? (
                                    <table className="min-w-full text-left text-sm">
                                        <thead className="text-xs font-black text-stone-500">
                                            <tr>
                                                <th className="py-2 pr-4">Time</th>
                                                <th className="py-2 pr-4">Menu</th>
                                                <th className="py-2 pr-4">Type</th>
                                                <th className="py-2 pr-4">Change</th>
                                                <th className="py-2 pr-4">Stock</th>
                                                <th className="py-2 pr-4">User</th>
                                                <th className="py-2 pr-4">Reason</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {movements.map((movement) => (
                                                <tr key={movement.id}>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{movement.time}</td>
                                                    <td className="py-3 pr-4 font-black text-stone-950">{movement.menuItem ?? '-'}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{movement.type}</td>
                                                    <td className="py-3 pr-4 font-black text-stone-950">{movement.quantityChange > 0 ? '+' : ''}{movement.quantityChange}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{movement.stockBefore ?? '-'} to {movement.stockAfter ?? '-'}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{movement.user ?? '-'}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-500">{movement.reason ?? '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : null}
                                {!isMovementLoading && !movementError && !movements.length ? <EmptyState>Belum ada stock movement.</EmptyState> : null}
                            </div>
                            <Pager meta={movementMeta} onPage={loadMovements} />
                        </section>
                    ) : null}

                    {activeTab === 'Audit Logs' ? (
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-col justify-between gap-3">
                                <h2 className="text-base font-black text-stone-950">Audit Logs</h2>
                                <form onSubmit={(event) => { event.preventDefault(); loadAuditLogs(1); }} className="grid gap-2 md:grid-cols-[1fr_180px_150px_150px_auto]">
                                    <input value={auditFilters.action} onChange={(event) => setAuditFilters((filters) => ({ ...filters, action: event.target.value }))} placeholder="Action" className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                    <select value={auditFilters.auditable_type} onChange={(event) => setAuditFilters((filters) => ({ ...filters, auditable_type: event.target.value }))} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]">
                                        {auditEntityOptions.map((option) => <option key={option.label} value={option.value}>{option.label}</option>)}
                                    </select>
                                    <input type="date" value={auditFilters.start_date} onChange={(event) => setAuditFilters((filters) => ({ ...filters, start_date: event.target.value }))} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                    <input type="date" value={auditFilters.end_date} onChange={(event) => setAuditFilters((filters) => ({ ...filters, end_date: event.target.value }))} className="h-10 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                    <button type="submit" disabled={isAuditLoading} className="h-10 rounded-xl bg-stone-950 px-4 text-sm font-black text-white disabled:bg-neutral-300">
                                        {isAuditLoading ? 'Loading' : 'Filter'}
                                    </button>
                                </form>
                            </div>
                            <div className="mt-4 overflow-x-auto">
                                {isAuditLoading && !auditLogs.length ? <EmptyState>Loading audit logs...</EmptyState> : null}
                                {auditError ? <EmptyState>{auditError}</EmptyState> : null}
                                {!isAuditLoading && !auditError && auditLogs.length ? (
                                    <table className="min-w-full text-left text-sm">
                                        <thead className="text-xs font-black text-stone-500">
                                            <tr>
                                                <th className="py-2 pr-4">Time</th>
                                                <th className="py-2 pr-4">Actor</th>
                                                <th className="py-2 pr-4">Action</th>
                                                <th className="py-2 pr-4">Entity</th>
                                                <th className="py-2 pr-4">IP Address</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-neutral-100">
                                            {auditLogs.map((log) => (
                                                <tr key={log.id} className="cursor-pointer hover:bg-stone-50" onClick={() => setSelectedAuditLog(log)}>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{log.time}</td>
                                                    <td className="py-3 pr-4 font-black text-stone-950">{log.actorName ?? log.actor ?? 'System'}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{log.actionLabel ?? log.action}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-700">{log.entity ?? '-'}</td>
                                                    <td className="py-3 pr-4 font-semibold text-stone-500">{log.ipAddress ?? '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : null}
                                {!isAuditLoading && !auditError && !auditLogs.length ? <EmptyState>Belum ada audit log.</EmptyState> : null}
                            </div>
                            <Pager meta={auditMeta} onPage={loadAuditLogs} />
                        </section>
                    ) : null}

                    {activeTab === 'Exports' ? (
                        <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                            <h2 className="text-base font-black text-stone-950">Exports</h2>
                            <div className="mt-4 grid gap-3 sm:grid-cols-[160px_160px]">
                                <label className="text-sm font-black text-stone-950">
                                    Start date
                                    <input type="date" value={exportRange.start_date} onChange={(event) => setExportRange((range) => ({ ...range, start_date: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                </label>
                                <label className="text-sm font-black text-stone-950">
                                    End date
                                    <input type="date" value={exportRange.end_date} onChange={(event) => setExportRange((range) => ({ ...range, end_date: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" />
                                </label>
                            </div>
                            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                                {exportTypes.map((type) => (
                                    <button key={type} type="button" onClick={() => exportCsv(type)} disabled={exportingType !== null} className="h-11 rounded-xl border border-neutral-300 px-3 text-xs font-black text-stone-700 hover:bg-stone-50 disabled:opacity-50">
                                        {exportingType === type ? 'Exporting' : `Export ${type.replace('_', ' ')}`}
                                    </button>
                                ))}
                            </div>
                        </section>
                    ) : null}
                </div>

                {forceClose.shift ? (
                    <AccessibleDialog
                        as="form"
                        labelledBy="force-close-title"
                        onClose={() => setForceClose({ shift: null, closing_cash: '', note: '', confirm: false })}
                        onSubmit={submitForceClose}
                        className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-2xl outline-none"
                    >
                            <h2 id="force-close-title" className="text-lg font-black text-stone-950">Force Close Shift #{forceClose.shift.id}</h2>
                            <p className="mt-1 text-sm font-semibold text-stone-500">Expected cash: {formatRupiah(forceClose.shift.expectedCash)}</p>
                            <label className="mt-5 block">
                                <span className="text-sm font-black text-stone-950">Closing cash</span>
                                <input type="number" min="0" value={forceClose.closing_cash} onChange={(event) => setForceClose((form) => ({ ...form, closing_cash: event.target.value, confirm: false }))} className="mt-2 h-11 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" required />
                                {forceCloseErrors.closing_cash ? <p className="mt-1 text-xs font-semibold text-red-600">{forceCloseErrors.closing_cash[0]}</p> : null}
                            </label>
                            <label className="mt-4 block">
                                <span className="text-sm font-black text-stone-950">Reason</span>
                                <textarea value={forceClose.note} onChange={(event) => setForceClose((form) => ({ ...form, note: event.target.value, confirm: false }))} className="mt-2 min-h-24 w-full rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]" required />
                                {forceCloseErrors.note ? <p className="mt-1 text-xs font-semibold text-red-600">{forceCloseErrors.note[0]}</p> : null}
                            </label>
                            {forceClose.confirm ? (
                                <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Submit again to confirm force close.</p>
                            ) : null}
                            <div className="mt-5 grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setForceClose({ shift: null, closing_cash: '', note: '', confirm: false })} className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50">Cancel</button>
                                <button type="submit" disabled={isShiftLoading} className="h-11 rounded-xl bg-red-600 px-4 text-sm font-black text-white disabled:bg-neutral-300">
                                    {forceClose.confirm ? 'Confirm Close' : 'Force Close'}
                                </button>
                            </div>
                    </AccessibleDialog>
                ) : null}

                {selectedAuditLog ? (
                    <AccessibleDialog
                        labelledBy="audit-log-detail-title"
                        onClose={() => setSelectedAuditLog(null)}
                        className="max-h-[90vh] w-full max-w-[760px] overflow-auto rounded-xl bg-white p-5 shadow-2xl outline-none"
                    >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <h2 id="audit-log-detail-title" className="text-lg font-black text-stone-950">Audit Log Detail</h2>
                                    <p className="mt-1 text-sm font-semibold text-stone-500">{selectedAuditLog.actionLabel ?? selectedAuditLog.action}</p>
                                </div>
                                <button type="button" onClick={() => setSelectedAuditLog(null)} className="h-9 rounded-lg border border-neutral-200 px-3 text-xs font-black text-stone-700 hover:bg-stone-50">
                                    Close
                                </button>
                            </div>
                            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>Actor</span><strong className="text-stone-900">{selectedAuditLog.actorName ?? selectedAuditLog.actor ?? 'System'}</strong></p>
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>Action</span><strong className="text-stone-900">{selectedAuditLog.actionLabel ?? selectedAuditLog.action}</strong></p>
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>Entity</span><strong className="text-stone-900">{selectedAuditLog.entityLabel ?? '-'}</strong></p>
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>Entity ID</span><strong className="text-stone-900">{selectedAuditLog.auditableId ?? '-'}</strong></p>
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>Timestamp</span><strong className="text-stone-900">{selectedAuditLog.time}</strong></p>
                                <p className="flex justify-between gap-3 font-semibold text-stone-600"><span>IP Address</span><strong className="text-stone-900">{selectedAuditLog.ipAddress ?? '-'}</strong></p>
                            </div>
                            <div className="mt-4 rounded-lg border border-neutral-200 p-3 text-xs font-semibold text-stone-600">
                                <span className="font-black text-stone-950">User agent:</span> {selectedAuditLog.userAgent ?? '-'}
                            </div>
                            <div className="mt-5 grid gap-4 lg:grid-cols-2">
                                <JsonBlock title="Old values" values={selectedAuditLog.oldValues} />
                                <JsonBlock title="New values" values={selectedAuditLog.newValues} />
                            </div>
                    </AccessibleDialog>
                ) : null}
            </AppShell>
        </>
    );
}
