import React, { useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { signOutSuccess, updateUserSuccess } from '../redux/user/userSlice'
import { apiFetch, uploadImages, validateImages } from '../utils/api'

export default function Profile() {
  const { currentUser } = useSelector((state) => state.user)
  const dispatch = useDispatch()
  const fileRef = useRef(null)
  const [formData, setFormData] = useState({})
  const [progress, setProgress] = useState(null)
  const [uploadError, setUploadError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [listings, setListings] = useState(null) // null means "not requested yet"
  const [listingsError, setListingsError] = useState(null)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value })
    setSuccess(false)
  }

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    e.target.value = '' // allow picking the same file again
    if (!file) return
    const invalid = validateImages([file])
    if (invalid) {
      setUploadError(invalid)
      return
    }
    try {
      setUploadError(null)
      setSuccess(false)
      setProgress(0)
      const [url] = await uploadImages([file], setProgress)
      setFormData((prev) => ({ ...prev, photo: url }))
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setProgress(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    // Send only what changed; an empty password means "keep the current one"
    const changes = Object.fromEntries(
      Object.entries(formData).filter(([, value]) => value !== '')
    )
    if (Object.keys(changes).length === 0) return
    try {
      setSaving(true)
      setError(null)
      setSuccess(false)
      const user = await apiFetch(`/api/user/update/${currentUser.id}`, { body: changes })
      dispatch(updateUserSuccess(user))
      setSuccess(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteUser = async () => {
    if (!window.confirm('Delete your account? This cannot be undone.')) return
    try {
      setError(null)
      await apiFetch(`/api/user/delete/${currentUser.id}`, { method: 'DELETE' })
      dispatch(signOutSuccess())
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSignOut = async () => {
    try {
      setError(null)
      await apiFetch('/api/auth/signout')
      dispatch(signOutSuccess())
    } catch (err) {
      setError(err.message)
    }
  }

  const handleShowListings = async () => {
    try {
      setListingsError(null)
      setListings(await apiFetch(`/api/user/listings/${currentUser.id}`))
    } catch (err) {
      setListingsError(err.message)
    }
  }

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Delete this listing?')) return
    try {
      setListingsError(null)
      await apiFetch(`/api/listing/delete/${id}`, { method: 'DELETE' })
      setListings((prev) => prev.filter((listing) => listing.id !== id))
    } catch (err) {
      setListingsError(err.message)
    }
  }

  return (
    <div className='p-3 max-w-lg mx-auto'>
      <h1 className='text-3xl font-semibold text-center my-7'>Profile</h1>
      <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
        <input type='file' ref={fileRef} hidden accept='image/*' onChange={handleFileChange} />
        <button type='button' onClick={() => fileRef.current.click()}
          title='Change profile picture' className='self-center mt-2 cursor-pointer'>
          <img
            src={formData.photo || currentUser.photo}
            alt='Profile'
            referrerPolicy='no-referrer'
            className='rounded-full h-24 w-24 object-cover'
          />
        </button>
        <p className='text-sm self-center'>
          {uploadError ? (
            <span className='text-red-700'>{uploadError}</span>
          ) : progress !== null ? (
            <span className='text-slate-700'>Uploading {progress}%</span>
          ) : formData.photo && !success ? (
            <span className='text-green-700'>Image uploaded. Press Update to save it.</span>
          ) : null}
        </p>
        <input type='text' id='username' placeholder='Username' required
          defaultValue={currentUser.username} onChange={handleChange}
          className='border p-3 rounded-lg bg-white' />
        <input type='email' id='email' placeholder='Email' required
          defaultValue={currentUser.email} onChange={handleChange}
          className='border p-3 rounded-lg bg-white' />
        <input type='password' id='password' placeholder='New password' autoComplete='new-password'
          onChange={handleChange} className='border p-3 rounded-lg bg-white' />
        <button disabled={saving || progress !== null}
          className='bg-slate-700 text-white rounded-lg p-3 uppercase hover:opacity-95 disabled:opacity-80 cursor-pointer'>
          {saving ? 'Saving...' : 'Update'}
        </button>
        <Link to='/create-listing'
          className='bg-green-700 text-white p-3 rounded-lg uppercase text-center hover:opacity-95'>
          Create listing
        </Link>
      </form>

      <div className='flex justify-between mt-5'>
        <button type='button' onClick={handleDeleteUser} className='text-red-700 cursor-pointer'>
          Delete account
        </button>
        <button type='button' onClick={handleSignOut} className='text-red-700 cursor-pointer'>
          Sign out
        </button>
      </div>
      {error && <p className='text-red-700 mt-5'>{error}</p>}
      {success && <p className='text-green-700 mt-5'>Profile updated successfully!</p>}

      <button type='button' onClick={handleShowListings}
        className='text-green-700 w-full mt-4 cursor-pointer'>
        Show listings
      </button>
      {listingsError && <p className='text-red-700 mt-5'>{listingsError}</p>}
      {listings?.length === 0 && <p className='text-center mt-5'>You have no listings yet.</p>}
      {listings?.length > 0 && (
        <div className='flex flex-col gap-4'>
          <h2 className='text-center mt-7 text-2xl font-semibold'>Your Listings</h2>
          {listings.map((listing) => (
            <div key={listing.id} className='border rounded-lg p-3 flex justify-between items-center gap-4'>
              <Link to={`/listing/${listing.id}`}>
                <img src={listing.imageUrls?.[0]} alt={listing.name} className='h-16 w-16 object-contain' />
              </Link>
              <Link to={`/listing/${listing.id}`}
                className='text-slate-700 font-semibold hover:underline truncate flex-1'>
                {listing.name}
              </Link>
              <div className='flex flex-col items-center'>
                <button type='button' onClick={() => handleDeleteListing(listing.id)}
                  className='text-red-700 uppercase cursor-pointer'>
                  Delete
                </button>
                <Link to={`/update-listing/${listing.id}`} className='text-green-700 uppercase'>
                  Edit
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
