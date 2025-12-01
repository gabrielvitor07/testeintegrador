import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback
} from 'react'
import { api, getPublicUrl } from '../services/api'

const AppContext = createContext()

const defaultNotifications = [
  {
    id: 1,
    title: 'Pedido confirmado!',
    message: 'Seu pedido #1234 foi confirmado e está sendo preparado.',
    date: new Date().toISOString(),
    read: false
  },
  {
    id: 2,
    title: 'Promoção especial!',
    message: 'Ganhe 20% de desconto no seu próximo pedido.',
    date: new Date(Date.now() - 86400000).toISOString(),
    read: false
  }
]

const defaultPaymentMethods = [
  {
    id: 1,
    type: 'Visa',
    number: '4532123456781234',
    name: 'Raul Emaral',
    expiryDate: '12/25',
    cvv: '123'
  },
  {
    id: 2,
    type: 'Mastercard',
    number: '5412345678905678',
    name: 'Raul Emaral',
    expiryDate: '08/26',
    cvv: '456'
  }
]

const slugify = (value = '') =>
  value
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const normalizeCategory = (category) => ({
  id: category.id_categoria,
  name: category.nome,
  description: category.descricao,
  slug: slugify(category.nome)
})

const normalizeProduct = (product, categoriesMap) => {
  const category = categoriesMap.get(product.id_categoria)
  return {
    id: product.id_produto,
    name: product.nome,
    description: product.descricao,
    price: Number(product.preco) || 0,
    categoryId: product.id_categoria,
    category: category?.slug || `categoria-${product.id_categoria}`,
    categoryLabel: category?.name || 'Categoria',
    image: getPublicUrl(product.url_imagem) || product.url_imagem || '',
    raw: product
  }
}

const normalizeUser = (cliente) => {
  if (!cliente) return null
  return {
    id: cliente.id_cliente,
    name: cliente.name,
    email: cliente.email,
    phone: cliente.telefone,
    birthDate: cliente.data_nascimento,
    avatar: getPublicUrl(cliente.avatar_url) || 'https://via.placeholder.com/100',
    raw: cliente
  }
}

const normalizeAddresses = (addressList = []) =>
  addressList.map((addr) => ({
    id: addr.id_endereco,
    type: addr.apelido,
    street: addr.logradouro,
    number: addr.numero,
    complement: addr.complemento,
    neighborhood: addr.bairro,
    city: addr.cidade,
    state: addr.estado,
    cep: addr.cep,
    reference: addr.referencia,
    raw: addr
  }))

const mapOrderStatus = (status) => {
  if (!status) return 'history'
  const normalized = status.toLowerCase()
  if (['pendente', 'em andamento', 'preparando', 'processando'].includes(normalized)) {
    return 'ongoing'
  }
  return 'history'
}

const normalizeOrders = (ordersResponse, productsById) => {
  if (!ordersResponse) return []
  const orders = Array.isArray(ordersResponse)
    ? ordersResponse
    : ordersResponse.orders || []
  return orders.map((order) => ({
    id: order.id_pedido,
    status: mapOrderStatus(order.status),
    total: Number(order.valor_total) || 0,
    date: order.data_pedido || order.createdAt || new Date().toISOString(),
    items: (order.orderItems || []).map((item) => {
      const product = productsById.get(item.id_produto)
      const price = Number(item.preco_unitario) || product?.price || 0
      return {
        id: item.id_produto,
        cartItemId: item.id_item_pedido,
        productId: item.id_produto,
        name: product?.name || `Produto #${item.id_produto}`,
        image: product?.image || '',
        quantity: item.quantidade,
        price
      }
    }),
    address: order.address
      ? {
          street: order.address.logradouro,
          number: order.address.numero,
          complement: order.address.complemento,
          neighborhood: order.address.bairro,
          city: order.address.cidade,
          state: order.address.estado
        }
      : null
  }))
}

