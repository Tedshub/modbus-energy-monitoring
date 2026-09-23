import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.email'));
    };

    return (
        <GuestLayout
            title="Pemulihan Kata Sandi"
            subtitle="Tautan reset akan dikirimkan ke alamat email terdaftar"
        >
            <Head title="Lupa Kata Sandi — SICEKEL IoT" />

            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-600 leading-relaxed">
                Masukkan alamat email yang terdaftar pada sistem SICEKEL. Kami akan mengirimkan tautan pemulihan kata sandi yang aman.
            </div>

            {status && (
                <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-medium text-emerald-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <InputLabel htmlFor="email" value="Alamat Email Terdaftar" className="text-slate-700 font-semibold" />

                    <div className="relative mt-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                            </svg>
                        </div>
                        <TextInput
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            className="block w-full pl-9 rounded-xl border-slate-200 bg-slate-50/50 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:ring-sky-500"
                            isFocused={true}
                            placeholder="operator@sicekel.local"
                            onChange={(e) => setData('email', e.target.value)}
                            required
                        />
                    </div>

                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div className="pt-2">
                    <PrimaryButton
                        className="w-full justify-center rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 transition-all duration-150"
                        disabled={processing}
                    >
                        {processing ? 'Mengirimkan Tautan...' : 'Kirim Tautan Pemulihan'}
                    </PrimaryButton>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4 text-center">
                    <Link
                        href={route('login')}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-800 inline-flex items-center gap-1.5 transition-colors"
                    >
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        <span>Kembali ke Halaman Masuk</span>
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
