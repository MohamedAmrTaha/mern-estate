import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ListingItem from '../components/ListingItem'
import useFetch from '../hooks/useFetch'
import { apiFetch } from '../utils/api'

const PAGE_SIZE = 9

// The sidebar. Its starting values come from the URL, so searches can be shared.
function Filters({ params }) {
  const navigate = useNavigate()
  const [filters, setFilters] = useState({
    searchTerm: params.get('searchTerm') || '',
    type: params.get('type') || 'all',
    offer: params.get('offer') === 'true',
    parking: params.get('parking') === 'true',
    furnished: params.get('furnished') === 'true',
    sort: `${params.get('sort') || 'createdAt'}_${params.get('order') || 'desc'}`,
  })

  const handleChange = (e) => {
    const { id, name, type, value, checked } = e.target
    const key = name === 'type' ? 'type' : id
    setFilters({ ...filters, [key]: type === 'checkbox' ? checked : value })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const { sort, ...rest } = filters
    const [field, order] = sort.split('_')
    const query = new URLSearchParams({ ...rest, sort: field, order })
    navigate(`/search?${query.toString()}`)
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-8'>
      <label className='flex items-center gap-2'>
        <span className='whitespace-nowrap font-semibold'>Search Term:</span>
        <input type='text' id='searchTerm' placeholder='Search...'
          className='border rounded-lg p-3 w-full bg-white'
          value={filters.searchTerm} onChange={handleChange} />
      </label>
      <div className='flex gap-4 flex-wrap items-center'>
        <span className='font-semibold'>Type:</span>
        {[['all', 'Rent & Sale'], ['rent', 'Rent'], ['sale', 'Sale']].map(([value, label]) => (
          <label key={value} className='flex gap-2 items-center'>
            <input type='radio' name='type' value={value} className='w-5 h-5'
              checked={filters.type === value} onChange={handleChange} />
            {label}
          </label>
        ))}
        <label className='flex gap-2 items-center'>
          <input type='checkbox' id='offer' className='w-5 h-5'
            checked={filters.offer} onChange={handleChange} />
          Offer
        </label>
      </div>
      <div className='flex gap-4 flex-wrap items-center'>
        <span className='font-semibold'>Amenities:</span>
        {[['parking', 'Parking'], ['furnished', 'Furnished']].map(([id, label]) => (
          <label key={id} className='flex gap-2 items-center'>
            <input type='checkbox' id={id} className='w-5 h-5'
              checked={filters[id]} onChange={handleChange} />
            {label}
          </label>
        ))}
      </div>
      <label className='flex items-center gap-2'>
        <span className='font-semibold'>Sort:</span>
        <select id='sort' className='border rounded-lg p-3 bg-white'
          value={filters.sort} onChange={handleChange}>
          <option value='regularPrice_desc'>Price high to low</option>
          <option value='regularPrice_asc'>Price low to high</option>
          <option value='createdAt_desc'>Latest</option>
          <option value='createdAt_asc'>Oldest</option>
        </select>
      </label>
      <button className='bg-slate-700 text-white p-3 rounded-lg uppercase hover:opacity-95 cursor-pointer'>
        Search
      </button>
    </form>
  )
}

function Results({ query }) {
  const baseUrl = `/api/listing/get?${query ? `${query}&` : ''}limit=${PAGE_SIZE}`
  const { data: firstPage, error, loading } = useFetch(baseUrl)
  const [extra, setExtra] = useState([])
  const [lastPageSize, setLastPageSize] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState(null)

  const listings = firstPage ? [...firstPage, ...extra] : []
  // A full page means there may be more results
  const showMore = firstPage && (lastPageSize ?? firstPage.length) === PAGE_SIZE

  const handleShowMore = async () => {
    try {
      setLoadingMore(true)
      setMoreError(null)
      const page = await apiFetch(`${baseUrl}&startIndex=${listings.length}`)
      setExtra((prev) => [...prev, ...page])
      setLastPageSize(page.length)
    } catch (err) {
      setMoreError(err.message)
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className='p-7 flex flex-wrap gap-4'>
      {loading && <p className='text-xl text-slate-700 text-center w-full'>Loading...</p>}
      {error && <p className='text-xl text-red-700 w-full'>{error}</p>}
      {firstPage && listings.length === 0 && (
        <p className='text-xl text-slate-700'>No listing found!</p>
      )}
      {listings.map((listing) => (
        <ListingItem key={listing.id} listing={listing} />
      ))}
      {moreError && <p className='text-red-700 w-full text-center'>{moreError}</p>}
      {showMore && (
        <button type='button' onClick={handleShowMore} disabled={loadingMore}
          className='text-green-700 hover:underline p-7 text-center w-full cursor-pointer'>
          {loadingMore ? 'Loading...' : 'Show more'}
        </button>
      )}
    </div>
  )
}

export default function Search() {
  const [params] = useSearchParams()
  const query = params.toString()

  return (
    <div className='flex flex-col md:flex-row'>
      <div className='p-7 border-b-2 md:border-b-0 md:border-r-2 md:min-h-screen md:w-96 shrink-0'>
        {/* A new URL remounts these components, which resets their state */}
        <Filters key={query} params={params} />
      </div>
      <div className='flex-1'>
        <h1 className='text-3xl font-semibold border-b p-3 text-slate-700 mt-5'>Listing results:</h1>
        <Results key={query} query={query} />
      </div>
    </div>
  )
}
