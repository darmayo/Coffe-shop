import AppShell from '@/Components/POS/AppShell';
import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';

const emptyForm = {
    id: null,
    name: '',
    email: '',
    role: 'cashier',
    is_active: true,
    password: '',
    password_confirmation: '',
};

export default function Staff({ staff: initialStaff = [], roles = [], canManageAdmins = false }) {
    const [staff, setStaff] = useState(initialStaff);
    const [form, setForm] = useState(emptyForm);
    const [isSaving, setIsSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const visibleRoles = useMemo(
        () => roles.filter((role) => canManageAdmins || role !== 'admin'),
        [roles, canManageAdmins],
    );

    function editStaff(person) {
        setForm({
            id: person.id,
            name: person.name,
            email: person.email,
            role: person.role,
            is_active: person.isActive,
            password: '',
            password_confirmation: '',
        });
        setNotice(null);
    }

    function resetForm() {
        setForm(emptyForm);
    }

    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    async function saveStaff(event) {
        event.preventDefault();
        setIsSaving(true);

        const payload = {
            name: form.name,
            email: form.email,
            role: form.role,
            is_active: form.is_active,
        };

        if (form.password) {
            payload.password = form.password;
            payload.password_confirmation = form.password_confirmation;
        }

        try {
            const response = form.id
                ? await window.axios.put(`/api/staff/${form.id}`, payload)
                : await window.axios.post('/api/staff', payload);
            const saved = response.data.data;

            setStaff((items) => {
                if (form.id) {
                    return items.map((item) => (item.id === saved.id ? saved : item));
                }

                return [saved, ...items].sort((a, b) => a.name.localeCompare(b.name));
            });
            setNotice({ type: 'success', message: 'Staff saved.' });
            resetForm();
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Staff gagal disimpan.' });
        } finally {
            setIsSaving(false);
        }
    }

    async function deactivateStaff(person) {
        if (!window.confirm(`Deactivate ${person.name}?`)) {
            return;
        }

        try {
            const response = await window.axios.delete(`/api/staff/${person.id}`);
            const saved = response.data.data;
            setStaff((items) => items.map((item) => (item.id === saved.id ? saved : item)));
            setNotice({ type: 'success', message: 'Staff deactivated.' });
        } catch (error) {
            setNotice({ type: 'error', message: error.response?.data?.message ?? 'Staff gagal dinonaktifkan.' });
        }
    }

    return (
        <>
            <Head title="Staff" />
            <AppShell active="Staff">
                <div className="mx-auto w-full max-w-[1200px]">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl font-black text-stone-950 sm:text-3xl">Staff</h1>
                            <p className="mt-1 text-sm font-semibold text-stone-500">
                                Manage users, roles, and access status.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={resetForm}
                            className="rounded-xl bg-stone-950 px-4 py-3 text-sm font-black text-white hover:bg-stone-800"
                        >
                            New Staff
                        </button>
                    </div>

                    {notice ? (
                        <div
                            className={`mt-4 rounded-lg px-4 py-3 text-sm font-semibold ${
                                notice.type === 'error'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-emerald-50 text-emerald-700'
                            }`}
                        >
                            {notice.message}
                        </div>
                    ) : null}

                    <form onSubmit={saveStaff} className="mt-5 grid gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_1fr_150px_120px]">
                        <input
                            value={form.name}
                            onChange={(event) => updateField('name', event.target.value)}
                            required
                            placeholder="Name"
                            className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <input
                            value={form.email}
                            onChange={(event) => updateField('email', event.target.value)}
                            required
                            type="email"
                            placeholder="Email"
                            className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <select
                            value={form.role}
                            onChange={(event) => updateField('role', event.target.value)}
                            className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        >
                            {visibleRoles.map((role) => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                        <label className="flex h-11 items-center gap-2 rounded-xl border border-neutral-300 px-3 text-sm font-semibold">
                            <input
                                type="checkbox"
                                checked={form.is_active}
                                onChange={(event) => updateField('is_active', event.target.checked)}
                            />
                            Active
                        </label>
                        <input
                            value={form.password}
                            onChange={(event) => updateField('password', event.target.value)}
                            required={!form.id}
                            type="password"
                            placeholder={form.id ? 'New password optional' : 'Password'}
                            className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <input
                            value={form.password_confirmation}
                            onChange={(event) => updateField('password_confirmation', event.target.value)}
                            required={!form.id || Boolean(form.password)}
                            type="password"
                            placeholder="Confirm password"
                            className="h-11 rounded-xl border border-neutral-300 text-sm font-semibold focus:border-[#dfaa8e] focus:ring-[#dfaa8e]"
                        />
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="h-11 rounded-xl bg-[#128bf2] px-4 text-sm font-black text-white hover:bg-[#0879d6] disabled:bg-neutral-300"
                        >
                            {isSaving ? 'Saving' : form.id ? 'Update' : 'Create'}
                        </button>
                        {form.id ? (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="h-11 rounded-xl border border-neutral-300 px-4 text-sm font-black text-stone-700 hover:bg-stone-50"
                            >
                                Cancel
                            </button>
                        ) : null}
                    </form>

                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {staff.length ? staff.map((person) => (
                            <section key={person.id} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#dfaa8a] text-xl font-black text-stone-950">
                                        {person.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="truncate text-lg font-black text-stone-950">{person.name}</h2>
                                        <p className="mt-1 text-sm font-semibold text-stone-500">{person.role}</p>
                                        <span
                                            className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-black ${
                                                person.isActive
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-stone-100 text-stone-600'
                                            }`}
                                        >
                                            {person.status}
                                        </span>
                                    </div>
                                </div>
                                <div className="mt-5 space-y-2 text-sm">
                                    <div className="flex justify-between gap-3">
                                        <span className="text-stone-500">Email</span>
                                        <span className="truncate font-semibold text-stone-900">{person.email}</span>
                                    </div>
                                    <div className="flex justify-between gap-3">
                                        <span className="text-stone-500">Last update</span>
                                        <span className="font-semibold text-stone-900">{person.lastActive}</span>
                                    </div>
                                </div>
                                <div className="mt-5 grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => editStaff(person)}
                                        className="h-10 rounded-xl border border-neutral-200 text-xs font-black hover:bg-[#fff7f1]"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!person.isActive}
                                        onClick={() => deactivateStaff(person)}
                                        className="h-10 rounded-xl border border-neutral-200 text-xs font-black text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Deactivate
                                    </button>
                                </div>
                            </section>
                        )) : (
                            <div className="rounded-xl border border-dashed border-neutral-300 bg-white/60 p-8 text-center text-sm font-semibold text-stone-500 sm:col-span-2 lg:col-span-3">
                                Belum ada staff.
                            </div>
                        )}
                    </div>
                </div>
            </AppShell>
        </>
    );
}
