import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import { FaBath, FaBed, FaChair, FaMapMarkerAlt, FaParking, FaShare } from 'react-icons/fa'
import Contact from '../components/Contact'
import useFetch from '../hooks/useFetch'
import { formatPrice, pluralize } from '../utils/format'

function ListingDetails({ listing }) {
  const { currentUser } = useSelector((state) => state.user)
  const [copied, setCopied] = useState(false)
  const [contact, setContact] = useState(false)
  const isOwner = currentUser && String(listing.userRef) === String(currentUser.id)

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div>
      <Swiper modules={[Navigation]} navigation>
        {listing.imageUrls.map((url) => (
          <SwiperSlide key={url}>
            <div
              className='h-[550px] bg-center bg-cover'
              style={{ backgroundImage: `url("${url}")` }}
            />
          </SwiperSlide>
        ))}
      </Swiper>
      <button type='button' onClick={handleShare} aria-label='Copy link'
        className='fixed top-[13%] right-[3%] z-10 border rounded-full w-12 h-12 flex justify-center items-center bg-slate-100 cursor-pointer'>
        <FaShare className='text-slate-500' />
      </button>
      {copied && (
        <p className='fixed top-[23%] right-[5%] z-10 rounded-md bg-slate-100 p-2'>Link copied!</p>
      )}

      <div className='flex flex-col max-w-4xl mx-auto p-3 my-7 gap-4'>
        <p className='text-2xl font-semibold'>
          {listing.name} - ${formatPrice(listing.offer ? listing.discountPrice : listing.regularPrice)}
          {listing.type === 'rent' && ' / month'}
        </p>
        <p className='flex items-center mt-2 gap-2 text-slate-600 text-sm'>
          <FaMapMarkerAlt className='text-green-700' />
          {listing.address}
        </p>
        <div className='flex gap-4'>
          <p className='bg-red-900 w-full max-w-[200px] text-white text-center p-1 rounded-md'>
            {listing.type === 'rent' ? 'For Rent' : 'For Sale'}
          </p>
          {listing.offer && (
            <p className='bg-green-900 w-full max-w-[200px] text-white text-center p-1 rounded-md'>
              ${formatPrice(listing.regularPrice - listing.discountPrice)} OFF
            </p>
          )}
        </div>
        <p className='text-slate-800 whitespace-pre-line'>
          <span className='font-semibold text-black'>Description - </span>
          {listing.description}
        </p>
        <ul className='text-green-900 font-semibold text-sm flex flex-wrap items-center gap-4 sm:gap-6'>
          <li className='flex items-center gap-1 whitespace-nowrap'>
            <FaBed className='text-lg' />
            {pluralize(listing.bedrooms, 'bed')}
          </li>
          <li className='flex items-center gap-1 whitespace-nowrap'>
            <FaBath className='text-lg' />
            {pluralize(listing.bathrooms, 'bath')}
          </li>
          <li className='flex items-center gap-1 whitespace-nowrap'>
            <FaParking className='text-lg' />
            {listing.parking ? 'Parking spot' : 'No parking'}
          </li>
          <li className='flex items-center gap-1 whitespace-nowrap'>
            <FaChair className='text-lg' />
            {listing.furnished ? 'Furnished' : 'Unfurnished'}
          </li>
        </ul>
        {!currentUser && (
          <Link to='/signin' className='text-blue-700 underline'>Sign in to contact the landlord</Link>
        )}
        {currentUser && !isOwner && !contact && (
          <button type='button' onClick={() => setContact(true)}
            className='bg-slate-700 text-white rounded-lg uppercase hover:opacity-95 p-3 cursor-pointer'>
            Contact landlord
          </button>
        )}
        {contact && !isOwner && <Contact listing={listing} />}
      </div>
    </div>
  )
}

export default function Listing() {
  const { listingId } = useParams()
  const { data: listing, error, loading } = useFetch(`/api/listing/get/${listingId}`)

  return (
    <main>
      {loading && <p className='text-center my-7 text-2xl'>Loading...</p>}
      {error && <p className='text-center my-7 text-2xl text-red-700'>{error}</p>}
      {listing && <ListingDetails key={listing.id} listing={listing} />}
    </main>
  )
}
