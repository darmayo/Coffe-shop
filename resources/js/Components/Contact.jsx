export default function Contact() {
    return (
        <section id="contact" className="bg-white px-4 py-16 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[0.8fr_1.2fr]">
                <div>
                    <p className="text-sm font-bold uppercase tracking-[0.24em] text-[#9b6048]">
                        Contact
                    </p>
                    <h2 className="mt-3 text-3xl font-black text-stone-950 sm:text-4xl">
                        Siap dihubungkan ke backend Laravel.
                    </h2>
                    <p className="mt-5 leading-7 text-stone-700">
                        Form ini masih frontend. Nanti bisa dibuat controller, validasi,
                        notifikasi email, atau penyimpanan pesan ke database.
                    </p>
                </div>

                <form className="grid gap-4 bg-[#f7efe9] p-5 shadow-sm sm:p-6">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <input
                            type="text"
                            placeholder="Nama"
                            className="border-stone-300 bg-white focus:border-[#b7795f] focus:ring-[#b7795f]"
                        />
                        <input
                            type="email"
                            placeholder="Email"
                            className="border-stone-300 bg-white focus:border-[#b7795f] focus:ring-[#b7795f]"
                        />
                    </div>
                    <textarea
                        rows="5"
                        placeholder="Pesan"
                        className="border-stone-300 bg-white focus:border-[#b7795f] focus:ring-[#b7795f]"
                    />
                    <button
                        type="button"
                        className="justify-self-start rounded-full bg-stone-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-stone-800"
                    >
                        Kirim Pesan
                    </button>
                </form>
            </div>
        </section>
    );
}
