import axios from 'axios'

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://sri-priya-textiles-api.onrender.com/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const getProducts = async () => {
  const response = await api.get('/products')
  return response.data
}

export const placeOrder = async (orderData) => {
  const response = await api.post('/orders', orderData)
  return response.data
}

export default api