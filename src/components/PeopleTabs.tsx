import { NavLink } from 'react-router-dom'

const tab = ({ isActive }: { isActive: boolean }) =>
    `flex-1 rounded-lg py-2 text-center text-sm font-medium transition ${isActive ? 'bg-accent-600 text-white' : 'text-slate-500'
    }`

export default function PeopleTabs() {
    return (
        <div className="bg-card flex gap-1 rounded-xl p-1">
            <NavLink to="/groups" className={tab}>Groups</NavLink>
            <NavLink to="/friends" className={tab}>Friends</NavLink>
        </div>
    )
}