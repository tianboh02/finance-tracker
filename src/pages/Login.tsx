import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'

export default function Login() {
    const { user, loading, signInWithGoogle } = useAuth()

    if (!loading && user) return <Navigate to="/" replace />

    return (
        <div className="flex h-full flex-col items-center justify-center gap-6 p-6">
            <h1 className="text-3xl font-bold text-slate-900">Finance Tracker</h1>
            <p className="text-slate-500">Track your spending, stay on budget.</p>
            <button
                onClick={signInWithGoogle}
                className="rounded-xl bg-slate-900 px-6 py-3 font-medium text-white active:scale-95"
            >
                Continue with Google
            </button>
        </div>
    )
}