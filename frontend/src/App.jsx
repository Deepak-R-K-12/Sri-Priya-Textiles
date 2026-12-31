import { useEffect, useMemo, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import { getProducts, placeOrder } from './api'
import Admin from './Admin'

const categories = [
  'All Products',
  'Shirts and Dress Materials',
  'Sarees',
  'Lungis and Dhotis',
  'Bedsheets and Towels',
  'School Uniforms',
  'Nighties',
]

function wholesalePrice(product) {
  return Number(product.wholesalePrice ?? product.price ?? 0)
}

function isReadyStock(product) {
  return String(product.supplyType || '').toUpperCase() === 'READY_STOCK'
}

function stockQuantity(product) {
  return Math.max(0, Number(product.stockQuantity ?? 0))
}

function isProductAvailable(product) {
  if (product.available === false) return false
  if (isReadyStock(product) && stockQuantity(product) <= 0) return false
  return true
}

function stockLabel(product) {
  if (!isProductAvailable(product)) return 'Out of Stock'

  if (isReadyStock(product)) {
    return `Ready Stock · ${stockQuantity(product)} ${product.unit || 'pieces'} available`
  }

  return 'Made to Order'
}

function money(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0)
}

function ProductArtwork({ tone, imageUrl, name }) {
  return (
    <div className={`product-art ${tone}`}>
      {imageUrl ? (
        <img
          className="product-photo"
          src={imageUrl}
          alt={name || 'Textile product'}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = 'none'
          }}
        />
      ) : (
        <>
          <div className="fabric-fold fold-a" />
          <div className="fabric-fold fold-b" />
          <div className="fabric-stamp">SP</div>
          <span className="photo-note">
            PRODUCT PHOTO<br />COMING SOON
          </span>
        </>
      )}
    </div>
  )
}

function toneFor(category) {
  const tones = {
    'Shirts and Dress Materials': 'sage',
    Sarees: 'rose',
    'Lungis and Dhotis': 'blue',
    'Bedsheets and Towels': 'lavender',
    'School Uniforms': 'uniform',
    Nighties: 'rose',
  }

  return tones[category] || 'sand'
}

const WHATSAPP_NUMBER = '919159160468'

const WHATSAPP_MESSAGE =
  'Hello Sri Priya Textiles, I am interested in your wholesale products. Please share the product catalogue and order details.'

const WHATSAPP_LINK =
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'https://sri-priya-textiles-api.onrender.com/api'

