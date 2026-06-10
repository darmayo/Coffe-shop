const services = [
    'Point of sale responsive',
    'Manajemen menu dan harga',
    'Dashboard admin siap dikembangkan',
    'Auth login dan register dari Breeze',
];

export default function Services() {
    return (
        <section id="services" className="bg-white px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
                <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#9b6048]">
                    Services
                </p>
                <h2 className="mt-3 text-3xl font-black text-stone-950 sm:text-4xl">
                    Fondasi fitur yang rapi untuk pengembangan berikutnya.
                </h2>
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {services.map((service) => (
                        <div key={service} className="border border-stone-200 bg-[#f7efe9] p-5 shadow-sm">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-xl font-black text-[#9b6048]">
                                +
                            </div>
                            <h3 className="mt-5 text-lg font-black text-stone-950">{service}</h3>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
