import { useState } from 'react';
import { getAuth, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { app } from '../firebase';
import { useDispatch } from 'react-redux';
import { signInSuccess, signInFailure } from '../redux/user/userSlice';
import { useNavigate } from 'react-router-dom';
export default function OAuth() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [error, setError] = useState(null);
    const handleGoogleClick = async () => {
        try {
            setError(null);
            const provider = new GoogleAuthProvider();
            const auth = getAuth(app);
            const result = await signInWithPopup(auth, provider);
            const res = await fetch('/api/auth/google', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    // The server should verify this token instead of trusting the fields below
                    idToken: await result.user.getIdToken(),
                    name: result.user.displayName,
                    email: result.user.email,
                    photo: result.user.photoURL
                })
            });
            const data = await res.json();
            if (data.success === false) {
                dispatch(signInFailure(data.message));
                return;
            }
            dispatch(signInSuccess(data));
            navigate('/');
        } catch (error) {
            console.log("Google Sign-In Error:", error);
            setError('Could not sign in with Google');
        }
    }
  return (
   <>
     <button type='button' className="bg-red-500 text-white p-3 rounded-lg uppercase hover:opacity-95 cursor-pointer" onClick={handleGoogleClick}>
       Continue with Google
     </button>
     {error && <p className="text-red-600">{error}</p>}
   </>
  )
}
