import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

export const getProducts = async () => {
  const response = await api.get('/products')
  console.log('Products received:', response.data)
  return response.data
}

export const placeOrder = async (orderData) => {
  const response = await api.post('/orders', orderData)
  return response.data
}

export default api
