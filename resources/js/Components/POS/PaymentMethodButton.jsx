export default function PaymentMethodButton({ method, active, onClick }) {
    return (
        <button
            type="button"
            onClick={() => onClick(method)}
            className={`h-11 rounded-xl border px-4 text-sm font-black transition ${
                active
                    ? 'border-[#128bf2] bg-[#e8f4ff] text-[#0879d6]'
                    : 'border-neutral-200 bg-white text-stone-700 hover:border-[#dfaa8a] hover:bg-[#fff7f1]'
            }`}
        >
            {method}
        </button>
    );
}
