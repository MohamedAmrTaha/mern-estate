import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

// Renders the child route only for signed-in users.
export default function PrivateRoute() {
  const { currentUser } = useSelector((state) => state.user)
  return currentUser ? <Outlet /> : <Navigate to="/signin" replace />
}
