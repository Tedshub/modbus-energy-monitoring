import PrimaryButton from '@/Components/PrimaryButton';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();

        post(route('verification.send'));
    };

    return (
        <GuestLayout
            title="Verifikasi Email Operator"
            subtitle="Konfirmasi alamat surel Anda untuk mengaktifkan akses penuh"
        >
            <Head title="Verifikasi Email — SICEKEL IoT" />

            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs text-slate-600 leading-relaxed">
                Terima kasih telah mendaftar. Sebelum memulai, mohon verifikasi alamat email Anda dengan mengeklik tautan yang baru saja kami kirimkan ke email Anda. Jika email belum diterima, kami dapat mengirimkannya kembali.
            </div>

            {status === 'verification-link-sent' && (
                <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs font-medium text-emerald-800">
                    Tautan verifikasi baru telah berhasil dikirimkan ke alamat email yang Anda daftarkan.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <PrimaryButton
                        className="w-full sm:w-auto justify-center rounded-xl bg-slate-900 py-2.5 px-4 text-xs font-semibold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 transition-all duration-150"
                        disabled={processing}
                    >
                        {processing ? 'Mengirimkan...' : 'Kirim Ulang Email Verifikasi'}
                    </PrimaryButton>

                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
                    >
                        Keluar Akun
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
