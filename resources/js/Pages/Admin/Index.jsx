import AdminLayout from '@/Layouts/AdminLayout';
import { Head } from '@inertiajs/react';

export default function Index() {
    return (
        <AdminLayout title="Admin Panel">
            <Head title="Admin Panel" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {['Menu', 'Orders', 'Staff', 'Reports'].map((item) => (
                    <section key={item} className="border border-stone-200 bg-white p-6 shadow-sm">
                        <p className="text-sm font-semibold uppercase tracking-wide text-[#9b6048]">
                            Module
                        </p>
                        <h2 className="mt-3 text-2xl font-black text-stone-950">{item}</h2>
                        <p className="mt-3 text-sm leading-6 text-stone-600">
                            Placeholder untuk pengembangan admin panel berikutnya.
                        </p>
                    </section>
                ))}
            </div>
        </AdminLayout>
    );
}
