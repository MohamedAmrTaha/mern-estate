import React from 'react'
import { Link } from 'react-router-dom'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/navigation'
import ListingItem from '../components/ListingItem'
import useFetch from '../hooks/useFetch'

function ListingSection({ title, linkText, linkTo, listings }) {
  if (!listings?.length) return null
  return (
    <section>
      <div className='my-3'>
        <h2 className='text-2xl font-semibold text-slate-600'>{title}</h2>
        <Link className='text-sm text-blue-800 hover:underline' to={linkTo}>{linkText}</Link>
      </div>
      <div className='flex flex-wrap gap-4'>
        {listings.map((listing) => (
          <ListingItem key={listing.id} listing={listing} />
        ))}
      </div>
    </section>
  )
}

export default function Home() {
  const offers = useFetch('/api/listing/get?offer=true&limit=4')
  const rentals = useFetch('/api/listing/get?type=rent&limit=4')
  const sales = useFetch('/api/listing/get?type=sale&limit=4')
  const error = offers.error || rentals.error || sales.error

  return (
    <div>
      <div className='flex flex-col gap-6 py-28 px-3 max-w-6xl mx-auto'>
        <h1 className='text-slate-700 font-bold text-3xl lg:text-6xl'>
          Find your next <span className='text-slate-500'>perfect</span>
          <br />
          place with ease
        </h1>
        <p className='text-gray-400 text-xs sm:text-sm'>
          EstateHub is the best place to find your next perfect place to live.
          <br />
          We have a wide range of properties for you to choose from.
        </p>
        <Link to='/search' className='text-xs sm:text-sm text-blue-800 font-bold hover:underline'>
          Let&apos;s get started...
        </Link>
      </div>

      {offers.data?.length > 0 && (
        <Swiper modules={[Navigation]} navigation>
          {offers.data.map((listing) => (
            <SwiperSlide key={listing.id}>
              <Link to={`/listing/${listing.id}`} aria-label={listing.name}
                className='block h-[500px] bg-center bg-cover'
                style={{ backgroundImage: `url("${listing.imageUrls?.[0]}")` }} />
            </SwiperSlide>
          ))}
        </Swiper>
      )}

      <div className='max-w-6xl mx-auto p-3 flex flex-col gap-8 my-10'>
        {error && <p className='text-red-700'>{error}</p>}
        <ListingSection title='Recent offers' linkText='Show more offers'
          linkTo='/search?offer=true' listings={offers.data} />
        <ListingSection title='Recent places for rent' linkText='Show more places for rent'
          linkTo='/search?type=rent' listings={rentals.data} />
        <ListingSection title='Recent places for sale' linkText='Show more places for sale'
          linkTo='/search?type=sale' listings={sales.data} />
      </div>
    </div>
  )
}