function App() {
  if (window.location.pathname === '/admin') {
    return <Admin />
  }

  const [category, setCategory] = useState('All Products')
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState({})

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [orderMessage, setOrderMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [orderConfirmation, setOrderConfirmation] = useState(null)

  const [cartOpen, setCartOpen] = useState(false)
  const [cartNotice, setCartNotice] = useState('')
  const noticeTimer = useRef(null)

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [trackingOrderId, setTrackingOrderId] = useState('')
  const [trackingPhone, setTrackingPhone] = useState('')
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingMessage, setTrackingMessage] = useState('')
  const [trackedOrder, setTrackedOrder] = useState(null)

  useEffect(() => {
    return () => {
      if (noticeTimer.current) {
        clearTimeout(noticeTimer.current)
      }
    }
  }, [])

  function showCartNotice(message) {
    setCartNotice(message)

    if (noticeTimer.current) {
      clearTimeout(noticeTimer.current)
    }

    noticeTimer.current = setTimeout(() => {
      setCartNotice('')
    }, 3000)
  }

  async function refreshProducts() {
    try {
      const data = await getProducts()
      setProducts(Array.isArray(data) ? data : [])
      setError('')
    } catch (err) {
      console.error('Product loading failed:', err)
    }
  }

  async function trackOrder(event) {
    event.preventDefault()

    if (trackingLoading) return

    setTrackingLoading(true)
    setTrackingMessage('')
    setTrackedOrder(null)

    try {
      const response = await fetch(`${API_BASE}/orders/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: trackingOrderId.trim(),
          customerPhone: trackingPhone.trim(),
        }),
      })

      const data = await response.json()
      console.log('TRACKING API RESPONSE:', data)

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.detail ||
          'Order not found. Please check your Order ID and phone number.'
        )
      }

      setTrackedOrder(data)
      setTrackingMessage('Order details found successfully.')
    } catch (err) {
      console.error('Order tracking failed:', err)
      setTrackingMessage(
        err.message || 'Unable to track your order. Please try again.'
      )
    } finally {
      setTrackingLoading(false)
    }
  }

  useEffect(() => {
    async function loadProducts() {
      try {
        const data = await getProducts()
        setProducts(Array.isArray(data) ? data : [])
        setError('')
      } catch (err) {
        console.error('Product loading failed:', err)
        setError(
          'Unable to load products. Please check whether the backend is running.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadProducts()
  }, [])

  const visibleProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchesCategory =
          category === 'All Products' || product.category === category

        const matchesSearch =
          `${product.name} ${product.category}`
            .toLowerCase()
            .includes(search.toLowerCase())

        return matchesCategory && matchesSearch
      }),
    [products, category, search]
  )

  const cartItems = products.filter((product) => cart[product.id] > 0)

  const cartCount = Object.values(cart).reduce(
    (sum, qty) => sum + qty,
    0
  )

  const total = cartItems.reduce(
    (sum, product) =>
      sum + wholesalePrice(product) * cart[product.id],
    0
  )

  function addToCart(product) {
    if (!isProductAvailable(product)) {
      setOrderMessage(
        `${product.name} is currently out of stock or unavailable.`
      )
      return
    }

    const minimum = Math.max(1, product.minimumOrderQuantity || 1)
    const currentQuantity = cart[product.id] || 0
    const requestedQuantity = Math.max(currentQuantity, minimum)

    if (
      isReadyStock(product) &&
      requestedQuantity > stockQuantity(product)
    ) {
      setOrderMessage(
        `Only ${stockQuantity(product)} ${product.unit || 'pieces'} available for ${product.name}. The minimum order is ${minimum}.`
      )
      return
    }

    setCart((current) => ({
      ...current,
      [product.id]: requestedQuantity,
    }))

    setOrderMessage('')

    showCartNotice(
      `${requestedQuantity} ${product.unit || 'piece'}(s) of ${product.name} added to your bag!`
    )
  }

  function changeQuantity(product, amount) {
    if (amount > 0 && !isProductAvailable(product)) return

    const minimum = Math.max(1, product.minimumOrderQuantity || 1)

    setCart((current) => {
      const next = { ...current }
      const updated = (next[product.id] || 0) + amount

      if (updated < minimum) {
        delete next[product.id]
      } else if (
        amount > 0 &&
        isReadyStock(product) &&
        updated > stockQuantity(product)
      ) {
        setOrderMessage(
          `Only ${stockQuantity(product)} ${product.unit || 'pieces'} available for ${product.name}.`
        )
      } else {
        next[product.id] = updated
        setOrderMessage('')
      }

      return next
    })
  }

  async function handleCheckout(event) {
    event.preventDefault()

    if (submitting) return

    if (cartItems.length === 0) {
      setOrderMessage('Please add products to your bulk order.')
      return
    }

    const unavailableProduct = cartItems.find(
      (product) => !isProductAvailable(product)
    )

    if (unavailableProduct) {
      setOrderMessage(
        `${unavailableProduct.name} is unavailable. Please remove it from your order.`
      )
      return
    }

    const belowMinimum = cartItems.find(
      (product) =>
        cart[product.id] < Math.max(1, product.minimumOrderQuantity || 1)
    )

    if (belowMinimum) {
      setOrderMessage(
        `Minimum order for ${belowMinimum.name} is ${belowMinimum.minimumOrderQuantity || 1} ${belowMinimum.unit || 'piece'}(s).`
      )
      return
    }

    const insufficientStock = cartItems.find(
      (product) =>
        isReadyStock(product) &&
        cart[product.id] > stockQuantity(product)
    )

    if (insufficientStock) {
      setOrderMessage(
        `Only ${stockQuantity(insufficientStock)} ${insufficientStock.unit || 'pieces'} available for ${insufficientStock.name}. Please update your quantity.`
      )
      await refreshProducts()
      return
    }

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !customerAddress.trim()
    ) {
      setOrderMessage('Please complete all customer details.')
      return
    }

    if (!/^[0-9]{10}$/.test(customerPhone.trim())) {
      setOrderMessage('Please enter a valid 10-digit phone number.')
      return
    }

    try {
      setSubmitting(true)
      setOrderMessage('Submitting your wholesale order...')

      const orderData = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        paymentMethod,
        items: cartItems.map((product) => ({
          productId: product.id,
          quantity: cart[product.id],
        })),
      }

      const savedOrder = await placeOrder(orderData)
      const orderId = savedOrder.id

      if (!orderId) {
        throw new Error(
          'Order was submitted, but the server did not return an order ID. Please contact us before submitting again.'
        )
      }

      const whatsappMessage = [
        'Hello Sri Priya Textiles,',
        'I have placed a wholesale order.',
        `Order ID: ${orderId}`,
        `Customer: ${customerName.trim()}`,
        `Phone: ${customerPhone.trim()}`,
        `Total Amount: ${money(savedOrder.totalAmount ?? total)}`,
        'Please share the UPI or bank transfer details for payment.',
      ].join('\n')

      const paymentLink =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMessage)}`

      setOrderConfirmation({
        orderId,
        paymentMethod,
        paymentStatus: savedOrder.paymentStatus || 'UNPAID',
        paymentLink: paymentMethod === 'WHATSAPP' ? paymentLink : '',
      })

      alert(
        `ORDER CONFIRMED!\n\nYour wholesale order has been confirmed successfully.\nOrder ID: ${orderId}\nPayment: ${paymentMethod === 'COD' ? 'Cash on Delivery' : 'WhatsApp Payment'}`
      )

      setTrackingOrderId(orderId)
      setTrackingPhone(customerPhone.trim())

      setCart({})
      setCartOpen(false)
      setCustomerName('')
      setCustomerPhone('')
      setCustomerAddress('')
      setPaymentMethod('COD')
      setOrderMessage('')
      setCartNotice('')

      await refreshProducts()
    } catch (error) {
      console.error('Order submission failed:', error)

      setOrderMessage(
        typeof error.response?.data === 'string'
          ? error.response.data
          : error.response?.data?.detail ||
            error.response?.data?.message ||
            error.message ||
            'Unable to submit your order. Please try again.'
      )

      await refreshProducts()
    } finally {
      setSubmitting(false)
    }
  }

  function formatOrderDate(value) {
    if (!value) return 'Date not available'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return value

    return date.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  }
    function downloadInvoice(order) {
    if (!order || !order.orderId) {
      alert('Please track a valid order before downloading the invoice.')
      return
    }

    try {
      const doc = new jsPDF('p', 'mm', 'a4')

      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()

      const margin = 15
      const contentWidth = pageWidth - margin * 2

      const green = [25, 59, 48]
      const gold = [166, 130, 68]
      const light = [247, 245, 239]
      const grey = [105, 105, 105]

      const formatAmount = (value) =>
        `INR ${Number(value || 0).toLocaleString('en-IN', {
          maximumFractionDigits: 2,
        })}`

      function drawHeader() {
        doc.setFillColor(...green)
        doc.rect(0, 0, pageWidth, 43, 'F')

        doc.setFillColor(...gold)
        doc.rect(0, 43, pageWidth, 2, 'F')

        doc.setTextColor(255, 255, 255)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(21)
        doc.text('SRI PRIYA TEXTILES', margin, 18)

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.text('WHOLESALE TEXTILE SUPPLIER', margin, 26)
        doc.text('MADURAI, TAMIL NADU, INDIA', margin, 33)

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(12)
        doc.text('ORDER INVOICE', pageWidth - margin, 19, {
          align: 'right',
        })

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.text('WHOLESALE ORDER SUMMARY', pageWidth - margin, 27, {
          align: 'right',
        })
      }

      function drawFooter(pageNumber, totalPages) {
        doc.setDrawColor(...gold)
        doc.setLineWidth(0.35)
        doc.line(margin, pageHeight - 19, pageWidth - margin, pageHeight - 19)

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.setTextColor(...grey)

        doc.text(
          'Thank you for choosing Sri Priya Textiles.',
          margin,
          pageHeight - 12
        )

        doc.text(
          `Page ${pageNumber} of ${totalPages}`,
          pageWidth - margin,
          pageHeight - 12,
          { align: 'right' }
        )

        doc.text(
          'MADURAI, TAMIL NADU, INDIA',
          pageWidth / 2,
          pageHeight - 6,
          { align: 'center' }
        )
      }

      function drawTableHeader(y) {
        doc.setFillColor(...green)
        doc.roundedRect(margin, y, contentWidth, 11, 2, 2, 'F')

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(8)
        doc.setTextColor(255, 255, 255)

        doc.text('PRODUCT', margin + 5, y + 7)
        doc.text('QTY', 123, y + 7, { align: 'right' })
        doc.text('UNIT PRICE', 157, y + 7, { align: 'right' })
        doc.text('AMOUNT', pageWidth - margin - 4, y + 7, {
          align: 'right',
        })
      }

      function drawMetadataCard(x, y, width, label, value) {
        doc.setFillColor(...light)
        doc.roundedRect(x, y, width, 19, 2, 2, 'F')

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.setTextColor(...grey)
        doc.text(label.toUpperCase(), x + 4, y + 6)

        doc.setFont('helvetica', 'bold')
        doc.setFontSize(9)
        doc.setTextColor(...green)

        const lines = doc.splitTextToSize(
          String(value || 'Not provided'),
          width - 8
        )
        doc.text(lines.slice(0, 2), x + 4, y + 13)
      }

      function startNewPage() {
        doc.addPage()
        drawHeader()
        return 57
      }

      drawHeader()

      doc.setTextColor(...green)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(16)
      doc.text('Wholesale Order Invoice', margin, 57)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...grey)
      doc.text('Generated on:', margin, 64)

      doc.setTextColor(50, 50, 50)
      doc.text(
        new Date().toLocaleDateString('en-IN'),
        margin + 24,
        64
      )

      const cardGap = 4
      const cardWidth = (contentWidth - cardGap * 2) / 3

      drawMetadataCard(margin, 70, cardWidth, 'Order ID', order.orderId)

      drawMetadataCard(
        margin + cardWidth + cardGap,
        70,
        cardWidth,
        'Order Date',
        formatOrderDate(order.orderDate)
      )

      drawMetadataCard(
        margin + (cardWidth + cardGap) * 2,
        70,
        cardWidth,
        'Order Status',
        String(order.status || 'UNKNOWN').toUpperCase()
      )

      let y = 101

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(...green)
      doc.text('CUSTOMER DETAILS', margin, y)

      y += 6

      const customerBoxHeight = 36

      doc.setFillColor(250, 249, 246)
      doc.roundedRect(
        margin,
        y,
        contentWidth,
        customerBoxHeight,
        2,
        2,
        'F'
      )

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(65, 65, 65)

      doc.text('CUSTOMER / BUSINESS NAME', margin + 5, y + 8)
      doc.text('PHONE NUMBER', 112, y + 8)
      doc.text('DELIVERY ADDRESS', margin + 5, y + 22)

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(35, 35, 35)

      doc.text(
        doc.splitTextToSize(
          String(order.customerName || 'Not available'),
          85
        ).slice(0, 2),
        margin + 5,
        y + 14
      )

      doc.text(
        String(order.customerPhone || 'Not available'),
        112,
        y + 14
      )

      const addressLines = doc.splitTextToSize(
        String(order.customerAddress || 'Not available'),
        contentWidth - 10
      )

      doc.text(addressLines.slice(0, 2), margin + 5, y + 28)

      y += customerBoxHeight + 8

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(...green)
      doc.text('PAYMENT DETAILS', margin, y)

      y += 5

      const paymentText =
        order.paymentMethod === 'WHATSAPP'
          ? 'WhatsApp Payment'
          : order.paymentMethod === 'COD'
            ? 'Cash on Delivery'
            : 'Not available'

      drawMetadataCard(
        margin,
        y,
        (contentWidth - 4) / 2,
        'Payment Method',
        paymentText
      )

      drawMetadataCard(
        margin + (contentWidth - 4) / 2 + 4,
        y,
        (contentWidth - 4) / 2,
        'Payment Status',
        order.paymentStatus || 'UNPAID'
      )

      y += 27

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(11)
      doc.setTextColor(...green)
      doc.text('ORDERED PRODUCTS', margin, y)

      y += 6
      drawTableHeader(y)
      y += 11

      const items = order.items || []

      doc.setFontSize(8)

      items.forEach((item, index) => {
        const name = String(item.productName || 'Product')
        const quantity = Number(item.quantity || 0)
        const price = Number(item.price || 0)
        const lineTotal = quantity * price

        const nameLines = doc.splitTextToSize(name, 75)
        const rowHeight = Math.max(13, nameLines.length * 4 + 7)

        if (y + rowHeight > pageHeight - 35) {
          y = startNewPage()
          drawTableHeader(y)
          y += 11
        }

        if (index % 2 === 0) {
          doc.setFillColor(249, 248, 244)
          doc.rect(margin, y, contentWidth, rowHeight, 'F')
        }

        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.setTextColor(45, 45, 45)

        doc.text(nameLines, margin + 5, y + 7)
        doc.text(String(quantity), 123, y + 7, { align: 'right' })
        doc.text(formatAmount(price), 157, y + 7, { align: 'right' })

        doc.setFont('helvetica', 'bold')
        doc.text(
          formatAmount(lineTotal),
          pageWidth - margin - 4,
          y + 7,
          { align: 'right' }
        )

        y += rowHeight

        doc.setDrawColor(225, 225, 225)
        doc.line(margin, y, pageWidth - margin, y)
      })

      if (y + 35 > pageHeight - 28) {
        y = startNewPage()
      }

      y += 12

      doc.setDrawColor(...gold)
      doc.setLineWidth(0.5)
      doc.line(105, y, pageWidth - margin, y)

      y += 8

      doc.setFillColor(...green)
      doc.roundedRect(105, y - 5, contentWidth - 90, 19, 2, 2, 'F')

      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.setTextColor(255, 255, 255)

      doc.text('GRAND TOTAL', 111, y + 6)

      doc.setFontSize(10)
      doc.text(
        formatAmount(order.totalAmount),
        pageWidth - margin - 4,
        y + 6,
        { align: 'right' }
      )

      y += 25

      if (y < pageHeight - 30) {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8)
        doc.setTextColor(...grey)

        doc.text(
          'This document is a wholesale order summary generated from the order tracking record.',
          margin,
          y
        )
      }

      const totalPages = doc.internal.getNumberOfPages()

      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page)
        drawFooter(page, totalPages)
      }

      const safeOrderId = String(order.orderId).replace(
        /[^a-zA-Z0-9_-]/g,
        '_'
      )

      doc.save(`Sri-Priya-Invoice-${safeOrderId}.pdf`)
    } catch (error) {
      console.error('Invoice generation failed:', error)
      alert('Unable to generate the PDF invoice. Please try again.')
    }
  }

  function OrderTimeline({ status }) {
    const normalizedStatus = String(status || '').toUpperCase()

    const steps = [
      {
        label: 'Order Placed',
        description: 'Your order has been received.',
      },
      {
        label: 'Order Confirmed',
        description: 'Your wholesale order has been confirmed.',
      },
      {
        label: 'Order Completed',
        description: 'Your order has been completed successfully.',
      },
    ]

    const currentStep =
      normalizedStatus === 'COMPLETED'
        ? 2
        : normalizedStatus === 'CONFIRMED'
          ? 1
          : 0

    if (normalizedStatus === 'CANCELLED') {
      return (
        <div
          style={{
            padding: '20px',
            background: '#fff1ef',
            borderRadius: '8px',
            color: '#a13b32',
            fontWeight: 700,
            marginBottom: '25px',
          }}
        >
          ✕ Your order has been cancelled.
        </div>
      )
    }

    return (
      <div style={{ marginBottom: '30px' }}>
        {steps.map((step, index) => {
          const completed = index <= currentStep

          return (
            <div
              key={step.label}
              style={{
                display: 'flex',
                gap: '15px',
                alignItems: 'flex-start',
                minHeight: '75px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: '28px',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: completed ? '#193b30' : '#e5e0d5',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                  }}
                >
                  {completed ? '✓' : index + 1}
                </div>

                {index !== steps.length - 1 && (
                  <div
                    style={{
                      width: '2px',
                      height: '45px',
                      background: index < currentStep ? '#193b30' : '#e5e0d5',
                    }}
                  />
                )}
              </div>

              <div>
                <b style={{ color: completed ? '#193b30' : '#999' }}>
                  {step.label}
                </b>
                <p
                  style={{
                    color: '#777',
                    fontSize: '13px',
                    marginTop: '4px',
                  }}
                >
                  {step.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    )
  }
    return (
    <div className="site-shell">
      <div className="announcement">
        WHOLESALE TEXTILE SUPPLIER · MADURAI, TAMIL NADU
        <span>•</span> BULK AND ORDER-BASED SUPPLY
      </div>

      <header className="header">
        <a className="brand" href="#home" aria-label="Sri Priya Textiles home">
          <span className="brand-mark">SP</span>
          <span>
            SRI PRIYA <small>TEXTILES</small>
          </span>
        </a>

        <nav className="main-nav">
          <a href="#home">Home</a>
          <a href="#shop">Collections</a>
          <a href="#tracking">Track Order</a>
          <a href="#about">Our Story</a>
          <a href="#contact">Contact</a>
        </nav>

        <button
          className="cart-button"
          onClick={() => setCartOpen(true)}
          aria-label={`Open bulk order, ${cartCount} items`}
        >
          Bulk Order <b>{cartCount}</b>
        </button>
      </header>

      {cartNotice && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '25px',
            right: '25px',
            zIndex: 9999,
            background: '#193b30',
            color: '#fff',
            padding: '16px 18px',
            borderRadius: '10px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            width: 'max-content',
            maxWidth: 'calc(100vw - 30px)',
            animation: 'spPopupIn 0.3s ease-out',
          }}
        >
          <span
            style={{
              width: '30px',
              height: '30px',
              minWidth: '30px',
              borderRadius: '50%',
              background: '#c5a46d',
              color: '#193b30',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px',
              fontWeight: 800,
            }}
          >
            ✓
          </span>

          <span style={{ fontWeight: 600, fontSize: '14px', flex: 1 }}>
            {cartNotice}
          </span>

          <button
            type="button"
            onClick={() => {
              if (noticeTimer.current) clearTimeout(noticeTimer.current)
              setCartNotice('')
              setCartOpen(true)
            }}
            style={{
              background: '#c5a46d',
              color: '#193b30',
              border: 'none',
              padding: '9px 13px',
              borderRadius: '6px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            View Bag
          </button>

          <button
            type="button"
            onClick={() => {
              if (noticeTimer.current) clearTimeout(noticeTimer.current)
              setCartNotice('')
            }}
            aria-label="Close notification"
            style={{
              background: 'transparent',
              color: '#fff',
              border: 'none',
              fontSize: '21px',
              cursor: 'pointer',
              padding: '0 2px',
            }}
          >
            ×
          </button>
        </div>
      )}

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" />
              A wholesale textile destination in Madurai
            </p>

            <h1>
              Threads of tradition.
              <br />
              <em>Made for business.</em>
            </h1>

            <p className="hero-description">
              Explore textile collections for retailers, shops,
              institutions and bulk buyers. Contact Sri Priya Textiles
              for wholesale requirements.
            </p>

            <div className="hero-actions">
              <a className="button button-gold" href="#shop">
                Explore collections <span>↗</span>
              </a>

              <a className="quiet-link" href="#wholesale">
                Bulk enquiries
              </a>
            </div>

            <div className="hero-proof">
              <span>✦</span> Wholesale supply <i />
              Bulk orders <i /> Madurai, Tamil Nadu
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-fabric fabric-left">
              <span>01 / TEXTURE</span>
            </div>

            <div className="hero-fabric fabric-right">
              <span>02 / HERITAGE</span>
            </div>

            <div className="hero-seal">
              <span>SRI PRIYA</span>
              <b>SP</b>
              <span>TEXTILES · MADURAI</span>
            </div>

            <div className="hero-side-note">
              A THOUGHTFUL
              <br />
              TEXTILE SELECTION
            </div>
          </div>

          <div className="hero-bottom-label">
            SRI PRIYA TEXTILES <span>EST. IN MADURAI</span>
          </div>
        </section>

        <section className="benefit-strip">
          <div>
            <span>✧</span>
            <p>
              <b>Wholesale supply</b>
              <small>For shops and bulk buyers</small>
            </p>
          </div>

          <div>
            <span>◇</span>
            <p>
              <b>Multiple collections</b>
              <small>Textile essentials in one place</small>
            </p>
          </div>

          <div>
            <span>↗</span>
            <p>
              <b>Ready or made to order</b>
              <small>Availability shown on each product</small>
            </p>
          </div>
        </section>

        <section
          id="tracking"
          style={{
            padding: '75px 7%',
            background: '#f6f3eb',
          }}
        >
          <div
            style={{
              maxWidth: '850px',
              margin: '0 auto',
            }}
          >
            <p className="eyebrow">ORDER UPDATES</p>

            <h2
              style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: 'clamp(30px, 4vw, 46px)',
                color: '#193b30',
                marginBottom: '12px',
              }}
            >
              Track your <em>wholesale order.</em>
            </h2>

            <p style={{ color: '#68736b', marginBottom: '28px' }}>
              Enter your Order ID and the 10-digit phone number registered
              with your order to check its latest status.
            </p>

            <form
              onSubmit={trackOrder}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '15px',
                background: '#fff',
                padding: '25px',
                borderRadius: '12px',
                boxShadow: '0 8px 30px rgba(0,0,0,0.05)',
              }}
            >
              <input
                type="text"
                placeholder="Enter full Order ID"
                value={trackingOrderId}
                onChange={(event) => setTrackingOrderId(event.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '14px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  minWidth: 0,
                }}
              />

              <input
                type="tel"
                placeholder="Registered 10-digit phone number"
                value={trackingPhone}
                onChange={(event) => setTrackingPhone(event.target.value)}
                pattern="[0-9]{10}"
                maxLength={10}
                required
                style={{
                  width: '100%',
                  padding: '14px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  minWidth: 0,
                }}
              />

              <button
                className="button button-dark"
                type="submit"
                disabled={trackingLoading}
                style={{
                  gridColumn: '1 / -1',
                  justifyContent: 'center',
                }}
              >
                {trackingLoading ? 'Checking order...' : 'Track My Order'}
              </button>
            </form>

            {orderConfirmation && (
              <div
                style={{
                  background: '#fff',
                  border: '1px solid #e5e0d5',
                  borderRadius: '10px',
                  padding: '20px',
                  marginTop: '20px',
                }}
              >
                <h3 style={{ color: '#193b30' }}>
                  Your order has been placed!
                </h3>

                <p style={{ marginTop: '10px' }}>
                  Order ID: <b>{orderConfirmation.orderId}</b>
                </p>

                <p style={{ marginTop: '8px' }}>
                  Payment method:{' '}
                  <b>
                    {orderConfirmation.paymentMethod === 'COD'
                      ? 'Cash on Delivery'
                      : 'WhatsApp Payment'}
                  </b>
                </p>

                <p style={{ marginTop: '8px' }}>
                  Payment status:{' '}
                  <b>{orderConfirmation.paymentStatus || 'UNPAID'}</b>
                </p>

                {orderConfirmation.paymentMethod === 'WHATSAPP' && (
                  <a
                    href={orderConfirmation.paymentLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="button button-dark"
                    style={{
                      display: 'flex',
                      justifyContent: 'center',
                      marginTop: '15px',
                      textDecoration: 'none',
                    }}
                  >
                    Contact us on WhatsApp for payment
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setTrackingOrderId(orderConfirmation.orderId)
                    setOrderConfirmation(null)
                    document
                      .getElementById('tracking')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="button button-gold"
                  style={{ marginTop: '12px' }}
                >
                  Track this order
                </button>
              </div>
            )}

            {trackingMessage && (
              <p
                role="status"
                style={{
                  marginTop: '18px',
                  color: trackedOrder ? '#24633d' : '#a13b32',
                  fontWeight: 600,
                }}
              >
                {trackingMessage}
              </p>
            )}

            {trackedOrder && (
              <div
                style={{
                  background: '#fff',
                  padding: '25px',
                  borderRadius: '12px',
                  marginTop: '20px',
                  border: '1px solid #e5e0d5',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    borderBottom: '1px solid #eee',
                    paddingBottom: '16px',
                  }}
                >
                  <div>
                    <small style={{ color: '#777' }}>ORDER ID</small>
                    <h3 style={{ color: '#193b30', overflowWrap: 'anywhere' }}>
                      {trackedOrder.orderId}
                    </h3>
                  </div>

                  <div>
                    <small style={{ color: '#777' }}>ORDER STATUS</small>
                    <h3
                      style={{
                        color:
                          String(trackedOrder.status).toUpperCase() === 'CANCELLED'
                            ? '#b23b32'
                            : '#98743b',
                      }}
                    >
                      {trackedOrder.status}
                    </h3>
                  </div>
                </div>

                <p style={{ margin: '16px 0', color: '#555' }}>
                  Order date: {formatOrderDate(trackedOrder.orderDate)}
                </p>

                <div
                  style={{
                    background: '#f6f3eb',
                    padding: '15px',
                    borderRadius: '8px',
                    marginBottom: '22px',
                  }}
                >
                  <p style={{ color: '#555', marginBottom: '8px' }}>
                    Payment method:{' '}
                    <b style={{ color: '#193b30' }}>
                      {trackedOrder.paymentMethod === 'COD'
                        ? 'Cash on Delivery'
                        : trackedOrder.paymentMethod === 'WHATSAPP'
                          ? 'WhatsApp Payment'
                          : 'Not available'}
                    </b>
                  </p>

                  <p style={{ color: '#555' }}>
                    Payment status:{' '}
                    <b style={{ color: '#98743b' }}>
                      {trackedOrder.paymentStatus || 'UNPAID'}
                    </b>
                  </p>
                </div>

                <h3 style={{ color: '#193b30', marginBottom: '18px' }}>
                  Order Progress
                </h3>

                <OrderTimeline status={trackedOrder.status} />

                <h3 style={{ color: '#193b30', marginBottom: '12px' }}>
                  Ordered Products
                </h3>

                <div style={{ overflowX: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      textAlign: 'left',
                    }}
                  >
                    <thead>
                      <tr style={{ background: '#f6f3eb' }}>
                        <th style={{ padding: '12px' }}>Product</th>
                        <th style={{ padding: '12px' }}>Quantity</th>
                        <th style={{ padding: '12px' }}>Price</th>
                      </tr>
                    </thead>

                    <tbody>
                      {(trackedOrder.items || []).map((item, index) => (
                        <tr key={index}>
                          <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                            {item.productName}
                          </td>
                          <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                            {item.quantity}
                          </td>
                          <td style={{ padding: '12px', borderBottom: '1px solid #eee' }}>
                            {money(item.price)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '20px',
                    paddingTop: '15px',
                    borderTop: '1px solid #eee',
                    fontSize: '18px',
                    fontWeight: 700,
                    color: '#193b30',
                  }}
                >
                  <span>Total Amount</span>
                  <span>{money(trackedOrder.totalAmount)}</span>
                </div>

                <button
                  className="button button-dark"
                  onClick={() => downloadInvoice(trackedOrder)}
                  type="button"
                  style={{
                    width: '100%',
                    justifyContent: 'center',
                    marginTop: '22px',
                  }}
                >
                  Download PDF Invoice ↓
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="shop-section" id="shop">
          <div className="section-topline">
            <p className="eyebrow">Wholesale catalogue</p>
            <span>OUR COLLECTIONS</span>
          </div>

          <div className="shop-heading">
            <div>
              <h2>
                Find your <em>bulk requirements.</em>
              </h2>
              <p>
                Browse our collections and select quantities according
                to each product's minimum order requirement.
              </p>
            </div>
          </div>

          <div className="wholesale-notice">
            Wholesale orders only. Minimum order quantities apply.
            Contact us to confirm bulk pricing and availability.
          </div>

          <div className="shop-tools">
            <div className="category-tabs">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? 'active' : ''}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="search-box">
              <span>⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search textiles..."
                aria-label="Search products"
              />
            </label>
          </div>

          <div className="results-line">
            <span>
              {loading ? 'Loading...' : `${visibleProducts.length} products`}
            </span>
            <span>Wholesale product catalogue</span>
          </div>

          {loading && (
            <div className="empty-state">Loading products...</div>
          )}

          {error && <div className="empty-state">{error}</div>}

          {!loading && !error && (
            <>
              <div className="product-grid">
                {visibleProducts.map((product) => (
                  <article className="product-card" key={product.id}>
                    <div className="product-image-wrap">
                      <ProductArtwork
                        tone={toneFor(product.category)}
                        imageUrl={product.imageUrl}
                        name={product.name}
                      />

                      <span className="product-tag">
                        {stockLabel(product)}
                      </span>
                    </div>

                    <div className="product-info">
                      <p className="product-category">{product.category}</p>
                      <h3>{product.name}</h3>

                      <p className="product-description">
                        {product.description}
                      </p>

                      <p className="product-moq">
                        Minimum order:{' '}
                        <b>
                          {product.minimumOrderQuantity || 1}{' '}
                          {product.unit || 'piece'}(s)
                        </b>
                      </p>

                      <p className="product-stock">
                        {isReadyStock(product)
                          ? isProductAvailable(product)
                            ? `Only ${stockQuantity(product)} ${product.unit || 'pieces'} available`
                            : 'Currently out of stock'
                          : 'Made to Order'}
                      </p>

                      <div className="product-price">
                        <b>{money(wholesalePrice(product))}</b>
                        <span>per {product.unit || 'piece'}</span>
                      </div>

                      <button
                        className="add-button"
                        onClick={() => addToCart(product)}
                        disabled={!isProductAvailable(product)}
                      >
                        {isProductAvailable(product)
                          ? 'Add minimum quantity'
                          : 'Currently unavailable'}
                        {isProductAvailable(product) && <span>+</span>}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {visibleProducts.length === 0 && (
                <div className="empty-state">
                  No products available yet. Try another category or search.
                </div>
              )}
            </>
          )}

          <p className="catalogue-disclaimer">
            Prices shown are wholesale catalogue prices. Please confirm
            availability and final pricing before order confirmation.
          </p>
        </section>

        <section className="wholesale-section" id="wholesale">
          <div className="wholesale-pattern">
            <span>SP</span>
          </div>

          <div className="wholesale-copy">
            <p className="eyebrow">
              For retailers, institutions and bulk buyers
            </p>

            <h2>
              Good business
              <br />
              starts with <em>good fabric.</em>
            </h2>

            <p>
              Looking for bulk quantities, school uniform material or
              a made-to-order requirement? Contact us to discuss
              availability and wholesale pricing.
            </p>

            <a className="button button-dark" href="#contact">
              Enquire about bulk orders <span>↗</span>
            </a>
          </div>
        </section>

        <section className="about-section" id="about">
          <p className="eyebrow">The Sri Priya promise</p>

          <h2>
            Textiles for your business.
            <br />
            <em>Service you can count on.</em>
          </h2>

          <p>
            Based in Madurai, Tamil Nadu, Sri Priya Textiles offers
            textile collections for retailers, institutions and
            wholesale buyers. We look forward to serving your business.
          </p>
        </section>
      </main>

      {/* Updated Contact Footer */}
      <footer id="contact">
        <div className="footer-main">
          <div>
            <a className="brand brand-footer" href="#home">
              <span className="brand-mark">SP</span>
              <span>
                SRI PRIYA <small>TEXTILES</small>
              </span>
            </a>

            <p>
              Wholesale textile collections for shops, retailers,
              institutions and bulk buyers.
            </p>
          </div>

          <div>
            <p className="footer-label">SHOP ADDRESS</p>
            <p>
              15B, Ten Pillar Lane,
              <br />
              Villkathoon,
              <br />
              Madurai - 1,
              <br />
              Tamil Nadu, India.
            </p>
          </div>

          <div>
            <p className="footer-label">GET IN TOUCH</p>

            <p>
              Phone:{' '}
              <a href="tel:+919159160468">
                +91 91591 60468
              </a>
            </p>

            <p>
              WhatsApp:{' '}
              <a
                href="https://wa.me/919159160468"
                target="_blank"
                rel="noopener noreferrer"
              >
                Chat with us
              </a>
            </p>

            <p>
              Email:{' '}
              <a href="mailto:sripriyatextiles111@gmail.com">
                sripriyatextiles111@gmail.com
              </a>
            </p>
          </div>

          <div>
            <p className="footer-label">WORKING HOURS</p>
            <p>10:00 AM – 10:00 PM</p>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Sri Priya Textiles</span>
          <span>Made with care in Madurai</span>
        </div>
      </footer>
            {cartOpen && (
        <div
          className="drawer-backdrop"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            onClick={(event) => event.stopPropagation()}
            aria-label="Wholesale order"
          >
            <div className="drawer-heading">
              <div>
                <p className="eyebrow">Your bulk selection</p>
                <h2>Wholesale Order ({cartCount})</h2>
              </div>

              <button
                className="close-drawer"
                onClick={() => setCartOpen(false)}
                aria-label="Close order"
              >
                ×
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div className="cart-empty">
                <span>◇</span>
                <h3>Your order is waiting.</h3>
                <p>Add products from our catalogue to prepare a bulk order.</p>

                <button
                  className="button button-dark"
                  onClick={() => setCartOpen(false)}
                >
                  Continue browsing
                </button>
              </div>
            ) : (
              <>
                <div className="cart-list">
                  {cartItems.map((product) => (
                    <div className="cart-row" key={product.id}>
                      <div
                        className={`cart-swatch ${toneFor(product.category)}`}
                      />

                      <div className="cart-item-info">
                        <b>{product.name}</b>

                        <small>
                          {money(wholesalePrice(product))} per{' '}
                          {product.unit || 'piece'}
                        </small>

                        <small>
                          Minimum: {product.minimumOrderQuantity || 1}
                        </small>

                        {isReadyStock(product) && (
                          <small>
                            {stockQuantity(product)} pieces currently available
                          </small>
                        )}

                        {!isProductAvailable(product) && (
                          <small>Unavailable — remove this item.</small>
                        )}

                        {isReadyStock(product) &&
                          cart[product.id] > stockQuantity(product) && (
                            <small>
                              Only {stockQuantity(product)} available. Reduce
                              your quantity.
                            </small>
                          )}

                        <div className="quantity-control">
                          <button
                            onClick={() => changeQuantity(product, -1)}
                          >
                            -
                          </button>

                          <span>{cart[product.id]}</span>

                          <button
                            onClick={() => changeQuantity(product, 1)}
                            disabled={
                              !isProductAvailable(product) ||
                              (isReadyStock(product) &&
                                cart[product.id] >= stockQuantity(product))
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <b>
                        {money(wholesalePrice(product) * cart[product.id])}
                      </b>
                    </div>
                  ))}
                </div>

                <div className="cart-total">
                  <span>Estimated wholesale subtotal</span>
                  <b>{money(total)}</b>
                </div>

                <p className="cart-note">
                  Shipping and final order availability will be confirmed
                  by Sri Priya Textiles.
                </p>

                <form className="checkout-form" onSubmit={handleCheckout}>
                  <h3>Wholesale Buyer Details</h3>

                  <input
                    type="text"
                    placeholder="Buyer / business name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    required
                  />

                  <input
                    type="tel"
                    placeholder="10-digit phone number"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    pattern="[0-9]{10}"
                    maxLength="10"
                    required
                  />

                  <textarea
                    placeholder="Business / delivery address"
                    value={customerAddress}
                    onChange={(event) => setCustomerAddress(event.target.value)}
                    rows="3"
                    required
                  />

                  <div
                    style={{
                      margin: '12px 0',
                      padding: '16px',
                      background: '#f6f3eb',
                      borderRadius: '8px',
                    }}
                  >
                    <h4
                      style={{
                        color: '#193b30',
                        marginBottom: '12px',
                      }}
                    >
                      Choose Payment Method
                    </h4>

                    <label
                      style={{
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        marginBottom: '14px',
                        cursor: 'pointer',
                        width: '100%',
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="COD"
                        checked={paymentMethod === 'COD'}
                        onChange={() => setPaymentMethod('COD')}
                        style={{
                          width: '18px',
                          minWidth: '18px',
                          height: '18px',
                          margin: 0,
                          flex: '0 0 18px',
                        }}
                      />

                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>Cash on Delivery</b>
                        <small
                          style={{
                            display: 'block',
                            color: '#777',
                            marginTop: '3px',
                          }}
                        >
                          Pay when your order is delivered.
                        </small>
                      </span>
                    </label>

                    <label
                      style={{
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        cursor: 'pointer',
                        width: '100%',
                      }}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="WHATSAPP"
                        checked={paymentMethod === 'WHATSAPP'}
                        onChange={() => setPaymentMethod('WHATSAPP')}
                        style={{
                          width: '18px',
                          minWidth: '18px',
                          height: '18px',
                          margin: 0,
                          flex: '0 0 18px',
                        }}
                      />

                      <span style={{ flex: 1, minWidth: 0 }}>
                        <b>Pay through WhatsApp</b>
                        <small
                          style={{
                            display: 'block',
                            color: '#777',
                            marginTop: '3px',
                          }}
                        >
                          Arrange UPI or bank transfer with our team.
                        </small>
                      </span>
                    </label>
                  </div>

                  <button
                    className="button button-dark"
                    type="submit"
                    disabled={
                      submitting ||
                      cartItems.some((product) => {
                        return (
                          !isProductAvailable(product) ||
                          (isReadyStock(product) &&
                            cart[product.id] > stockQuantity(product))
                        )
                      })
                    }
                  >
                    {submitting ? 'Submitting...' : 'Submit wholesale order'}
                  </button>

                  {orderMessage && (
                    <p className="checkout-message" role="status">
                      {orderMessage}
                    </p>
                  )}
                </form>
              </>
            )}
          </aside>
        </div>
      )}

      {!cartOpen && (
        <a
          href={WHATSAPP_LINK}
          className="whatsapp-float"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Contact Sri Priya Textiles on WhatsApp"
        >
          <span>WhatsApp Wholesale Enquiry</span>
          <b>WA</b>
        </a>
      )}

      <style>{`
        @keyframes spPopupIn {
          from {
            opacity: 0;
            transform: translateY(15px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 480px) {
          .site-shell > [role="status"] {
            right: 12px !important;
            bottom: 12px !important;
            max-width: calc(100vw - 24px) !important;
          }
        }
      `}</style>
    </div>
  )
}

export default App