import React from 'react'
import { FaSearch } from 'react-icons/fa'
import { useSelector } from 'react-redux'
import { Link, useLocation, useNavigate } from 'react-router-dom'

function SearchBar() {
    const navigate = useNavigate()
    const { search } = useLocation()

    const handleSubmit = (e) => {
        e.preventDefault()
        // Keep the other filters already in the URL and replace only the search term
        const params = new URLSearchParams(search)
        params.set('searchTerm', new FormData(e.target).get('searchTerm'))
        navigate(`/search?${params.toString()}`)
    }

    return (
        <form onSubmit={handleSubmit} className='bg-slate-100 rounded-lg p-3 flex items-center'>
            {/* The key resets the input whenever the URL's search term changes */}
            <input
                key={search}
                name='searchTerm'
                type="text"
                placeholder='Search...'
                defaultValue={new URLSearchParams(search).get('searchTerm') || ''}
                className='bg-transparent focus:outline-none w-24 sm:w-64'
            />
            <button type='submit' aria-label='Search' className='cursor-pointer'>
                <FaSearch className='text-slate-600'/>
            </button>
        </form>
    )
}

export default function Header() {
  const { currentUser } = useSelector((state) => state.user)
  return (
    <header className='bg-slate-200 shadow-md'>
        <div className='flex justify-between items-center max-w-6xl mx-auto p-3 gap-2'>
            <Link to="/">
                <h1 className='font-bold text-sm sm:text-xl flex flex-wrap'>
                    <span className='text-slate-500'>
                        Estate
                    </span>
                    <span className='text-slate-700'>
                        Hub
                    </span>
                </h1>
            </Link>
            <SearchBar />
            <ul className='flex gap-4 items-center'>
                <li className='hidden sm:inline text-slate-700 hover:underline'>
                    <Link to="/">Home</Link>
                </li>
                <li className='hidden sm:inline text-slate-700 hover:underline'>
                    <Link to="/about">About</Link>
                </li>
                <li className='text-slate-700 hover:underline'>
                    {currentUser ? (
                        <Link to="/profile">
                            <img
                                src={currentUser.photo}
                                alt='Profile'
                                referrerPolicy='no-referrer'
                                className='rounded-full h-7 w-7 object-cover'
                            />
                        </Link>
                    ) : (
                        <Link to="/signin">Sign in</Link>
                    )}
                </li>
            </ul>
        </div>
    </header>
  )
}
