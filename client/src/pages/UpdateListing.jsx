import { useNavigate, useParams } from 'react-router-dom'
import ListingForm from '../components/ListingForm'
import useFetch from '../hooks/useFetch'
import { apiFetch } from '../utils/api'

export default function UpdateListing() {
  const { listingId } = useParams()
  const navigate = useNavigate()
  const { data: listing, error, loading } = useFetch(`/api/listing/get/${listingId}`)

  const handleUpdate = async (values) => {
    await apiFetch(`/api/listing/update/${listingId}`, { body: values })
    navigate(`/listing/${listingId}`)
  }

  return (
    <main className='p-3 max-w-4xl mx-auto'>
      <h1 className='text-3xl font-semibold text-center my-7'>Update a Listing</h1>
      {loading && <p className='text-center'>Loading...</p>}
      {error && <p className='text-center text-red-700'>{error}</p>}
      {listing && (
        <ListingForm
          key={listing.id}
          initialValues={listing}
          submitLabel='Update listing'
          onSubmit={handleUpdate}
        />
      )}
    </main>
  )
}
