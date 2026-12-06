import { useNavigate } from 'react-router-dom'
import ListingForm from '../components/ListingForm'
import { apiFetch } from '../utils/api'

export default function CreateListing() {
  const navigate = useNavigate()

  const handleCreate = async (listing) => {
    // The server sets the owner from the auth cookie
    const created = await apiFetch('/api/listing/create', { body: listing })
    navigate(`/listing/${created.id}`)
  }

  return (
    <main className='p-3 max-w-4xl mx-auto'>
      <h1 className='text-3xl font-semibold text-center my-7'>Create a Listing</h1>
      <ListingForm submitLabel='Create listing' onSubmit={handleCreate} />
    </main>
  )
}
