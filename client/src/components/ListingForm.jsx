import { useState } from 'react'
import { uploadImages, validateImages } from '../utils/api'

const MAX_IMAGES = 6

const emptyListing = {
  imageUrls: [],
  name: '',
  description: '',
  address: '',
  type: 'rent',
  bedrooms: 1,
  bathrooms: 1,
  regularPrice: 50,
  discountPrice: 0,
  offer: false,
  parking: false,
  furnished: false,
}

const inputClass = 'border p-3 rounded-lg bg-white'
const numberClass = 'p-3 border border-gray-300 rounded-lg bg-white w-32'

// The form shared by the "create listing" and "update listing" pages.
export default function ListingForm({ initialValues, submitLabel, onSubmit }) {
  const [formData, setFormData] = useState(() => {
    const values = { ...emptyListing }
    // Copy only the editable fields (not id, userRef, createdAt, ...)
    Object.keys(emptyListing).forEach((key) => {
      if (initialValues?.[key] != null) values[key] = initialValues[key]
    })
    return values
  })
  const [files, setFiles] = useState([])
  const [progress, setProgress] = useState(null) // null means "not uploading"
  const [uploadError, setUploadError] = useState(null)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const uploading = progress !== null

  const handleChange = (e) => {
    const { id, name, type, value, checked } = e.target
    if (name === 'type') {
      setFormData((prev) => ({ ...prev, type: value }))
    } else {
      setFormData((prev) => ({ ...prev, [id]: type === 'checkbox' ? checked : value }))
    }
  }

  const handleImageUpload = async () => {
    if (files.length === 0) {
      setUploadError('Choose at least one image first')
      return
    }
    if (files.length + formData.imageUrls.length > MAX_IMAGES) {
      setUploadError(`You can only upload ${MAX_IMAGES} images per listing`)
      return
    }
    const invalid = validateImages(files)
    if (invalid) {
      setUploadError(invalid)
      return
    }
    try {
      setUploadError(null)
      setProgress(0)
      const urls = await uploadImages(files, setProgress)
      setFormData((prev) => ({ ...prev, imageUrls: [...prev.imageUrls, ...urls] }))
    } catch (err) {
      setUploadError(err.message)
    } finally {
      setProgress(null)
    }
  }

  const handleRemoveImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, i) => i !== index),
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const regularPrice = Number(formData.regularPrice)
    const discountPrice = formData.offer ? Number(formData.discountPrice) : 0
    if (formData.imageUrls.length < 1) {
      setError('You must upload at least one image')
      return
    }
    if (formData.offer && discountPrice >= regularPrice) {
      setError('Discount price must be lower than the regular price')
      return
    }
    try {
      setSubmitting(true)
      setError(null)
      await onSubmit({
        ...formData,
        bedrooms: Number(formData.bedrooms),
        bathrooms: Number(formData.bathrooms),
        regularPrice,
        discountPrice,
      })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  const priceUnit = formData.type === 'rent' && (
    <span className='text-xs'>($ / month)</span>
  )

  return (
    <form onSubmit={handleSubmit} className='flex flex-col sm:flex-row gap-4'>
      <div className='flex flex-col gap-4 flex-1'>
        <input type='text' placeholder='Name' className={inputClass} id='name'
          maxLength='62' minLength='10' required
          value={formData.name} onChange={handleChange} />
        <textarea placeholder='Description' className={inputClass} id='description' required
          value={formData.description} onChange={handleChange} />
        <input type='text' placeholder='Address' className={inputClass} id='address' required
          value={formData.address} onChange={handleChange} />

        <div className='flex gap-6 flex-wrap'>
          {[['sale', 'Sell'], ['rent', 'Rent']].map(([value, label]) => (
            <label key={value} className='flex gap-2 items-center'>
              <input type='radio' name='type' value={value} className='w-5 h-5'
                checked={formData.type === value} onChange={handleChange} />
              {label}
            </label>
          ))}
          {[['parking', 'Parking spot'], ['furnished', 'Furnished'], ['offer', 'Offer']].map(([id, label]) => (
            <label key={id} className='flex gap-2 items-center'>
              <input type='checkbox' id={id} className='w-5 h-5'
                checked={formData[id]} onChange={handleChange} />
              {label}
            </label>
          ))}
        </div>

        <div className='flex flex-wrap gap-6'>
          <label className='flex items-center gap-2'>
            <input type='number' id='bedrooms' min='1' max='10' required className={numberClass}
              value={formData.bedrooms} onChange={handleChange} />
            Beds
          </label>
          <label className='flex items-center gap-2'>
            <input type='number' id='bathrooms' min='1' max='10' required className={numberClass}
              value={formData.bathrooms} onChange={handleChange} />
            Baths
          </label>
          <label className='flex items-center gap-2'>
            <input type='number' id='regularPrice' min='50' max='10000000' required className={numberClass}
              value={formData.regularPrice} onChange={handleChange} />
            <span className='flex flex-col items-center'>Regular price {priceUnit}</span>
          </label>
          {formData.offer && (
            <label className='flex items-center gap-2'>
              <input type='number' id='discountPrice' min='0' max='10000000' required className={numberClass}
                value={formData.discountPrice} onChange={handleChange} />
              <span className='flex flex-col items-center'>Discounted price {priceUnit}</span>
            </label>
          )}
        </div>
      </div>

      <div className='flex flex-col flex-1 gap-4'>
        <p className='font-semibold'>
          Images:
          <span className='font-normal text-gray-600 ml-2'>
            The first image will be the cover (max {MAX_IMAGES})
          </span>
        </p>
        <div className='flex gap-4'>
          <input type='file' id='images' accept='image/*' multiple
            className='p-3 border border-gray-300 rounded w-full'
            onChange={(e) => setFiles(Array.from(e.target.files))} />
          <button type='button' disabled={uploading} onClick={handleImageUpload}
            className='p-3 text-green-700 border border-green-700 rounded uppercase hover:shadow-lg disabled:opacity-80 cursor-pointer'>
            {uploading ? `${progress}%` : 'Upload'}
          </button>
        </div>
        {uploadError && <p className='text-red-700 text-sm'>{uploadError}</p>}
        {formData.imageUrls.map((url, index) => (
          <div key={url} className='flex justify-between p-3 border items-center'>
            <img src={url} alt={`Listing image ${index + 1}`} className='w-20 h-20 object-contain rounded-lg' />
            <button type='button' onClick={() => handleRemoveImage(index)}
              className='p-3 text-red-700 rounded-lg uppercase hover:opacity-75 cursor-pointer'>
              Delete
            </button>
          </div>
        ))}
        <button disabled={submitting || uploading}
          className='p-3 bg-slate-700 text-white rounded-lg uppercase hover:opacity-95 disabled:opacity-80 cursor-pointer'>
          {submitting ? 'Saving...' : submitLabel}
        </button>
        {error && <p className='text-red-700 text-sm'>{error}</p>}
      </div>
    </form>
  )
}
