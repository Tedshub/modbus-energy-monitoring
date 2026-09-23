export default function ApplicationLogo({ className = 'h-10 w-10', withText = false, textClassName = '' }) {
    return (
        <div className="flex items-center gap-3">
            <div className={`relative flex items-center justify-center rounded-xl bg-slate-900 shadow-sm border border-slate-800 ${className}`}>
                {/* Minimalist IoT Energy / Power Node Vector */}
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-3/5 w-3/5 text-sky-400"
                >
                    <path
                        d="M13 2L3 14H12L11 22L21 10H12L13 2Z"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
                {/* Subtle telemetry pulse dot */}
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
            </div>

            {withText && (
                <div className={`flex flex-col ${textClassName}`}>
                    <span className="font-bold tracking-tight text-slate-900 text-lg leading-tight">
                        SICEKEL
                    </span>
                    <span className="text-[10px] tracking-wider uppercase font-semibold text-slate-500">
                        IoT Energy Intelligence
                    </span>
                </div>
            )}
        </div>
    );
}