const normalizeCart = (cartResponse, productsById) => {
  if (!cartResponse) return { cartId: null, items: [] }
  const items = (cartResponse.shoppingCartItems || []).map((item) => {
    const product = productsById.get(item.id_produto)
    const price = Number(item.preco_unitario) || product?.price || 0
    return {
      id: item.id_produto,
      cartItemId: item.id_item_carrinho,
      name: product?.name || `Produto #${item.id_produto}`,
      image: product?.image || '',
      price,
      quantity: item.quantidade,
      observations: ''
    }
  })
  return {
    cartId: cartResponse.id_carrinho,
    items
  }
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}

export const AppProvider = ({ children }) => {
  const [clienteId, setClienteId] = useState(() => {
    const saved = localStorage.getItem('clienteId')
    return saved ? JSON.parse(saved) : null
  })
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart')
    return saved ? JSON.parse(saved) : []
  })
  const [cartId, setCartId] = useState(() => {
    const saved = localStorage.getItem('cartId')
    return saved ? JSON.parse(saved) : null
  })
  const [lastCartResponse, setLastCartResponse] = useState(null)
  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem('orders')
    return saved ? JSON.parse(saved) : []
  })
  const [lastOrdersResponse, setLastOrdersResponse] = useState(null)
  const [addresses, setAddresses] = useState(() => {
    const saved = localStorage.getItem('addresses')
    return saved ? JSON.parse(saved) : []
  })
  const [selectedAddress, setSelectedAddress] = useState(() => {
    const saved = localStorage.getItem('selectedAddress')
    return saved ? JSON.parse(saved) : null
  })
  const [paymentMethods, setPaymentMethods] = useState(() => {
    const saved = localStorage.getItem('paymentMethods')
    return saved ? JSON.parse(saved) : defaultPaymentMethods
  })
  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem('notifications')
    return saved ? JSON.parse(saved) : defaultNotifications
  })
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState(null)

  const isAuthenticated = Boolean(clienteId)

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  )

  useEffect(() => {
    let ignore = false
    const loadCatalog = async () => {
      try {
        const [categoryResponse, productResponse] = await Promise.all([
          api.fetchCategories().catch(() => []),
          api.fetchProducts().catch(() => [])
        ])
        if (ignore) return
        const normalizedCategories = (categoryResponse || []).map(normalizeCategory)
        const categoriesMap = new Map(
          normalizedCategories.map((category) => [category.id, category])
        )
        const normalizedProducts = (productResponse || []).map((product) =>
          normalizeProduct(product, categoriesMap)
        )
        setCategories(normalizedCategories)
        setProducts(normalizedProducts)
      } catch (error) {
        console.error('Erro ao carregar catálogo', error)
      }
    }
    loadCatalog()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    if (lastCartResponse) {
      const normalized = normalizeCart(lastCartResponse, productsById)
      setCart(normalized.items)
      setCartId(normalized.cartId)
    }
  }, [lastCartResponse, productsById])

  useEffect(() => {
    if (lastOrdersResponse) {
      setOrders(normalizeOrders(lastOrdersResponse, productsById))
    }
  }, [lastOrdersResponse, productsById])

  useEffect(() => {
    user
      ? localStorage.setItem('user', JSON.stringify(user))
      : localStorage.removeItem('user')
  }, [user])

  useEffect(() => {
    clienteId !== null
      ? localStorage.setItem('clienteId', JSON.stringify(clienteId))
      : localStorage.removeItem('clienteId')
  }, [clienteId])

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    cartId !== null
      ? localStorage.setItem('cartId', JSON.stringify(cartId))
      : localStorage.removeItem('cartId')
  }, [cartId])

  useEffect(() => {
    localStorage.setItem('orders', JSON.stringify(orders))
  }, [orders])

  useEffect(() => {
    localStorage.setItem('addresses', JSON.stringify(addresses))
  }, [addresses])

  useEffect(() => {
    selectedAddress
      ? localStorage.setItem('selectedAddress', JSON.stringify(selectedAddress))
      : localStorage.removeItem('selectedAddress')
  }, [selectedAddress])

  useEffect(() => {
    localStorage.setItem('paymentMethods', JSON.stringify(paymentMethods))
  }, [paymentMethods])

  useEffect(() => {
    localStorage.setItem('notifications', JSON.stringify(notifications))
  }, [notifications])

  const syncClienteData = useCallback(
    async (targetClienteId = clienteId) => {
      if (!targetClienteId) return
      setLoading(true)
      try {
        const [profile, addressResponse, cartResponse, ordersResponse] = await Promise.all([
          api.fetchProfile(targetClienteId),
          api.fetchAddresses(targetClienteId).catch(() => []),
          api.fetchCart(targetClienteId).catch(() => null),
          api.fetchOrders(targetClienteId).catch(() => null)
        ])

        const normalizedUser = normalizeUser(profile)
        if (normalizedUser) {
          setUser(normalizedUser)
          setClienteId(normalizedUser.id)
        }

        const normalizedAddresses = normalizeAddresses(addressResponse)
        setAddresses(normalizedAddresses)
        setSelectedAddress((prev) => {
          if (!normalizedAddresses.length) return null
          if (!prev) return normalizedAddresses[0]
          return normalizedAddresses.find((addr) => addr.id === prev.id) || normalizedAddresses[0]
        })

        setLastCartResponse(cartResponse)
        setLastOrdersResponse(ordersResponse)
        setApiError(null)
      } catch (error) {
        console.error('Erro ao sincronizar dados do cliente', error)
        setApiError(error.message)
        throw error
      } finally {
        setLoading(false)
      }
    },
    [clienteId]
  )

  useEffect(() => {
    if (clienteId) {
      syncClienteData(clienteId)
    }
  }, [clienteId, syncClienteData])

  const login = useCallback(
    async ({ email, password }) => {
      const response = await api.login({ email, senha: password })
      const normalizedUser = normalizeUser(response)
      setUser(normalizedUser)
      setClienteId(normalizedUser?.id || null)
      await syncClienteData(normalizedUser?.id)
      return normalizedUser
    },
    [syncClienteData]
  )

  const register = useCallback(
    async ({ name, email, phone, birthDate, password }) => {
      await api.register({
        name,
        email,
        senha: password,
        telefone: phone,
        data_nascimento: birthDate
      })
      return login({ email, password })
    },
    [login]
  )

  const logout = useCallback(() => {
    setClienteId(null)
    setUser(null)
    setCart([])
    setCartId(null)
    setOrders([])
    setAddresses([])
    setSelectedAddress(null)
    localStorage.removeItem('user')
    localStorage.removeItem('clienteId')
    localStorage.removeItem('cart')
    localStorage.removeItem('cartId')
    localStorage.removeItem('orders')
    localStorage.removeItem('addresses')
    localStorage.removeItem('selectedAddress')
  }, [])

  const updateUser = useCallback(
    async (userData) => {
      const { avatarFile, avatarPreview, ...rest } = userData

      setUser((prev) => ({
        ...prev,
        ...rest,
        ...(avatarPreview ? { avatar: avatarPreview } : {})
      }))

      if (!isAuthenticated) return

      const targetId = rest.id || user?.id || clienteId
      if (!targetId) return

      const hasFile = avatarFile instanceof File
      const hasFields =
        rest.name || rest.email || rest.phone || rest.senha

      if (!hasFile && !hasFields) return

      let payload
      if (hasFile) {
        payload = new FormData()
        if (rest.name) payload.append('name', rest.name)
        if (rest.email) payload.append('email', rest.email)
        if (rest.phone) payload.append('telefone', rest.phone)
        if (rest.senha) payload.append('senha', rest.senha)
        payload.append('imagem', avatarFile)
      } else {
        payload = {}
        if (rest.name) payload.name = rest.name
        if (rest.email) payload.email = rest.email
        if (rest.phone) payload.telefone = rest.phone
        if (rest.senha) payload.senha = rest.senha
      }

      try {
        await api.updateCliente(targetId, payload)
        await syncClienteData(targetId)
      } catch (error) {
        console.error('Erro ao atualizar perfil no backend', error)
      }
    },
    [clienteId, isAuthenticated, syncClienteData, user]
  )

  const ensureCartId = useCallback(async () => {
    if (!clienteId) return null
    if (cartId) return cartId
    const cartResponse = await api.fetchCart(clienteId).catch(() => null)
    if (cartResponse) {
      setLastCartResponse(cartResponse)
      setCartId(cartResponse.id_carrinho)
      return cartResponse.id_carrinho
    }
    return null
  }, [cartId, clienteId])

  const addToCart = useCallback(
    async (item) => {
      if (!isAuthenticated) {
        setCart((prev) => {
          const existing = prev.find((cartItem) => cartItem.id === item.id)
          if (existing) {
            return prev.map((cartItem) =>
              cartItem.id === item.id
                ? { ...cartItem, quantity: cartItem.quantity + item.quantity }
                : cartItem
            )
          }
          return [...prev, { ...item, cartItemId: null }]
        })
        return
      }

      const activeCartId = await ensureCartId()
      if (!activeCartId) {
        throw new Error('Carrinho não encontrado. Atualize a página e tente novamente.')
      }
      await api.addCartItem({
        id_carrinho: activeCartId,
        id_produto: item.id,
        quantidade: item.quantity,
        preco_unitario: item.price,
        subtotal: item.price * item.quantity
      })
      await syncClienteData(clienteId)
    },
    [clienteId, ensureCartId, isAuthenticated, syncClienteData]
  )

  const findCartItemByIdentifier = (identifier) =>
    cart.find(
      (cartItem) => cartItem.cartItemId === identifier || cartItem.id === identifier
    )

  const removeFromCart = useCallback(
    async (itemIdentifier) => {
      const targetItem = findCartItemByIdentifier(itemIdentifier)
      if (!targetItem) return

      if (!isAuthenticated || !targetItem.cartItemId) {
        setCart((prev) => prev.filter((item) => item !== targetItem))
        return
      }

      await api.deleteCartItem(targetItem.cartItemId)
      await syncClienteData(clienteId)
    },
    [cart, clienteId, isAuthenticated, syncClienteData]
  )

  const updateCartItem = useCallback(
    async (itemIdentifier, quantity) => {
      if (quantity <= 0) {
        await removeFromCart(itemIdentifier)
        return
      }

      const targetItem = findCartItemByIdentifier(itemIdentifier)
      if (!targetItem) return

      if (!isAuthenticated || !targetItem.cartItemId) {
        setCart((prev) =>
          prev.map((item) =>
            item === targetItem ? { ...item, quantity } : item
          )
        )
        return
      }

      await api.updateCartItem(targetItem.cartItemId, {
        quantidade: quantity,
        subtotal: targetItem.price * quantity
      })
      await syncClienteData(clienteId)
    },
    [cart, clienteId, isAuthenticated, removeFromCart, syncClienteData]
  )

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  const getCartTotal = useCallback(
    () => cart.reduce((total, item) => total + item.price * item.quantity, 0),
    [cart]
  )

  const getCartCount = useCallback(
    () => cart.reduce((count, item) => count + item.quantity, 0),
    [cart]
  )

  const addNotification = useCallback((notification) => {
    const newNotification = {
      id: Date.now(),
      date: new Date().toISOString(),
      read: false,
      ...notification
    }
    setNotifications((prev) => [newNotification, ...prev])
  }, [])

  const markNotificationAsRead = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((notif) =>
        notif.id === notificationId ? { ...notif, read: true } : notif
      )
    )
  }, [])

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((notif) => ({ ...notif, read: true })))
  }, [])

  const deleteNotification = useCallback((notificationId) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== notificationId))
  }, [])

  const getUnreadCount = useCallback(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications]
  )

  const createOrder = useCallback(
    async ({ paymentMethodId, paymentType = 'Cartão' } = {}) => {
      if (!isAuthenticated || !selectedAddress) {
        const newOrder = {
          id: Date.now(),
          items: [...cart],
          total: getCartTotal(),
          address: selectedAddress,
          status: 'ongoing',
          date: new Date().toISOString()
        }
        setOrders((prev) => [newOrder, ...prev])
        clearCart()
        addNotification({
          title: 'Pedido realizado!',
          message: `Seu pedido #${newOrder.id} foi confirmado.`
        })
        return newOrder
      }

      const payload = {
        IdCliente: clienteId,
        IdEndereco: selectedAddress.id,
        tipoPagamento: paymentType
      }
      if (paymentMethodId) {
        payload.IdCard = paymentMethodId
      }
      const response = await api.createOrder(payload)
      await syncClienteData(clienteId)
      return response
    },
    [
      addNotification,
      cart,
      clearCart,
      clienteId,
      getCartTotal,
      isAuthenticated,
      selectedAddress,
      syncClienteData
    ]
  )

  const updateOrderStatus = useCallback((orderId, status) => {
    setOrders((prev) =>
      prev.map((order) => (order.id === orderId ? { ...order, status } : order))
    )
  }, [])

  const addAddress = useCallback(
    async (address) => {
      if (!isAuthenticated) {
        const newAddress = {
          id: Date.now(),
          ...address
        }
        setAddresses((prev) => [...prev, newAddress])
        return newAddress
      }

      await api.createAddress({
        id_cliente: clienteId,
        apelido: address.type,
        logradouro: address.street,
        numero: Number(address.number),
        complemento: address.complement || '',
        bairro: address.neighborhood,
        cidade: address.city,
        estado: address.state,
        cep: address.cep,
        referencia: address.reference || 'Sem referência'
      })
      await syncClienteData(clienteId)
    },
    [clienteId, isAuthenticated, syncClienteData]
  )

  const deleteAddress = useCallback(
    async (addressId) => {
      if (!isAuthenticated) {
        setAddresses((prev) => prev.filter((addr) => addr.id !== addressId))
        if (selectedAddress?.id === addressId) {
          setSelectedAddress((prev) => (prev?.id === addressId ? null : prev))
        }
        return
      }

      await api.deleteAddress(addressId)
      await syncClienteData(clienteId)
    },
    [clienteId, isAuthenticated, selectedAddress, syncClienteData]
  )

  const addPaymentMethod = useCallback((method) => {
    const newMethod = {
      id: Date.now(),
      ...method
    }
    setPaymentMethods((prev) => [...prev, newMethod])
    return newMethod
  }, [])

  const deletePaymentMethod = useCallback((methodId) => {
    setPaymentMethods((prev) => prev.filter((method) => method.id !== methodId))
  }, [])

  const getProductById = useCallback(
    (productId) => products.find((product) => product.id === Number(productId)),
    [products]
  )

  const getProductsByCategory = useCallback(
    (categorySlug) => {
      if (!categorySlug) return products
      return products.filter((product) => product.category === categorySlug)
    },
    [products]
  )

  const value = {
    user,
    login,
    register,
    logout,
    isAuthenticated,
    loading,
    apiError,
    updateUser,
    products,
    categories,
    getProductById,
    getProductsByCategory,
    cart,
    addToCart,
    removeFromCart,
    updateCartItem,
    clearCart,
    getCartTotal,
    getCartCount,
    orders,
    createOrder,
    updateOrderStatus,
    addresses,
    addAddress,
    deleteAddress,
    selectedAddress,
    setSelectedAddress,
    paymentMethods,
    addPaymentMethod,
    deletePaymentMethod,
    notifications,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    getUnreadCount,
    syncClienteData
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
