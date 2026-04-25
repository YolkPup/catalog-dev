import Link from 'next/link'

export default function NotFound() {
    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#0B0F19] px-4">
            <div className="max-w-md w-full text-center">
                <div className="bg-white dark:bg-[#131B2F] rounded-3xl shadow-xl border border-gray-200 dark:border-white/5 p-10 overflow-hidden">
                    <div className="flex h-20 w-20 mx-auto items-center justify-center rounded-3xl bg-blue-50 dark:bg-primary/10 text-primary mb-6">
                        <span className="material-symbols-outlined text-5xl">search_off</span>
                    </div>
                    <h1 className="text-6xl font-black text-gray-900 dark:text-white mb-2">404</h1>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                        Page not found
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-8 leading-relaxed">
                        The page you&apos;re looking for doesn&apos;t exist or has been moved.
                    </p>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-primary/25 transition-all"
                    >
                        <span className="material-symbols-outlined text-xl">home</span>
                        Back to Home
                    </Link>
                </div>
            </div>
        </div>
    )
}
