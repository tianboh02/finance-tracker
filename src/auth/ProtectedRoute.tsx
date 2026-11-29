import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider'
import Logo from '../components/Logo'

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth()
    const location = useLocation()

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center">
                <Logo named className="h-28 w-28 rounded-[22%]" />
            </div>
        )
    }
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    return <>{children}</>
}