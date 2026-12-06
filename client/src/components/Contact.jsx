import { useState } from 'react'
import useFetch from '../hooks/useFetch'

// Lets a signed-in visitor email the owner of a listing.
export default function Contact({ listing }) {
  const { data: landlord, error, loading } = useFetch(`/api/user/${listing.userRef}`)
  const [message, setMessage] = useState('')

  if (loading) return <p>Loading contact details...</p>
  if (error) return <p className='text-red-700'>{error}</p>

  const subject = encodeURIComponent(`Regarding ${listing.name}`)
  const body = encodeURIComponent(message)

  return (
    <div className='flex flex-col gap-2'>
      <p>
        Contact <span className='font-semibold'>{landlord.username}</span> for{' '}
        <span className='font-semibold'>{listing.name}</span>
      </p>
      <textarea
        id='message'
        rows='2'
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder='Enter your message here...'
        className='w-full border p-3 rounded-lg bg-white'
      />
      <a
        href={`mailto:${landlord.email}?subject=${subject}&body=${body}`}
        className='bg-slate-700 text-white text-center p-3 uppercase rounded-lg hover:opacity-95'
      >
        Send message
      </a>
    </div>
  )
}
