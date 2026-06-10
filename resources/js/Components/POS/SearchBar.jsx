export default function SearchBar({ value, onChange }) {
    return (
        <label className="relative block">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-stone-400">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                        d="m21 21-4.35-4.35m2.35-5.15a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                    />
                </svg>
            </span>
            <input
                aria-label="Search menu"
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder="Search menu"
                className="h-9 w-full min-w-[180px] rounded-md border border-neutral-300 bg-white pl-9 pr-3 text-xs font-semibold text-stone-800 shadow-sm transition placeholder:text-stone-400 focus:border-[#dfaa8e] focus:ring-[#dfaa8e] sm:w-[220px]"
            />
        </label>
    );
}
