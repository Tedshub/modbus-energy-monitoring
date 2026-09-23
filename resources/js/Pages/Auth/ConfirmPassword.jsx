import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.confirm'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout
            title="Konfirmasi Keamanan"
            subtitle="Area terproteksi sistem monitoring SICEKEL"
        >
            <Head title="Konfirmasi Kata Sandi — SICEKEL IoT" />

            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-600 leading-relaxed">
                Ini adalah area operasional yang aman. Mohon konfirmasikan kata sandi Anda sebelum melanjutkan tindakan administratif.
            </div>

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <InputLabel htmlFor="password" value="Kata Sandi Akun" className="text-slate-700 font-semibold" />

                    <div className="relative mt-1">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </div>
                        <TextInput
                            id="password"
                            type="password"
                            name="password"
                            value={data.password}
                            className="block w-full pl-9 rounded-xl border-slate-200 bg-slate-50/50 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:ring-sky-500"
                            isFocused={true}
                            placeholder="Masukkan kata sandi Anda"
                            onChange={(e) => setData('password', e.target.value)}
                            required
                        />
                    </div>

                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div className="pt-2">
                    <PrimaryButton
                        className="w-full justify-center rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 transition-all duration-150"
                        disabled={processing}
                    >
                        {processing ? 'Memverifikasi...' : 'Konfirmasi Tindakan'}
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
