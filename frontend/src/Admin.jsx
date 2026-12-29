
import { useState } from 'react'
import axios from 'axios'

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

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

const orderStatuses = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
]

const categories = [
  'Shirts and Dress Materials',
  'Sarees',
  'Lungis and Dhotis',
  'Bedsheets and Towels',
  'School Uniforms',
  'Nighties',
]

export default function Admin() {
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
  const [deletingProduct, setDeletingProduct] = useState(null)

  const headers = { Authorization: `Bearer ${token}` }

  async function loadData(authToken = token) {
    const authHeaders = {
      Authorization: `Bearer ${authToken}`,
    }

    const [orderResponse, productResponse] = await Promise.all([
      axios.get(`${API}/orders`, { headers: authHeaders }),
      axios.get(`${API}/products`, { headers: authHeaders }),
    ])

    setOrders(orderResponse.data)
    setProducts(productResponse.data)
    setStatusChanges({})
  }

  async function login(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await axios.post(`${API}/admin/login`, {
        username,
        password,
      })

      const adminToken = response.data.token
      setToken(adminToken)
      setPassword('')

      await loadData(adminToken)
      setPage('dashboard')
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to log in or load dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function refreshData() {
    try {
      setError('')
      await loadData()
      setMessage('Dashboard refreshed successfully.')
    } catch (err) {
      console.error(err)
      setError('Could not load dashboard data.')
    }
  }

  function logout() {
    setToken('')
    setOrders([])
    setProducts([])
    setPage('dashboard')
    setEditing(null)
    setShowAddForm(false)
    setMessage('')
    setError('')
    setStatusChanges({})
  }

  function startEdit(product) {
    setEditing(product.id)
    setShowAddForm(false)

    const currentWholesalePrice =
      product.wholesalePrice ?? product.price ?? 0

    setForm({
      name: product.name || '',
      category: product.category || '',
      description: product.description || '',
      price: currentWholesalePrice,
      wholesalePrice: currentWholesalePrice,
      unit: product.unit || 'piece',
      minimumOrderQuantity: product.minimumOrderQuantity || 1,
      stockQuantity: product.stockQuantity ?? 0,
      imageUrl: product.imageUrl || '',
      active: product.active,
      available: product.available ?? true,
      supplyType: product.supplyType || 'READY_STOCK',
    })

    setError('')
    setMessage('')
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target

    setForm(current => ({
      ...current,
      [name]: type === 'checkbox'
        ? checked
        : [
            'price',
            'wholesalePrice',
            'stockQuantity',
            'minimumOrderQuantity',
          ].includes(name)
          ? Number(value)
          : value,
    }))
  }

  function getProductPayload() {
    return {
      ...form,
      price: Number(form.wholesalePrice),
      wholesalePrice: Number(form.wholesalePrice),
      minimumOrderQuantity: Number(form.minimumOrderQuantity),
      stockQuantity: Number(form.stockQuantity),
    }
  }

  async function saveProduct(event) {
    event.preventDefault()

    if (Number(form.wholesalePrice) <= 0) {
      setError('Please enter a valid wholesale price.')
      return
    }

    try {
      setError('')
      setMessage('Saving product...')

      const payload = getProductPayload()

      // Preserve existing stock when editing.
      delete payload.stockQuantity

      await axios.put(
        `${API}/products/${editing}`,
        payload,
        { headers }
      )

      setEditing(null)
      setForm(emptyProduct)

      await loadData()

      setMessage('Product updated successfully!')
    } catch (err) {
      console.error(err)
      setMessage('')
      setError(
        err.response?.data?.message ||
        'Could not update product.'
      )
    }
  }

  async function addProduct(event) {
    event.preventDefault()

    if (Number(form.wholesalePrice) <= 0) {
      setError('Please enter a valid wholesale price.')
      return
    }

    try {
      setError('')
      setMessage('Adding product...')

      await axios.post(
        `${API}/products`,
        getProductPayload(),
        { headers }
      )

      setForm(emptyProduct)
      setShowAddForm(false)

      await loadData()

      setMessage('New product added successfully!')
    } catch (err) {
      console.error(err)
      setMessage('')
      setError(
        err.response?.data?.message ||
        'Could not add product.'
      )
    }
  }

  // Delete product using the existing backend soft-delete API.
  async function deleteProduct(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    )

    if (!confirmed) return

    try {
      setError('')
      setMessage('')
      setDeletingProduct(product.id)

      await axios.delete(
        `${API}/products/${product.id}`,
        { headers }
      )

      await loadData()

      setMessage(`${product.name} deleted successfully!`)
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        'Could not delete product.'
      )
    } finally {
      setDeletingProduct(null)
    }
  }

  function changeOrderStatus(orderId, status) {
    setStatusChanges(current => ({
      ...current,
      [orderId]: status,
    }))
  }

  async function saveOrderStatus(orderId, currentStatus) {
    const newStatus = statusChanges[orderId] || currentStatus

    if (newStatus === currentStatus) {
      setMessage('No status change selected.')
      return
    }

    try {
      setError('')
      setMessage('')
      setSavingOrder(orderId)

      await axios.patch(
        `${API}/orders/${orderId}/status`,
        { status: newStatus },
        { headers }
      )

      await loadData()
      setMessage(`Order status updated to ${newStatus}.`)
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        'Could not update order status.'
      )
    } finally {
      setSavingOrder(null)
    }
  }

  if (!token) {
    return (
      <div style={styles.loginPage}>
        <form onSubmit={login} style={styles.loginCard}>
          <h1 style={styles.brand}>SRI PRIYA TEXTILES</h1>
          <p style={styles.subtitle}>Administrator Login</p>

          <label>Username</label>
          <input
            style={styles.input}
            value={username}
            onChange={e => setUsername(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <button
            type="submit"
            style={styles.button}
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div style={styles.layout}>
      <aside style={styles.sidebar}>
        <h2>SRI PRIYA</h2>
        <p>ADMIN PANEL</p>

        {['dashboard', 'products', 'orders'].map(item => (
          <button
            key={item}
            onClick={() => {
              setPage(item)
              setEditing(null)
              setShowAddForm(false)
              setError('')
              setMessage('')
            }}
            style={{
              ...styles.navButton,
              background: page === item ? '#b99553' : 'transparent',
            }}
          >
            {item.toUpperCase()}
          </button>
        ))}

        <button onClick={logout} style={styles.logout}>
          Logout
        </button>
      </aside>

      <main style={styles.main}>
        <div style={styles.topbar}>
          <div>
            <h1>
              {page === 'dashboard'
                ? 'Dashboard'
                : page === 'products'
                  ? 'Products'
                  : 'Customer Orders'}
            </h1>
            <p>Welcome, Administrator</p>
          </div>

          <button
            style={styles.refresh}
            onClick={refreshData}
          >
            Refresh
          </button>
        </div>

        {error && <p style={styles.error}>{error}</p>}
        {message && <p style={styles.success}>{message}</p>}

        {page === 'dashboard' && (
          <>
            <div style={styles.stats}>
              <div style={styles.statCard}>
                <h3>Total Products</h3>
                <h1>{products.length}</h1>
              </div>

              <div style={styles.statCard}>
                <h3>Total Orders</h3>
                <h1>{orders.length}</h1>
              </div>

              <div style={styles.statCard}>
                <h3>Pending Orders</h3>
                <h1>
                  {orders.filter(o => o.status === 'PENDING').length}
                </h1>
              </div>
            </div>

            <h2>Recent Orders</h2>

            <OrderTable
              orders={orders.slice(0, 5)}
              statusChanges={statusChanges}
              changeOrderStatus={changeOrderStatus}
              saveOrderStatus={saveOrderStatus}
              savingOrder={savingOrder}
            />
          </>
        )}

        {page === 'products' && (
          <>
            <div style={styles.topbar}>
              <h2>Product Inventory</h2>

              <button
                type="button"
                style={styles.button}
                onClick={() => {
                  setForm(emptyProduct)
                  setEditing(null)
                  setShowAddForm(true)
                  setError('')
                  setMessage('')
                }}
              >
                + Add New Product
              </button>
            </div>

            {showAddForm && (
              <ProductForm
                title="Add New Product"
                form={form}
                updateField={updateField}
                onSubmit={addProduct}
                onCancel={() => {
                  setShowAddForm(false)
                  setForm(emptyProduct)
                }}
                submitLabel="Add Product"
              />
            )}

            {editing && (
              <ProductForm
                title="Edit Product"
                form={form}
                updateField={updateField}
                onSubmit={saveProduct}
                onCancel={() => {
                  setEditing(null)
                  setForm(emptyProduct)
                }}
                submitLabel="Save Changes"
                isEditing
              />
            )}

            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Wholesale Price</th>
                    <th>MOQ</th>
                    <th>Stock</th>
                    <th>Supply</th>
                    <th>Availability</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map(product => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.category}</td>
                      <td>
                        ₹{product.wholesalePrice ?? product.price}
                      </td>
                      <td>{product.minimumOrderQuantity}</td>
                      <td>{product.stockQuantity}</td>
                      <td>
                        {product.supplyType === 'MADE_TO_ORDER'
                          ? 'Made to Order'
                          : 'Ready Stock'}
                      </td>
                      <td>
                        {product.available !== false
                          ? 'Available'
                          : 'Unavailable'}
                      </td>
                      <td>
                        <div style={styles.actionButtons}>
                          <button
                            type="button"
                            style={styles.editButton}
                            onClick={() => startEdit(product)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            style={styles.deleteButton}
                            disabled={deletingProduct === product.id}
                            onClick={() => deleteProduct(product)}
                          >
                            {deletingProduct === product.id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {products.length === 0 && (
                    <tr>
                      <td colSpan="8">No products found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {page === 'orders' && (
          <>
            <h2>All Customer Orders</h2>

            <OrderTable
              orders={orders}
              statusChanges={statusChanges}
              changeOrderStatus={changeOrderStatus}
              saveOrderStatus={saveOrderStatus}
              savingOrder={savingOrder}
            />
          </>
        )}
      </main>
    </div>
  )
}

function ProductForm({
  title,
  form,
  updateField,
  onSubmit,
  onCancel,
  submitLabel,
  isEditing = false,
}) {
  return (
    <form onSubmit={onSubmit} style={styles.editCard}>
      <h2>{title}</h2>

      <label>Product Name</label>
      <input
        style={styles.input}
        name="name"
        value={form.name}
        onChange={updateField}
        required
      />

      <label>Category</label>
      <select
        style={styles.input}
        name="category"
        value={form.category}
        onChange={updateField}
        required
      >
        <option value="">Select Category</option>
        {categories.map(category => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>

      <label>Description</label>
      <textarea
        style={styles.input}
        name="description"
        value={form.description}
        onChange={updateField}
        rows="3"
      />

      <label>Wholesale Price (₹ per {form.unit || 'unit'})</label>
      <input
        style={styles.input}
        type="number"
        name="wholesalePrice"
        min="0.01"
        step="0.01"
        value={form.wholesalePrice}
        onChange={updateField}
        required
      />

      <label>Unit</label>
      <input
        style={styles.input}
        name="unit"
        value={form.unit}
        onChange={updateField}
        placeholder="piece, set, dozen..."
        required
      />

      <label>Minimum Order Quantity (MOQ)</label>
      <input
        style={styles.input}
        type="number"
        name="minimumOrderQuantity"
        min="1"
        value={form.minimumOrderQuantity}
        onChange={updateField}
        required
      />

      {isEditing ? (
        <>
          <label>Current Stock Quantity</label>
          <p style={{ marginTop: 5, marginBottom: 12 }}>
            {form.stockQuantity} (stock is not changed when editing product details)
          </p>
        </>
      ) : (
        <>
          <label>Opening Stock Quantity</label>
          <input
            style={styles.input}
            type="number"
            name="stockQuantity"
            min="0"
            value={form.stockQuantity}
            onChange={updateField}
            required
          />
        </>
      )}

      <label>Image URL</label>
      <input
        style={styles.input}
        name="imageUrl"
        value={form.imageUrl}
        onChange={updateField}
        placeholder="/images/product.jpeg"
      />

      <label>Supply Type</label>
      <select
        style={styles.input}
        name="supplyType"
        value={form.supplyType}
        onChange={updateField}
      >
        <option value="READY_STOCK">Ready Stock</option>
        <option value="MADE_TO_ORDER">Made to Order</option>
      </select>

      <label style={styles.checkboxLabel}>
        <input
          type="checkbox"
          name="active"
          checked={form.active}
          onChange={updateField}
        />
        Product active and visible in storefront
      </label>

      <label style={styles.checkboxLabel}>
        <input
          type="checkbox"
          name="available"
          checked={form.available}
          onChange={updateField}
        />
        Product available for wholesale orders
      </label>

      <div style={styles.formActions}>
        <button style={styles.button} type="submit">
          {submitLabel}
        </button>

        <button
          style={styles.cancel}
          type="button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

function OrderTable({
  orders,
  statusChanges,
  changeOrderStatus,
  saveOrderStatus,
  savingOrder,
}) {
  return (
    <div style={styles.tableWrap}>
      <table style={styles.table}>
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Customer</th>
            <th>Phone</th>
            <th>Amount</th>
            <th>Current Status</th>
            <th>Change Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {orders.map(order => (
            <tr key={order.id}>
              <td>{order.id}</td>
              <td>{order.customerName}</td>
              <td>{order.customerPhone}</td>
              <td>₹{order.totalAmount}</td>
              <td>{order.status}</td>
              <td>
                <select
                  style={styles.statusSelect}
                  value={statusChanges[order.id] ?? order.status}
                  onChange={e =>
                    changeOrderStatus(order.id, e.target.value)
                  }
                >
                  {orderStatuses.map(status => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <button
                  style={styles.editButton}
                  disabled={savingOrder === order.id}
                  onClick={() =>
                    saveOrderStatus(order.id, order.status)
                  }
                >
                  {savingOrder === order.id ? 'Saving...' : 'Save'}
                </button>
              </td>
            </tr>
          ))}

          {orders.length === 0 && (
            <tr>
              <td colSpan="7">No orders found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

const styles = {
  loginPage: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#102b22',
    fontFamily: 'Arial',
    padding: 20,
  },
  loginCard: {
    background: '#fffaf0',
    padding: 35,
    borderRadius: 12,
    width: '100%',
    maxWidth: 380,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  brand: {
    color: '#174c37',
    textAlign: 'center',
    fontSize: 23,
  },
  subtitle: {
    textAlign: 'center',
    color: '#777',
    marginBottom: 15,
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    padding: 12,
    marginTop: 5,
    marginBottom: 12,
    border: '1px solid #ccc',
    borderRadius: 6,
    fontSize: 15,
  },
  button: {
    background: '#174c37',
    color: 'white',
    border: 0,
    padding: 13,
    borderRadius: 6,
    cursor: 'pointer',
    marginTop: 10,
  },
  error: { color: '#b42318' },
  success: { color: '#176b42' },
  layout: {
    minHeight: '100vh',
    display: 'flex',
    background: '#f5f2e9',
    fontFamily: 'Arial',
  },
  sidebar: {
    width: 220,
    background: '#102b22',
    color: 'white',
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  navButton: {
    color: 'white',
    border: 0,
    padding: 13,
    textAlign: 'left',
    cursor: 'pointer',
    borderRadius: 5,
  },
  logout: {
    marginTop: 'auto',
    padding: 12,
    background: '#9a3737',
    color: 'white',
    border: 0,
    cursor: 'pointer',
  },
  main: { flex: 1, padding: 30, minWidth: 0 },
  topbar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  refresh: {
    padding: 10,
    background: '#174c37',
    color: 'white',
    border: 0,
    cursor: 'pointer',
  },
  stats: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))',
    gap: 18,
    margin: '30px 0',
  },
  statCard: {
    background: 'white',
    padding: 20,
    borderRadius: 8,
    border: '1px solid #e4dfd2',
  },
  editCard: {
    background: 'white',
    padding: 22,
    borderRadius: 10,
    margin: '20px 0',
    maxWidth: 600,
  },
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    margin: '12px 0',
  },
  formActions: {
    display: 'flex',
    gap: 12,
    flexWrap: 'wrap',
  },
  cancel: {
    padding: 13,
    marginTop: 10,
    border: '1px solid #aaa',
    borderRadius: 6,
    cursor: 'pointer',
  },
  editButton: {
    padding: '7px 14px',
    background: '#b99553',
    border: 0,
    borderRadius: 5,
    cursor: 'pointer',
  },
  deleteButton: {
    padding: '7px 14px',
    background: '#a83232',
    color: 'white',
    border: 0,
    borderRadius: 5,
    cursor: 'pointer',
  },
  actionButtons: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
  },
  statusSelect: {
    padding: 8,
    border: '1px solid #ccc',
    borderRadius: 5,
  },
  tableWrap: { overflowX: 'auto', marginTop: 20 },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    background: 'white',
    minWidth: 850,
  },
}
