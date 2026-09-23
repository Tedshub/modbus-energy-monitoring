import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children, title, subtitle }) {
    return (
        <div className="relative min-h-screen flex flex-col justify-center items-center bg-slate-50 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:24px_24px] px-4 py-12 sm:px-6 lg:px-8 text-slate-800">
            {/* Ambient subtle light glow */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-sky-100/60 to-blue-50/50 rounded-full blur-3xl" />
            </div>

            {/* Top Brand Header */}
            <div className="flex flex-col items-center mb-8 text-center">
                <Link href="/" className="inline-flex items-center gap-3 transition-transform hover:scale-105 duration-200">
                    <ApplicationLogo className="h-12 w-12" withText={true} textClassName="text-left" />
                </Link>

                {(title || subtitle) && (
                    <div className="mt-4">
                        {title && (
                            <h2 className="text-xl font-bold tracking-tight text-slate-900">
                                {title}
                            </h2>
                        )}
                        {subtitle && (
                            <p className="mt-1 text-xs text-slate-500">
                                {subtitle}
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Main Form Container */}
            <div className="w-full sm:max-w-md bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-200/60 p-6 sm:p-8 relative">
                {/* Subtle top accent bar */}
                <div className="absolute top-0 left-6 right-6 h-[2px] bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 rounded-full" />
                {children}
            </div>

            {/* Footer / System Meta */}
            <div className="mt-8 flex flex-col items-center gap-1 text-center text-xs text-slate-400">
                <p className="font-medium text-slate-500">
                    SICEKEL &bull; Sistem Monitoring Cerdas Kelistrikan
                </p>
                <p>
                    Integrasi Power Meter FORT FCN300-3E4Y &bull; REST API HTTP/HTTPS
                </p>
            </div>
        </div>
    );
}
