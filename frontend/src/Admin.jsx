
import { useState } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_BASE_URL || 'https://sri-priya-textiles-api.onrender.com/api'

const categories = [
  'Shirts and Dress Materials',
  'Sarees',
  'Lungis and Dhotis',
  'Bedsheets and Towels',
  'School Uniforms',
  'Nighties',
]

const emptyProduct = {
  name: '',
  category: '',
  description: '',
  price: 0,
  wholesalePrice: 0,
  unit: 'piece',
  minimumOrderQuantity: 1,
  stockQuantity: 0,
  imageUrl: '',
  active: true,
  available: true,
  supplyType: 'READY_STOCK',
}

const money = value =>
  `₹${Number(value || 0).toLocaleString('en-IN')}`

const getId = item => item?.id ?? item?._id

// Always convert backend errors into text before displaying them.
const getErrorMessage = (err, fallback) => {
  const data = err.response?.data

  if (typeof data === 'string') return data

  return (
    data?.message ||
    data?.error ||
    `${fallback} (HTTP ${err.response?.status || 'Network error'})`
  )
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap');

.admin-app {
  min-height: 100vh;
  background: #f6f5ef;
  color: #263b32;
  font-family: 'DM Sans', sans-serif;
  display: flex;
}
.admin-sidebar {
  width: 250px;
  background: #15392e;
  color: white;
  padding: 30px 18px;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  min-height: 100vh;
}
.admin-brand {
  padding: 0 12px 30px;
  border-bottom: 1px solid rgba(255,255,255,.15);
}
.admin-brand h2 {
  font-family: 'Playfair Display', serif;
  font-size: 23px;
  font-weight: 500;
  margin: 0;
}
.admin-brand span {
  color: #c9aa74;
  font-size: 9px;
  letter-spacing: 3px;
  display: block;
  margin-top: 6px;
}
.admin-label {
  color: #aabbb0;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 2px;
  padding: 30px 12px 12px;
}
.admin-nav {
  display: grid;
  gap: 8px;
}
.admin-nav button {
  border: 0;
  border-radius: 5px;
  padding: 14px 13px;
  color: #d5e0d8;
  background: transparent;
  text-align: left;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
}
.admin-nav button:hover,
.admin-nav button.active {
  background: #315b49;
  color: white;
}
.admin-sidebar-bottom {
  margin-top: auto;
  padding-top: 30px;
}
.admin-sidebar-bottom button {
  width: 100%;
  padding: 13px;
  background: transparent;
  border: 1px solid rgba(255,255,255,.3);
  color: white;
  cursor: pointer;
  border-radius: 4px;
}
.admin-main {
  flex: 1;
  min-width: 0;
}
.admin-topbar {
  min-height: 82px;
  background: #fffefa;
  border-bottom: 1px solid #e8e3d9;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 35px;
  gap: 15px;
}
.admin-topbar h1 {
  font-family: 'Playfair Display', serif;
  font-weight: 500;
  font-size: 26px;
  margin: 0;
  color: #173c30;
}
.admin-topbar p {
  margin: 5px 0 0;
  font-size: 11px;
  color: #81877f;
}
.admin-refresh {
  background: #173c30;
  border: 0;
  color: white;
  padding: 12px 18px;
  cursor: pointer;
  font-weight: 700;
  border-radius: 3px;
}
.admin-content {
  padding: 32px;
  max-width: 1500px;
  margin: auto;
}
.admin-welcome {
  background: linear-gradient(110deg,#173c30,#315b49);
  color: white;
  padding: 30px;
  border-radius: 6px;
  margin-bottom: 25px;
}
.admin-welcome small {
  color: #d6bd91;
  letter-spacing: 2px;
  text-transform: uppercase;
  font-size: 10px;
}
.admin-welcome h2 {
  font-family: 'Playfair Display',serif;
  font-size: 29px;
  font-weight: 500;
  margin: 12px 0 5px;
}
.admin-welcome p {
  font-size: 12px;
  color: #dce5dd;
  margin: 0;
}
.admin-stats {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 18px;
  margin-bottom: 28px;
}
.admin-stat {
  background: #fffefa;
  padding: 23px;
  border: 1px solid #e8e3d9;
  border-radius: 5px;
}
.admin-stat span {
  color: #81877f;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
}
.admin-stat strong {
  display: block;
  color: #173c30;
  font-family: 'Playfair Display',serif;
  font-size: 34px;
  margin-top: 12px;
}
.admin-panel {
  background: #fffefa;
  border: 1px solid #e8e3d9;
  border-radius: 5px;
  margin-bottom: 25px;
  overflow: hidden;
}
.admin-panel-header {
  padding: 20px 23px;
  border-bottom: 1px solid #e8e3d9;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.admin-panel-header h3 {
  font-family: 'Playfair Display',serif;
  font-weight: 500;
  font-size: 21px;
  color: #173c30;
  margin: 0;
}
.admin-panel-body {
  padding: 22px;
}
.admin-table-wrap {
  width: 100%;
  overflow-x: auto;
}
.admin-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 720px;
}
.admin-table th {
  text-align: left;
  padding: 14px 13px;
  color: #777f77;
  background: #f8f6f0;
  font-size: 10px;
  letter-spacing: 1px;
  text-transform: uppercase;
}
.admin-table td {
  padding: 15px 13px;
  border-bottom: 1px solid #eeeae1;
  font-size: 12px;
  vertical-align: middle;
}
.admin-table tr:last-child td {
  border-bottom: 0;
}
.admin-table strong {
  color: #173c30;
}
.admin-order-id {
  font-size: 11px;
  font-weight: 700;
  color: #173c30;
  overflow-wrap: anywhere;
  min-width: 170px;
}
.admin-copy-id {
  margin-top: 6px;
  padding: 5px 8px;
  border: 1px solid #e2ded4;
  background: #f8f6f0;
  color: #536157;
  border-radius: 3px;
  cursor: pointer;
  font-size: 10px;
}
.admin-copy-id:hover {
  background: #e9e5d9;
}
.admin-btn {
  border: 0;
  padding: 10px 14px;
  border-radius: 3px;
  cursor: pointer;
  font-size: 11px;
  font-weight: 700;
}
.admin-btn-primary {
  background: #173c30;
  color: white;
}
.admin-btn-primary:hover {
  background: #315b49;
}
.admin-btn-gold {
  background: #c5a36a;
  color: #173c30;
}
.admin-btn-danger {
  background: #f8e8e5;
  color: #a43d34;
}
.admin-btn-light {
  background: #f0eee7;
  color: #394b40;
}
.admin-btn-paid {
  background: #28613c;
  color: white;
  margin-top: 8px;
  white-space: nowrap;
}
.admin-btn-paid:hover {
  background: #194a2b;
}
.admin-btn:disabled {
  opacity: .5;
  cursor: not-allowed;
}
.admin-actions {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
}
.admin-form-grid {
  display: grid;
  grid-template-columns: repeat(2,minmax(0,1fr));
  gap: 15px;
}
.admin-field {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.admin-field.full {
  grid-column: 1/-1;
}
.admin-field label {
  font-size: 11px;
  font-weight: 700;
  color: #536157;
}
.admin-field input,
.admin-field select,
.admin-field textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #e2ded4;
  border-radius: 3px;
  background: white;
  color: #263b32;
  outline: none;
  font-size: 12px;
}
.admin-field input:focus,
.admin-field select:focus,
.admin-field textarea:focus {
  border-color: #c5a36a;
}
.admin-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 22px;
  margin-top: 18px;
}
.admin-checks label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.admin-message {
  padding: 12px 15px;
  margin-bottom: 18px;
  border-radius: 4px;
  background: #e9f3eb;
  color: #28613c;
  font-size: 12px;
}
.admin-error {
  padding: 12px 15px;
  margin-bottom: 18px;
  border-radius: 4px;
  background: #faeae7;
  color: #a43d34;
  font-size: 12px;
}
.admin-pill {
  display: inline-block;
  padding: 6px 9px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 800;
  background: #eee;
  color: #555;
}
.admin-pill.PENDING { background: #fff0d8; color: #94651e; }
.admin-pill.CONFIRMED { background: #e6effb; color: #315e94; }
.admin-pill.COMPLETED { background: #e3f2e7; color: #28613c; }
.admin-pill.CANCELLED { background: #f8e6e3; color: #a43d34; }
.admin-pill.UNPAID { background: #fff0d8; color: #94651e; }
.admin-pill.PAID { background: #e3f2e7; color: #28613c; }

.admin-login-page {
  min-height: 100vh;
  background: linear-gradient(135deg,#102b23,#315b49);
  display: grid;
  place-items: center;
  padding: 20px;
  font-family: 'DM Sans',sans-serif;
}
.admin-login-card {
  background: #fffefa;
  width: min(420px,100%);
  padding: 42px;
  border-radius: 5px;
  box-shadow: 0 25px 80px rgba(0,0,0,.2);
}
.admin-login-card h1 {
  font-family: 'Playfair Display',serif;
  color: #173c30;
  font-size: 31px;
  font-weight: 500;
  margin: 0 0 7px;
}
.admin-login-card > p {
  color: #858a82;
  font-size: 12px;
  margin-bottom: 28px;
}
.admin-login-card .admin-field {
  margin-bottom: 16px;
}
.admin-login-card button {
  width: 100%;
  padding: 14px;
  background: #173c30;
  color: white;
  border: 0;
  font-weight: 800;
  cursor: pointer;
  margin-top: 10px;
}
.admin-login-logo {
  width: 52px;
  height: 52px;
  border: 1px solid #c5a36a;
  display: grid;
  place-items: center;
  color: #173c30;
  font-family: 'Playfair Display',serif;
  font-size: 25px;
  margin-bottom: 23px;
}
.admin-empty {
  text-align: center;
  padding: 35px;
  color: #858a82;
  font-size: 13px;
}
.admin-order-select {
  padding: 8px;
  border: 1px solid #e2ded4;
  background: white;
  border-radius: 3px;
  font-size: 11px;
}
.admin-call-link {
  display: inline-block;
  margin-top: 7px;
  color: #28613c;
  font-size: 11px;
  font-weight: 700;
}
@media(max-width:900px) {
  .admin-sidebar { width: 205px; }
  .admin-content { padding: 22px; }
}
@media(max-width:650px) {
  .admin-app { display: block; }
  .admin-sidebar {
    width: 100%;
    min-height: auto;
    padding: 15px;
  }
  .admin-brand { padding: 5px 8px 15px; }
  .admin-label { padding: 15px 8px 8px; }
  .admin-nav {
    display: flex;
    overflow-x: auto;
  }
  .admin-nav button { white-space: nowrap; }
  .admin-sidebar-bottom { padding-top: 12px; }
  .admin-sidebar-bottom button { padding: 9px; }
  .admin-topbar { padding: 15px; }
  .admin-topbar h1 { font-size: 21px; }
  .admin-content { padding: 14px; }
  .admin-stats { grid-template-columns: 1fr; gap: 10px; }
  .admin-stat { padding: 17px; }
  .admin-stat strong { font-size: 27px; }
  .admin-form-grid { grid-template-columns: 1fr; }
  .admin-field.full { grid-column: auto; }
  .admin-panel-body { padding: 14px; }
  .admin-welcome { padding: 22px; }
  .admin-panel-header { padding: 16px; }
}
`

function Admin() {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [page, setPage] = useState('dashboard')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyProduct)
  const [showAddForm, setShowAddForm] = useState(false)
  const [statusChanges, setStatusChanges] = useState({})
  const [savingOrder, setSavingOrder] = useState(null)
  const [savingPayment, setSavingPayment] = useState(null)
  const [deletingProduct, setDeletingProduct] = useState(null)

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  }

  const loadData = async (authToken = token) => {
    setLoading(true)
    setError('')

    try {
      const authHeaders = {
        Authorization: `Bearer ${authToken}`,
        'Content-Type': 'application/json',
      }

      const [ordersResponse, productsResponse] = await Promise.all([
        axios.get(`${API}/orders`, { headers: authHeaders }),
        axios.get(`${API}/products`, { headers: authHeaders }),
      ])

      setOrders(Array.isArray(ordersResponse.data) ? ordersResponse.data : [])
      setProducts(Array.isArray(productsResponse.data) ? productsResponse.data : [])
      setStatusChanges({})
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard data.'))
    } finally {
      setLoading(false)
    }
  }

  const login = async event => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await axios.post(`${API}/admin/login`, {
        username,
        password,
      })

      const authToken = response.data.token
      if (!authToken) throw new Error('Login response did not contain a token.')

      setToken(authToken)
      setPassword('')
      await loadData(authToken)
      setPage('dashboard')
    } catch (err) {
      setError(getErrorMessage(err, 'Login failed.'))
    } finally {
      setLoading(false)
    }
  }

  const refreshData = () => loadData()

  const logout = () => {
    setToken('')
    setOrders([])
    setProducts([])
    setPage('dashboard')
    setError('')
    setMessage('')
    setForm(emptyProduct)
  }

  const copyOrderId = async orderId => {
    try {
      await navigator.clipboard.writeText(String(orderId))
      setMessage('Full Order ID copied successfully.')
    } catch {
      setError('Unable to copy Order ID. Please select and copy it manually.')
    }
  }

  const startEdit = product => {
    setEditing(getId(product))
    setForm({
      ...emptyProduct,
      ...product,
      wholesalePrice: product.wholesalePrice ?? product.price ?? 0,
    })
    setShowAddForm(true)
    setError('')
    setMessage('')
  }

  const updateField = event => {
    const { name, value, type, checked } = event.target

    setForm(previous => ({
      ...previous,
      [name]: type === 'checkbox'
        ? checked
        : ['price', 'wholesalePrice', 'minimumOrderQuantity', 'stockQuantity'].includes(name)
          ? Number(value)
          : value,
    }))
  }

  const getProductPayload = () => ({
    ...form,
    price: Number(form.wholesalePrice),
    wholesalePrice: Number(form.wholesalePrice),
    minimumOrderQuantity: Number(form.minimumOrderQuantity),
    stockQuantity: Number(form.stockQuantity),
  })

  const saveProduct = async event => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (Number(form.wholesalePrice) <= 0) {
      setError('Enter a valid wholesale price.')
      return
    }

    try {
      await axios.put(`${API}/products/${editing}`, getProductPayload(), { headers })

      setMessage('Product updated successfully.')
      setEditing(null)
      setShowAddForm(false)
      setForm(emptyProduct)
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update product.'))
    }
  }

  const addProduct = async event => {
    event.preventDefault()
    setError('')
    setMessage('')

    if (!form.name.trim()) {
      setError('Enter a product name.')
      return
    }

    if (Number(form.wholesalePrice) <= 0) {
      setError('Enter a valid wholesale price.')
      return
    }

    try {
      await axios.post(`${API}/products`, getProductPayload(), { headers })

      setMessage('Product added successfully.')
      setShowAddForm(false)
      setEditing(null)
      setForm(emptyProduct)
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to add product.'))
    }
  }

  const deleteProduct = async product => {
    if (!window.confirm(`Delete "${product.name}" from the catalogue?`)) return

    setDeletingProduct(getId(product))
    setError('')
    setMessage('')

    try {
      await axios.delete(`${API}/products/${getId(product)}`, { headers })
      setMessage('Product deleted successfully.')
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete product.'))
    } finally {
      setDeletingProduct(null)
    }
  }

  const updateOrderStatus = async order => {
    const orderId = getId(order)
    const newStatus = statusChanges[orderId]

    if (!newStatus || newStatus === order.status) return

    if (
      newStatus === 'CONFIRMED' &&
      order.status === 'PENDING' &&
      !window.confirm('Have you contacted the buyer and verified this order? Confirming will deduct available stock.')
    ) {
      return
    }

    if (
      newStatus === 'CANCELLED' &&
      !window.confirm('Are you sure you want to cancel this order?')
    ) {
      return
    }

    setSavingOrder(orderId)
    setError('')
    setMessage('')

    try {
      await axios.patch(
        `${API}/orders/${orderId}/status`,
        { status: newStatus },
        { headers },
      )

      setMessage(
        newStatus === 'CONFIRMED'
          ? 'Order confirmed. Required ready stock has been deducted.'
          : `Order status changed to ${newStatus}.`
      )

      await loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update order status.'))
    } finally {
      setSavingOrder(null)
    }
  }

  // Mark payment as PAID only after verifying actual payment receipt.
  const markPaymentAsPaid = async order => {
    const orderId = getId(order)

    if (!orderId) {
      setError('Order ID is missing.')
      return
    }

    if (order.paymentStatus === 'PAID') return

    if (order.status === 'CANCELLED') {
      setError('Payment cannot be marked as paid for a cancelled order.')
      return
    }

    if (!window.confirm(
      `Have you received and verified ${money(order.totalAmount ?? order.total)} for this order?`
    )) {
      return
    }

    setSavingPayment(orderId)
    setError('')
    setMessage('')

    try {
      await axios.patch(
        `${API}/orders/${orderId}/payment`,
        { paymentStatus: 'PAID' },
        { headers },
      )

      setMessage(`Payment marked as PAID for order ${orderId}.`)
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to update payment status.'))
    } finally {
      setSavingPayment(null)
    }
  }

  const openAddForm = () => {
    setEditing(null)
    setForm(emptyProduct)
    setShowAddForm(true)
    setError('')
    setMessage('')
  }

  const closeForm = () => {
    setEditing(null)
    setShowAddForm(false)
    setForm(emptyProduct)
  }

  const pendingOrders = orders.filter(order => order.status === 'PENDING').length

  const renderOrderId = orderId => (
    <div>
      <div className="admin-order-id">{String(orderId || '-')}</div>

      {orderId && (
        <button
          type="button"
          className="admin-copy-id"
          onClick={() => copyOrderId(orderId)}
        >
          Copy ID
        </button>
      )}
    </div>
  )

  const renderProductForm = () => (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h3>{editing ? 'Edit Product' : 'Add New Product'}</h3>

        <button
          className="admin-btn admin-btn-light"
          type="button"
          onClick={closeForm}
        >
          Close
        </button>
      </div>

      <div className="admin-panel-body">
        <form onSubmit={editing ? saveProduct : addProduct}>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label>Product Name *</label>
              <input name="name" value={form.name} onChange={updateField} required />
            </div>

            <div className="admin-field">
              <label>Category *</label>
              <select name="category" value={form.category} onChange={updateField} required>
                <option value="">Select category</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label>Wholesale Price (₹) *</label>
              <input
                type="number"
                min="1"
                name="wholesalePrice"
                value={form.wholesalePrice}
                onChange={updateField}
                required
              />
            </div>

            <div className="admin-field">
              <label>Unit</label>
              <select name="unit" value={form.unit} onChange={updateField}>
                <option value="piece">Piece</option>
                <option value="meter">Meter</option>
                <option value="set">Set</option>
                <option value="pack">Pack</option>
                <option value="dozen">Dozen</option>
              </select>
            </div>

            <div className="admin-field">
              <label>Minimum Order Quantity *</label>
              <input
                type="number"
                min="1"
                name="minimumOrderQuantity"
                value={form.minimumOrderQuantity}
                onChange={updateField}
                required
              />
            </div>

            <div className="admin-field">
              <label>Stock Quantity</label>
              <input
                type="number"
                min="0"
                name="stockQuantity"
                value={form.stockQuantity}
                onChange={updateField}
              />
            </div>

            <div className="admin-field">
              <label>Supply Type</label>
              <select name="supplyType" value={form.supplyType} onChange={updateField}>
                <option value="READY_STOCK">Ready Stock</option>
                <option value="MADE_TO_ORDER">Made to Order</option>
              </select>
            </div>

            <div className="admin-field">
              <label>Image URL</label>
              <input
                name="imageUrl"
                value={form.imageUrl || ''}
                onChange={updateField}
                placeholder="https://..."
              />
            </div>

            <div className="admin-field full">
              <label>Description</label>
              <textarea
                name="description"
                rows="4"
                value={form.description || ''}
                onChange={updateField}
              />
            </div>
          </div>

          <div className="admin-checks">
            <label>
              <input
                type="checkbox"
                name="active"
                checked={Boolean(form.active)}
                onChange={updateField}
              />
              Active product
            </label>

            <label>
              <input
                type="checkbox"
                name="available"
                checked={Boolean(form.available)}
                onChange={updateField}
              />
              Available for orders
            </label>
          </div>

          <div className="admin-actions" style={{ marginTop: 22 }}>
            <button className="admin-btn admin-btn-primary" type="submit">
              {editing ? 'Save Changes' : 'Add Product'}
            </button>

            <button
              className="admin-btn admin-btn-light"
              type="button"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  const renderDashboard = () => (
    <>
      <div className="admin-welcome">
        <small>Sri Priya Textiles · Administration</small>
        <h2>Welcome to your showroom dashboard</h2>
        <p>Manage your wholesale catalogue and customer orders in one place.</p>
      </div>

      <div className="admin-stats">
        <div className="admin-stat">
          <span>Total Products</span>
          <strong>{products.length}</strong>
        </div>

        <div className="admin-stat">
          <span>Total Orders</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="admin-stat">
          <span>Pending Orders</span>
          <strong>{pendingOrders}</strong>
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-panel-header">
          <h3>Recent Orders</h3>

          <button
            className="admin-btn admin-btn-light"
            onClick={() => setPage('orders')}
          >
            View All Orders
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="admin-empty">No orders received yet.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {orders.slice(0, 5).map(order => (
                  <tr key={getId(order)}>
                    <td>{renderOrderId(getId(order))}</td>
                    <td><strong>{order.customerName || 'Customer'}</strong></td>
                    <td>{order.customerPhone || '-'}</td>
                    <td>{money(order.totalAmount ?? order.total)}</td>
                    <td>
                      <span className={`admin-pill ${order.status}`}>
                        {order.status || 'PENDING'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )

  const renderProducts = () => (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h3>Wholesale Product Catalogue</h3>

        <button className="admin-btn admin-btn-gold" onClick={openAddForm}>
          + Add Product
        </button>
      </div>

      {showAddForm && renderProductForm()}

      {products.length === 0 ? (
        <div className="admin-empty">No products found.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Wholesale Price</th>
                <th>MOQ</th>
                <th>Stock</th>
                <th>Supply</th>
                <th>Availability</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map(product => (
                <tr key={getId(product)}>
                  <td>
                    <strong>{product.name}</strong>
                    <div style={{ color: '#858a82', fontSize: 10, marginTop: 4 }}>
                      {product.unit || 'piece'}
                    </div>
                  </td>

                  <td>{product.category}</td>
                  <td><strong>{money(product.wholesalePrice ?? product.price)}</strong></td>
                  <td>{product.minimumOrderQuantity || 1}</td>
                  <td>{product.stockQuantity ?? 0}</td>
                  <td>{product.supplyType || 'READY_STOCK'}</td>

                  <td>
                    <span className={`admin-pill ${product.available && product.active ? 'COMPLETED' : 'CANCELLED'}`}>
                      {product.available && product.active ? 'Available' : 'Unavailable'}
                    </span>
                  </td>

                  <td>
                    <div className="admin-actions">
                      <button
                        className="admin-btn admin-btn-light"
                        onClick={() => startEdit(product)}
                      >
                        Edit
                      </button>

                      <button
                        className="admin-btn admin-btn-danger"
                        disabled={deletingProduct === getId(product)}
                        onClick={() => deleteProduct(product)}
                      >
                        {deletingProduct === getId(product) ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )

  const renderOrders = () => (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h3>Wholesale Customer Orders</h3>
        <span style={{ fontSize: 11, color: '#858a82' }}>
          {orders.length} orders
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="admin-empty">No customer orders found.</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer Details</th>
                <th>Delivery Address</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment Method</th>
                <th>Payment Status</th>
                <th>Order Status</th>
                <th>Update</th>
              </tr>
            </thead>

            <tbody>
              {orders.map(order => {
                const orderId = getId(order)
                const orderStatus = order.status || 'PENDING'
                const currentStatus = statusChanges[orderId] || orderStatus

                const allowedStatuses =
                  orderStatus === 'PENDING'
                    ? ['PENDING', 'CONFIRMED', 'CANCELLED']
                    : orderStatus === 'CONFIRMED'
                      ? ['CONFIRMED', 'COMPLETED', 'CANCELLED']
                      : [orderStatus]

                const paymentMethod =
                  order.paymentMethod === 'COD'
                    ? 'Cash on Delivery'
                    : order.paymentMethod === 'WHATSAPP'
                      ? 'WhatsApp Payment'
                      : 'Not specified'

                const paymentStatus = order.paymentStatus || 'UNPAID'

                const actionLabel = {
                  CONFIRMED: 'Confirm Order',
                  COMPLETED: 'Mark Completed',
                  CANCELLED: 'Cancel Order',
                }

                return (
                  <tr key={orderId}>
                    <td>{renderOrderId(orderId)}</td>

                    <td>
                      <strong>{order.customerName || 'Customer'}</strong>

                      <div style={{ color: '#858a82', marginTop: 5 }}>
                        {order.customerPhone || '-'}
                      </div>

                      {order.customerPhone && (
                        <a
                          className="admin-call-link"
                          href={`tel:${order.customerPhone}`}
                        >
                          ☎ Call Buyer
                        </a>
                      )}
                    </td>

                    <td style={{ maxWidth: 180 }}>
                      {order.customerAddress || '-'}
                    </td>

                    <td>
                      {Array.isArray(order.items)
                        ? order.items.map((item, index) => (
                            <div key={index} style={{ marginBottom: 5 }}>
                              {item.productName || item.name || item.product?.name || 'Product'}
                              {' × '}
                              {item.quantity}
                            </div>
                          ))
                        : '-'}
                    </td>

                    <td>
                      <strong>{money(order.totalAmount ?? order.total)}</strong>
                    </td>

                    <td>{paymentMethod}</td>

                    <td>
                      <span className={`admin-pill ${paymentStatus}`}>
                        {paymentStatus}
                      </span>

                      {paymentStatus !== 'PAID' && orderStatus !== 'CANCELLED' && (
                        <div>
                          <button
                            type="button"
                            className="admin-btn admin-btn-paid"
                            disabled={savingPayment === orderId}
                            onClick={() => markPaymentAsPaid(order)}
                          >
                            {savingPayment === orderId
                              ? 'Updating...'
                              : '✓ Mark as PAID'}
                          </button>
                        </div>
                      )}
                    </td>

                    <td>
                      <span className={`admin-pill ${orderStatus}`}>
                        {orderStatus}
                      </span>
                    </td>

                    <td>
                      {allowedStatuses.length > 1 ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          <select
                            className="admin-order-select"
                            value={currentStatus}
                            onChange={event =>
                              setStatusChanges(previous => ({
                                ...previous,
                                [orderId]: event.target.value,
                              }))
                            }
                          >
                            {allowedStatuses.map(status => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>

                          <button
                            className={`admin-btn ${
                              currentStatus === 'CANCELLED'
                                ? 'admin-btn-danger'
                                : 'admin-btn-primary'
                            }`}
                            disabled={
                              savingOrder === orderId ||
                              currentStatus === orderStatus
                            }
                            onClick={() => updateOrderStatus(order)}
                          >
                            {savingOrder === orderId
                              ? 'Saving...'
                              : actionLabel[currentStatus] || 'Update'}
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: '#858a82', fontSize: 11 }}>
                          No further action
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )

  if (!token) {
    return (
      <>
        <style>{styles}</style>

        <div className="admin-login-page">
          <form className="admin-login-card" onSubmit={login}>
            <div className="admin-login-logo">SP</div>
            <h1>Admin Login</h1>
            <p>Sri Priya Textiles · Wholesale Management</p>

            {error && <div className="admin-error">{error}</div>}

            <div className="admin-field">
              <label>Username</label>
              <input
                value={username}
                onChange={event => setUsername(event.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="admin-field">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </>
    )
  }

  const titles = {
    dashboard: 'Dashboard',
    products: 'Product Management',
    orders: 'Order Management',
  }

  return (
    <>
      <style>{styles}</style>

      <div className="admin-app">
        <aside className="admin-sidebar">
          <div className="admin-brand">
            <h2>Sri Priya</h2>
            <span>TEXTILES · WHOLESALE</span>
          </div>

          <div className="admin-label">MAIN MENU</div>

          <nav className="admin-nav">
            <button
              className={page === 'dashboard' ? 'active' : ''}
              onClick={() => {
                setPage('dashboard')
                setShowAddForm(false)
              }}
            >
              ◈ &nbsp; Dashboard
            </button>

            <button
              className={page === 'products' ? 'active' : ''}
              onClick={() => {
                setPage('products')
                setShowAddForm(false)
              }}
            >
              ◫ &nbsp; Products
            </button>

            <button
              className={page === 'orders' ? 'active' : ''}
              onClick={() => {
                setPage('orders')
                setShowAddForm(false)
              }}
            >
              ▤ &nbsp; Orders
            </button>
          </nav>

          <div className="admin-sidebar-bottom">
            <button onClick={logout}>↪ &nbsp; Logout</button>
          </div>
        </aside>

        <main className="admin-main">
          <header className="admin-topbar">
            <div>
              <h1>{titles[page]}</h1>
              <p>Manage your Sri Priya Textiles wholesale business</p>
            </div>

            <button
              className="admin-refresh"
              onClick={refreshData}
              disabled={loading}
            >
              {loading ? 'Loading...' : '↻ Refresh'}
            </button>
          </header>

          <div className="admin-content">
            {message && <div className="admin-message">{message}</div>}
            {error && <div className="admin-error">{error}</div>}

            {page === 'dashboard' && renderDashboard()}
            {page === 'products' && renderProducts()}
            {page === 'orders' && renderOrders()}
          </div>
        </main>
      </div>
    </>
  )
}

export default Admin
