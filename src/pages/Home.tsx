import { useAuth } from '../auth/AuthProvider'

export default function Home() {
    const { user, signOut } = useAuth()

    return (
        <div className="p-6">
            <h1 className="text-xl font-semibold">Hi, {user?.user_metadata?.full_name ?? user?.email}</h1>
            <button onClick={signOut} className="mt-4 rounded-lg border px-4 py-2">
                Sign out
            </button>
        </div>
    )
}