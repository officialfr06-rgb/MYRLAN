import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard, Package, ShoppingBag, Users, Tag, Mail,
  Plus, Search, Edit, Trash2, ShieldCheck, AlertTriangle, TrendingUp,
  Store, LogOut, LogIn, X, CheckCircle, ExternalLink, ChevronRight,
  Menu, Eye, Printer, ArrowUpRight, Filter, Euro, BarChart3,
  MessageCircle, Send, Globe, Calendar, ShieldAlert, Download, Palette, MailCheck, Megaphone, Bell, Truck,
  CreditCard, Banknote, Clock, RefreshCw, Camera, FileText, Layout, BookOpen, Star
} from 'lucide-react';
import { io } from 'socket.io-client';
import { useShop } from '../context/ShopContext';
import { CATEGORIES } from '../data/mockProducts';
import {
  Product, Order, AdminUserSummary, ContactMessage, ChatSession,
  PharmacyAppointment, RestockConfig, RestockNotification, RestockEmailRecord,
  ClickCollectExpressRequest
} from '../types';
import { AdminAnalyticsCharts } from './AdminAnalyticsCharts';
import { AdminStockDashboard } from './AdminStockDashboard';
import { AdminWebmasterDashboard } from './AdminWebmasterDashboard';
import { AdminAppointmentsDashboard } from './AdminAppointmentsDashboard';
import { AdminSecurityDashboard } from './AdminSecurityDashboard';
import { AdminDesignDashboard } from './AdminDesignDashboard';
import { AdminEmailTemplatesDashboard } from './AdminEmailTemplatesDashboard';
import { AdminCrmDashboard } from './AdminCrmDashboard';
import { AdminShippingDashboard } from './AdminShippingDashboard';
import { AdminExpressClickCollectDashboard } from './AdminExpressClickCollectDashboard';
import { AdminMenuEditor } from './AdminMenuEditor';
import { AdminVisualPageEditor, CustomCustomPage } from './AdminVisualPageEditor';
import { AdminBlogEditor } from './AdminBlogEditor';
import { AdminReviewsDashboard } from './AdminReviewsDashboard';
import { RestockEmailModal } from './RestockEmailModal';
import { AdminProductFormModal, ProductFormPayload } from './AdminProductFormModal';
import { authFetch } from '../utils/authToken';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';
import { downloadSiteFeaturesPdf } from '../utils/featuresPdf';
import {
  formatPickupSlotSummary,
  formatWeight,
  getPaymentMethodBadgeClass,
  getPaymentMethodLabel,
  getPaymentMethodShortLabel,
  isOrderInvoiceReady
} from '../utils/shipping';
import { formatVariantInlineLabel, getEffectiveProductEan, getEffectiveProductPrice } from '../utils/productVariants';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'express'
  | 'appointments'
  | 'stock_levels'
  | 'inventory'
  | 'shipping'
  | 'promos'
  | 'users'
  | 'messages'
  | 'crm'
  | 'reviews'
  | 'design'
  | 'menu_editor'
  | 'visual_pages'
  | 'blog_editor'
  | 'email_templates'
  | 'webmaster'
  | 'security';

export const AdminDashboard: React.FC = () => {
  const {
    currentUser, setIsAccountOpen, logoutUser, navigate,
    products, orders, promoCodes, catalogCategories,
    refreshOrders, updateProductStock, updateOrderStatus, validateClickCollectPickup, addProduct, updateProduct, deleteProduct,
    showToast
  } = useShop();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Inventory filters & modals
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryCategory, setInventoryCategory] = useState('Tous');
  const [inventoryStockFilter, setInventoryStockFilter] = useState<'all' | 'low' | 'out'>('all');
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Orders filters & inspector drawer
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('Toutes');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<'all' | 'card' | 'store_card' | 'store_cash' | 'pending_pickup'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pickupPaymentChoice, setPickupPaymentChoice] = useState<'store_card' | 'store_cash'>('store_card');
  const [isValidatingPickup, setIsValidatingPickup] = useState(false);
  const [isRefreshingOrders, setIsRefreshingOrders] = useState(false);

  // Users filters
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'admin'>('all');

  // Messages inbox (Live Chat + Contact Form)
  const [messagesSubTab, setMessagesSubTab] = useState<'chat' | 'contact'>('chat');
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [chatReplyInput, setChatReplyInput] = useState('');
  const [isSendingChatReply, setIsSendingChatReply] = useState(false);

  // Server data collections
  const [adminUsers, setAdminUsers] = useState<AdminUserSummary[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [appointments, setAppointments] = useState<PharmacyAppointment[]>([]);
  const [expressRequests, setExpressRequests] = useState<ClickCollectExpressRequest[]>([]);
  const [customPages, setCustomPages] = useState<CustomCustomPage[]>([]);

  // Automatic Critical Stock Notification & Restock Email state
  const [restockConfig, setRestockConfig] = useState<RestockConfig>({
    criticalThreshold: 5,
    targetStock: 25,
    supplierEmail: 'approvisionnement@grossiste-parapharma.fr',
    supplierName: 'Grossiste Répartiteur Myrlan',
    autoNotifyOnOrder: true
  });
  const [restockNotifications, setRestockNotifications] = useState<RestockNotification[]>([]);
  const [restockEmails, setRestockEmails] = useState<RestockEmailRecord[]>([]);
  const [isStockNotifOpen, setIsStockNotifOpen] = useState(false);
  const [restockModalProducts, setRestockModalProducts] = useState<Product[] | null>(null);

  // Promo form
  const [newPromo, setNewPromo] = useState({ code: '', discountPercent: 15, minOrder: 0, description: '' });

  useEffect(() => {
    if (currentUser?.role !== 'admin') return;
    if (activeTab === 'overview' || activeTab === 'orders') {
      refreshOrders();
    }
  }, [currentUser?.id, currentUser?.role, activeTab, refreshOrders]);

  useEffect(() => {
    if (currentUser?.role !== 'admin') return;

    authFetch('/api/admin/users')
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setAdminUsers(d); })
      .catch(() => {});

    authFetch('/api/contact')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) {
          setContactMessages(d);
          if (d.length > 0) setSelectedMessageId(prev => prev || d[0].id);
        }
      })
      .catch(() => {});

    authFetch('/api/admin/chat')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) {
          setChatSessions(d);
          if (d.length > 0) setSelectedChatId(prev => prev || d[0].id);
        }
      })
      .catch(() => {});

    authFetch('/api/admin/appointments')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setAppointments(d);
      })
      .catch(() => {});

    authFetch('/api/admin/click-collect-express')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setExpressRequests(d);
      })
      .catch(() => {});

    authFetch('/api/admin/custom-pages')
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d)) setCustomPages(d);
      })
      .catch(() => {});

    authFetch('/api/admin/restock')
      .then(r => r.json())
      .then(d => {
        if (d?.config) setRestockConfig(d.config);
        if (Array.isArray(d?.notifications)) setRestockNotifications(d.notifications);
        if (Array.isArray(d?.restockEmails)) setRestockEmails(d.restockEmails);
      })
      .catch(() => {});
  }, [currentUser, orders.length]);

  // Live Socket.IO sync for Admin Inbox, Appointments & Automatic Critical Stock Alerts
  useEffect(() => {
    if (currentUser?.role !== 'admin') return;
    const socket = io();

    socket.on('chat-sessions-updated', (updatedChats: ChatSession[]) => {
      if (Array.isArray(updatedChats)) {
        setChatSessions(updatedChats);
        if (updatedChats.length > 0) {
          setSelectedChatId(prev => prev || updatedChats[0].id);
        }
      }
    });

    socket.on('contacts-updated', (updatedContacts: ContactMessage[]) => {
      if (Array.isArray(updatedContacts)) {
        setContactMessages(updatedContacts);
        if (updatedContacts.length > 0) {
          setSelectedMessageId(prev => prev || updatedContacts[0].id);
        }
      }
    });

    socket.on('appointments-updated', (updatedAppts: PharmacyAppointment[]) => {
      if (Array.isArray(updatedAppts)) setAppointments(updatedAppts);
    });

    socket.on('express-requests-updated', (updatedExpress: ClickCollectExpressRequest[]) => {
      if (Array.isArray(updatedExpress)) setExpressRequests(updatedExpress);
    });

    socket.on('restock-notifications-updated', (updatedNotifs: RestockNotification[]) => {
      if (Array.isArray(updatedNotifs)) setRestockNotifications(updatedNotifs);
    });

    socket.on('restock-config-updated', (updatedCfg: RestockConfig) => {
      if (updatedCfg && typeof updatedCfg === 'object') setRestockConfig(updatedCfg);
    });

    socket.on('critical-stock-alert', (payload: { threshold: number; triggered: RestockNotification[]; notifications: RestockNotification[] }) => {
      if (Array.isArray(payload?.notifications)) {
        setRestockNotifications(payload.notifications);
      }
      if (Array.isArray(payload?.triggered) && payload.triggered.length > 0) {
        const first = payload.triggered[0];
        showToast(
          payload.triggered.length === 1
            ? `Alerte stock critique : ${first.productName} (${first.currentStock} u. restantes)`
            : `Alerte stock critique : ${payload.triggered.length} références sous le seuil de ${payload.threshold} u.`
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser, showToast]);

  // Keep selectedOrder synced when status updates
  useEffect(() => {
    if (selectedOrder) {
      const fresh = orders.find(o => o.id === selectedOrder.id);
      if (fresh && fresh !== selectedOrder) setSelectedOrder(fresh);
    }
  }, [orders, selectedOrder]);

  useEffect(() => {
    if (!selectedOrder) return;
    if (selectedOrder.paymentMethod === 'store_cash') {
      setPickupPaymentChoice('store_cash');
    } else {
      setPickupPaymentChoice('store_card');
    }
  }, [selectedOrder?.id, selectedOrder?.paymentMethod]);

  const handleValidateClickCollectPickup = async () => {
    if (!selectedOrder || isValidatingPickup) return;
    setIsValidatingPickup(true);
    try {
      const actualPayment = selectedOrder.paymentMethod === 'card' ? 'card' : pickupPaymentChoice;
      const updated = await validateClickCollectPickup(selectedOrder.id, actualPayment);
      if (updated) {
        setSelectedOrder(updated);
      }
    } finally {
      setIsValidatingPickup(false);
    }
  };

  const handleRefreshOrders = async () => {
    if (isRefreshingOrders) return;
    setIsRefreshingOrders(true);
    try {
      await refreshOrders();
      showToast('Liste des commandes actualisée.');
    } finally {
      setIsRefreshingOrders(false);
    }
  };

  const handleUpdateRestockConfig = async (patch: Partial<RestockConfig>) => {
    try {
      const res = await authFetch('/api/admin/restock/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch)
      });
      const data = await res.json();
      if (data.success && data.config) {
        setRestockConfig(data.config);
        if (Array.isArray(data.notifications)) setRestockNotifications(data.notifications);
        showToast(`Seuil critique mis à jour (≤ ${data.config.criticalThreshold} u.).`);
      } else {
        showToast(data.error || 'Impossible de mettre à jour les paramètres.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleAcknowledgeAllStockNotifs = async () => {
    try {
      const res = await authFetch('/api/admin/restock/acknowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true })
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.notifications)) {
        setRestockNotifications(data.notifications);
      }
    } catch {
      // ignore
    }
  };

  // Only show confirmed Stripe-paid online card orders; in-store payments are always visible
  const adminVisibleOrders = useMemo(
    () =>
      orders.filter(o => {
        if (o.paymentMethod === 'store_card' || o.paymentMethod === 'store_cash' || o.paymentMethod === 'cod') {
          return true;
        }
        if (o.paymentMethod === 'card') {
          return (
            o.paymentStatus === 'paid' &&
            typeof o.stripePaymentIntentId === 'string' &&
            /^pi_[A-Za-z0-9_]+$/.test(o.stripePaymentIntentId.trim())
          );
        }
        return o.paymentStatus === 'paid';
      }),
    [orders]
  );

  // Derived metrics
  const totalRevenue = useMemo(() => adminVisibleOrders.reduce((acc, o) => acc + o.totalAmount, 0), [adminVisibleOrders]);
  const avgOrderValue = useMemo(
    () => (adminVisibleOrders.length > 0 ? totalRevenue / adminVisibleOrders.length : 0),
    [adminVisibleOrders, totalRevenue]
  );
  const pendingOrdersCount = useMemo(
    () => adminVisibleOrders.filter(o => o.status === 'En préparation').length,
    [adminVisibleOrders]
  );
  const criticalThreshold = restockConfig.criticalThreshold || 5;
  const lowStockProducts = useMemo(
    () => [...products].filter(p => p.stock <= criticalThreshold).sort((a, b) => a.stock - b.stock),
    [products, criticalThreshold]
  );
  const unreadCriticalNotifsCount = useMemo(
    () => restockNotifications.filter(n => !n.acknowledged).length,
    [restockNotifications]
  );
  const restockWatchCount = useMemo(() => products.filter(p => p.stock <= Math.max(criticalThreshold, 15)).length, [products, criticalThreshold]);
  const confirmedApptsCount = useMemo(() => appointments.filter(a => a.status === 'Confirmé').length, [appointments]);
  const pendingExpressCount = useMemo(
    () => expressRequests.filter(r => r.status === 'Reçue' || r.status === 'En préparation').length,
    [expressRequests]
  );
  const unreadContactCount = useMemo(() => contactMessages.filter(m => m.status === 'Nouveau').length, [contactMessages]);
  const unreadChatCount = useMemo(() => chatSessions.reduce((sum, s) => sum + (Number(s.unreadByAdmin) || 0), 0), [chatSessions]);
  const unreadMessagesCount = unreadContactCount + unreadChatCount;

  // Filtered lists
  const filteredInventory = useMemo(() => {
    return products.filter(p => {
      const invQ = inventorySearch.trim().toLowerCase();
      const matchSearch =
        !invQ ||
        p.name.toLowerCase().includes(invQ) ||
        p.brand.toLowerCase().includes(invQ) ||
        p.ean.toLowerCase().includes(invQ) ||
        (Array.isArray(p.variants) &&
          p.variants.some(
            v =>
              String(v.ean || '').toLowerCase().includes(invQ) ||
              String(v.sku || '').toLowerCase().includes(invQ)
          ));
      const matchCat = inventoryCategory === 'Tous' || p.category === inventoryCategory;
      const matchStock =
        inventoryStockFilter === 'all'
          ? true
          : inventoryStockFilter === 'low'
            ? p.stock > 0 && p.stock <= criticalThreshold
            : p.stock === 0;
      return matchSearch && matchCat && matchStock;
    });
  }, [products, inventorySearch, inventoryCategory, inventoryStockFilter, criticalThreshold]);

  const filteredOrders = useMemo(() => {
    return adminVisibleOrders.filter(o => {
      const q = orderSearch.toLowerCase();
      const matchSearch =
        !orderSearch ||
        (o.id || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.fullName || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.email || '').toLowerCase().includes(q);
      const matchStatus =
        orderStatusFilter === 'Toutes'
          ? true
          : orderStatusFilter === 'SAV'
            ? Boolean(o.returnRequest)
            : o.status === orderStatusFilter;
      const matchPayment =
        orderPaymentFilter === 'all'
          ? true
          : orderPaymentFilter === 'pending_pickup'
            ? o.carrier === 'click_and_collect' && !isOrderInvoiceReady(o)
            : orderPaymentFilter === 'store_card'
              ? o.paymentMethod === 'store_card' || o.paymentMethod === 'cod'
              : o.paymentMethod === orderPaymentFilter;
      return matchSearch && matchStatus && matchPayment;
    });
  }, [adminVisibleOrders, orderSearch, orderStatusFilter, orderPaymentFilter]);

  const pendingPickupValidationCount = useMemo(
    () => adminVisibleOrders.filter(o => o.carrier === 'click_and_collect' && !isOrderInvoiceReady(o)).length,
    [adminVisibleOrders]
  );

  const filteredUsers = useMemo(() => {
    return adminUsers.filter(u => {
      const matchSearch =
        !userSearch ||
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase());
      const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      return matchSearch && matchRole;
    });
  }, [adminUsers, userSearch, userRoleFilter]);

  const activeMessage = useMemo(
    () => contactMessages.find(m => m.id === selectedMessageId) || contactMessages[0] || null,
    [contactMessages, selectedMessageId]
  );

  const activeChatSession = useMemo(
    () => chatSessions.find(s => s.id === selectedChatId) || chatSessions[0] || null,
    [chatSessions, selectedChatId]
  );

  // Unauthenticated / Non-admin Gate
  if (currentUser?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-8 text-center space-y-5 shadow-xs">
          <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-md shadow-blue-900/15 ring-1 ring-blue-700/20 mx-auto bg-blue-700">
            <img
              src="/logo-myrlan.jpg"
              alt="Logo Myrlan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-blue-700">Myrlan Parapharmacie Pro</span>
            <h1 className="text-xl font-bold text-slate-900">Espace Administrateur</h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              L’accès au back-office est réservé aux administrateurs et gestionnaires authentifiés.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              onClick={() => setIsAccountOpen(true)}
              className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" /> Se connecter avec un compte Admin
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl transition-colors"
            >
              Retourner à la boutique
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Server Action Helpers
  const uploadImageToServer = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await authFetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success && data.url) {
        showToast('Image enregistrée sur le serveur.');
        return data.url;
      }
      showToast(data.error || "Erreur lors de l'envoi.");
    } catch {
      showToast("Erreur de connexion au serveur.");
    }
    return null;
  };

  const handleCreateProductPayload = async (payload: ProductFormPayload): Promise<boolean> => {
    const ok = await addProduct(payload);
    if (ok) {
      setIsAddProductOpen(false);
      setActiveTab('inventory');
    }
    return ok;
  };

  const handleSaveEditProductPayload = async (payload: ProductFormPayload): Promise<boolean> => {
    if (!editingProduct) return false;
    const ok = await updateProduct(editingProduct.id, payload);
    if (ok) setEditingProduct(null);
    return ok;
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/promos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPromo)
      });
      const data = await res.json();
      if (data.success) {
        setNewPromo({ code: '', discountPercent: 15, minOrder: 0, description: '' });
        showToast(`Code promo ${data.promo.code} créé.`);
      } else {
        showToast(data.error || 'Erreur création code promo.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleTogglePromo = async (id: string, active: boolean) => {
    await authFetch(`/api/promos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active })
    });
  };

  const handleDeletePromo = async (id: string) => {
    await authFetch(`/api/promos/${id}`, { method: 'DELETE' });
    showToast('Code promo supprimé.');
  };

  const handleMarkMessageRead = async (id: string) => {
    try {
      const res = await authFetch(`/api/contact/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Traité' })
      });
      const data = await res.json();
      if (data.success) {
        setContactMessages(prev => prev.map(m => m.id === id ? data.contactMessage : m));
        showToast('Demande marquée comme traitée.');
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const handleSelectChatSession = async (session: ChatSession) => {
    setSelectedChatId(session.id);
    if (session.unreadByAdmin > 0) {
      try {
        const res = await authFetch(`/api/admin/chat/${encodeURIComponent(session.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ markRead: true })
        });
        const data = await res.json();
        if (data.success && data.session) {
          setChatSessions(prev => prev.map(s => s.id === session.id ? data.session : s));
        }
      } catch {
        // ignore
      }
    }
  };

  const handleSendChatReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatSession || !chatReplyInput.trim() || isSendingChatReply) return;
    setIsSendingChatReply(true);
    try {
      const res = await authFetch(`/api/admin/chat/${encodeURIComponent(activeChatSession.id)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chatReplyInput.trim() })
      });
      const data = await res.json();
      if (data.success && data.session) {
        setChatReplyInput('');
        setChatSessions(prev => [data.session, ...prev.filter(s => s.id !== data.session.id)]);
        showToast('Réponse envoyée au client en direct.');
      } else {
        showToast(data.error || 'Erreur lors de l’envoi de la réponse.');
      }
    } catch {
      showToast('Erreur réseau.');
    } finally {
      setIsSendingChatReply(false);
    }
  };

  const handleToggleChatStatus = async (session: ChatSession) => {
    const nextStatus = session.status === 'Ouvert' ? 'Résolu' : 'Ouvert';
    try {
      const res = await authFetch(`/api/admin/chat/${encodeURIComponent(session.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, markRead: true })
      });
      const data = await res.json();
      if (data.success && data.session) {
        setChatSessions(prev => prev.map(s => s.id === session.id ? data.session : s));
        showToast(`Conversation marquée : ${nextStatus}`);
      }
    } catch {
      showToast('Erreur réseau.');
    }
  };

  const navGroups: { title: string; items: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] }[] = [
    {
      title: 'Pilotage',
      items: [
        { id: 'overview', label: 'Vue d’ensemble', icon: <LayoutDashboard className="w-4 h-4" /> }
      ]
    },
    {
      title: 'Activité Boutique',
      items: [
        { id: 'orders', label: 'Commandes', icon: <Package className="w-4 h-4" />, badge: pendingOrdersCount, badgeColor: 'bg-blue-100 text-blue-800' },
        { id: 'express', label: 'C&C Express Photo', icon: <Camera className="w-4 h-4" />, badge: pendingExpressCount, badgeColor: 'bg-emerald-100 text-emerald-800' },
        { id: 'appointments', label: 'Rendez-vous', icon: <Calendar className="w-4 h-4" />, badge: confirmedApptsCount, badgeColor: 'bg-blue-100 text-blue-800' },
        { id: 'messages', label: 'Messages Clients', icon: <Mail className="w-4 h-4" />, badge: unreadMessagesCount, badgeColor: 'bg-rose-100 text-rose-700' }
      ]
    },
    {
      title: 'Catalogue & Offres',
      items: [
        { id: 'stock_levels', label: 'Niveaux de stock', icon: <BarChart3 className="w-4 h-4" />, badge: restockWatchCount, badgeColor: 'bg-amber-100 text-amber-800' },
        { id: 'inventory', label: 'Catalogue & Stocks', icon: <ShoppingBag className="w-4 h-4" />, badge: lowStockProducts.length, badgeColor: 'bg-rose-100 text-rose-700' },
        { id: 'shipping', label: 'Livraison & Paiements', icon: <Truck className="w-4 h-4" /> },
        { id: 'promos', label: 'Codes Promo', icon: <Tag className="w-4 h-4" /> }
      ]
    },
    {
      title: 'Annuaire & CRM',
      items: [
        { id: 'users', label: 'Clients & Comptes', icon: <Users className="w-4 h-4" /> },
        { id: 'reviews', label: 'Avis & Google Maps', icon: <Star className="w-4 h-4" /> },
        { id: 'crm', label: 'CRM & Newsletter', icon: <Megaphone className="w-4 h-4" /> }
      ]
    },
    {
      title: 'Design & Webmaster',
      items: [
        { id: 'design', label: 'Design & Hero', icon: <Palette className="w-4 h-4" /> },
        { id: 'blog_editor', label: 'Blog & Histoire', icon: <BookOpen className="w-4 h-4" /> },
        { id: 'menu_editor', label: 'Menu & Catégories', icon: <Menu className="w-4 h-4" /> },
        { id: 'visual_pages', label: 'Éditeur de Pages', icon: <Layout className="w-4 h-4" /> },
        { id: 'email_templates', label: 'Templates Emails', icon: <MailCheck className="w-4 h-4" /> },
        { id: 'webmaster', label: 'Sitemap & SEO', icon: <Globe className="w-4 h-4" /> },
        { id: 'security', label: 'Sécurité & Pare-feu', icon: <ShieldAlert className="w-4 h-4" /> }
      ]
    }
  ];

  const sectionTitleMap: Record<AdminTab, string> = {
    overview: 'Vue d’ensemble',
    orders: 'Commandes & Expéditions',
    express: 'Click & Collect Express (Photo / Liste)',
    appointments: 'Rendez-vous & Conseils Parapharmacie',
    stock_levels: 'Niveaux de stock & Réapprovisionnement',
    inventory: 'Catalogue & Stocks',
    shipping: 'Livraison, Moyens de Paiement & Click & Collect',
    promos: 'Codes Promo & Remises',
    users: 'Clients & Comptes',
    reviews: 'Avis Clients Produits & Google Maps',
    messages: 'Messages Clients',
    crm: 'CRM, Newsletter & Parrainage',
    design: 'Design & Modèles Hero',
    blog_editor: 'Blog, Conseils & Histoire de l’entreprise',
    menu_editor: 'Personnalisation du Menu Principal',
    visual_pages: 'Éditeur Visuel de Pages',
    email_templates: 'Templates Emails & Notifications',
    webmaster: 'Outils Webmaster & SEO',
    security: 'Sécurité, Pare-feu & Anti-Phishing'
  };

  const statusBadgeClass = (status: string) => {
    if (status === 'Livré' || status === 'Traité') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'En préparation' || status === 'En attente' || status === 'Nouveau') {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg overflow-hidden bg-blue-700 ring-1 ring-blue-500/40 shrink-0">
            <img
              src="/logo-myrlan.jpg"
              alt="Logo Myrlan"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-tight">Myrlan Pro</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Back-Office Parapharmacie</div>
          </div>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map(group => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              {group.title}
            </div>
            {group.items.map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-700 text-slate-200'}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Footer / Pharmacist Profile & Exit */}
      <div className="p-3 border-t border-slate-800 space-y-2 shrink-0">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-800/60">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
            {currentUser.name.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{currentUser.name}</div>
            <div className="text-[10px] text-slate-400 truncate">{currentUser.email}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => navigate('/')}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Store className="w-3.5 h-3.5" /> Boutique
          </button>
          <button
            onClick={logoutUser}
            className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Quitter
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            downloadSiteFeaturesPdf();
            showToast('Fiche PDF des fonctionnalités téléchargée.');
          }}
          className="w-full px-2.5 py-2 rounded-lg bg-slate-800/80 hover:bg-blue-900/60 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-blue-300" /> Télécharger Fiche PDF
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileSidebarOpen(false)} />
          <div className="relative w-64 max-w-full h-full z-10">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="hidden sm:inline font-medium text-slate-400 shrink-0">Espace Administrateur</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-slate-300 shrink-0" />
              <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">{sectionTitleMap[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Automatic Critical Stock Notification Center Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsStockNotifOpen(prev => !prev)}
                aria-expanded={isStockNotifOpen}
                aria-label="Notifications de stock critique"
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  lowStockProducts.length > 0
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bell className={`w-3.5 h-3.5 ${lowStockProducts.length > 0 ? 'text-amber-700' : 'text-slate-500'}`} />
                <span className="hidden md:inline">Alertes stock</span>
                <span className={`font-mono font-bold ${lowStockProducts.length > 0 ? 'text-rose-700' : 'text-slate-500'}`}>
                  {lowStockProducts.length}
                </span>
              </button>

              {isStockNotifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsStockNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-[360px] sm:w-[420px] max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          Notifications Stock Critique (≤ {criticalThreshold} u.)
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {lowStockProducts.length} produit(s) en alerte · {unreadCriticalNotifsCount} non lue(s)
                        </div>
                      </div>
                      {unreadCriticalNotifsCount > 0 && (
                        <button
                          type="button"
                          onClick={handleAcknowledgeAllStockNotifs}
                          className="text-[11px] font-semibold text-blue-700 hover:underline whitespace-nowrap"
                        >
                          Tout marquer lu
                        </button>
                      )}
                    </div>

                    {/* Quick Critical Threshold Selector */}
                    <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-500 font-medium">Seuil critique :</span>
                      <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md">
                        {[5, 10, 15, 20].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleUpdateRestockConfig({ criticalThreshold: val })}
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums transition-colors ${
                              criticalThreshold === val
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            ≤ {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Critical Products List */}
                    <div className="max-h-72 overflow-y-auto overscroll-contain divide-y divide-slate-100">
                      {lowStockProducts.length === 0 ? (
                        <div className="p-6 text-center space-y-1.5">
                          <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto" />
                          <div className="text-xs font-semibold text-slate-800">
                            Aucun produit sous le seuil de {criticalThreshold} unités
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Vous serez alerté automatiquement dès qu’une commande fait passer un stock sous ce seuil.
                          </div>
                        </div>
                      ) : (
                        lowStockProducts.map(p => (
                          <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 truncate">{p.name}</div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                <span>{p.brand}</span>
                                <span aria-hidden="true"> · </span>
                                <span className={`font-mono font-bold ${p.stock === 0 ? 'text-rose-700' : 'text-amber-700'}`}>
                                  {p.stock === 0 ? 'Rupture (0 u.)' : `${p.stock} u. restantes`}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setIsStockNotifOpen(false);
                                setRestockModalProducts([p]);
                              }}
                              className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-blue-50 hover:border-blue-300 text-blue-700 text-[11px] font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                            >
                              <Mail className="w-3 h-3" /> Mail
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Panel Footer */}
                    <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsStockNotifOpen(false);
                          setActiveTab('stock_levels');
                        }}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Voir niveaux de stock →
                      </button>
                      {lowStockProducts.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsStockNotifOpen(false);
                            setRestockModalProducts(lowStockProducts);
                          }}
                          className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Générer mail groupé ({lowStockProducts.length})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                downloadSiteFeaturesPdf();
                showToast('Fiche PDF des fonctionnalités téléchargée.');
              }}
              title="Télécharger la documentation complète des fonctionnalités du site en PDF"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-blue-700" />
              <span>Fiche PDF</span>
            </button>
            <button
              onClick={() => navigate('/')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <span>Voir le site</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
            <button
              onClick={() => setIsAddProductOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Nouveau produit</span>
              <span className="sm:hidden">Produit</span>
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 min-w-0 p-3 sm:p-8 max-w-7xl w-full mx-auto space-y-6">

          {/* ========================================================== */}
          {/* VIEW 1: OVERVIEW                                           */}
          {/* ========================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Automatic Critical Stock Notification Banner */}
              {lowStockProducts.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-slate-900">
                          Notification automatique : {lowStockProducts.length} produit(s) en seuil critique (≤ {criticalThreshold} u.)
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Générez un bon de réapprovisionnement pré-rempli à destination de {restockConfig.supplierName} ({restockConfig.supplierEmail}).
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setRestockModalProducts(lowStockProducts)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Générer un mail de réapprovisionnement</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('stock_levels')}
                        className="px-3 py-2 bg-white border border-amber-300 hover:bg-amber-100/60 text-amber-950 text-xs font-semibold rounded-lg whitespace-nowrap"
                      >
                        Gérer les stocks
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-amber-200/80 pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 tabular-nums">
                    {lowStockProducts.slice(0, 6).map(p => (
                      <div
                        key={p.id}
                        className="bg-white border border-amber-200/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.brand} · <span className={`font-mono font-bold ${p.stock === 0 ? 'text-rose-700' : 'text-amber-700'}`}>{p.stock} u.</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRestockModalProducts([p])}
                          className="text-[11px] font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
                        >
                          Mail
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4 KPI Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Chiffre d’affaires</span>
                    <Euro className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">{totalRevenue.toFixed(2)} €</div>
                  <div className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Panier moyen : {avgOrderValue.toFixed(2)} €
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Commandes</span>
                    <Package className="w-4 h-4 text-sky-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">{orders.length}</div>
                  <div className="text-[11px] text-slate-600 font-medium">
                    <span className={pendingOrdersCount > 0 ? 'text-amber-700 font-semibold' : ''}>
                      {pendingOrdersCount} en préparation
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Alertes Stock (≤ {criticalThreshold} u.)</span>
                    <AlertTriangle className={`w-4 h-4 ${lowStockProducts.length > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">{lowStockProducts.length}</div>
                  <div className="text-[11px] text-slate-500">Sur {products.length} références actives</div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                    <span>Rendez-vous &amp; Messages</span>
                    <Calendar className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">{confirmedApptsCount + unreadMessagesCount}</div>
                  <div className="text-[11px] text-slate-500">
                    {confirmedApptsCount} RDV confirmé(s) • {unreadMessagesCount} message(s)
                  </div>
                </div>
              </div>

              {/* Recharts Analytics: Daily Sales & Loyalty Program Trends */}
              <AdminAnalyticsCharts orders={orders} adminUsers={adminUsers} />

              {/* Split Workspace: Recent Orders + Priority Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Recent Orders Table */}
                <div className="lg:col-span-8 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
                    <h2 className="font-bold text-sm text-slate-900">Dernières commandes</h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={handleRefreshOrders}
                        disabled={isRefreshingOrders}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700 disabled:opacity-50"
                        title="Actualiser les commandes"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
                        <span>Actualiser</span>
                      </button>
                      <button
                        onClick={() => setActiveTab('orders')}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Tout voir →
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                        <tr>
                          <th className="py-2.5 px-4">Réf.</th>
                          <th className="py-2.5 px-4">Client</th>
                          <th className="py-2.5 px-4">Date</th>
                          <th className="py-2.5 px-4 text-right">Total</th>
                          <th className="py-2.5 px-4">Statut</th>
                          <th className="py-2.5 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.slice(0, 6).map(o => (
                          <tr key={o.id} className="hover:bg-slate-50/80">
                            <td className="py-2.5 px-4 font-mono font-bold text-slate-900">{o.id}</td>
                            <td className="py-2.5 px-4 text-slate-700 truncate max-w-[160px]">{o.shippingAddress?.fullName || 'Client'}</td>
                            <td className="py-2.5 px-4 text-slate-500">{o.date}</td>
                            <td className="py-2.5 px-4 text-right font-bold text-slate-900">{(Number(o.totalAmount) || 0).toFixed(2)} €</td>
                            <td className="py-2.5 px-4">
                              <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(o.status)}`}>
                                {o.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                onClick={() => { setSelectedOrder(o); setActiveTab('orders'); }}
                                className="text-blue-700 hover:underline font-semibold"
                              >
                                Gérer
                              </button>
                            </td>
                          </tr>
                        ))}
                        {orders.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400">Aucune commande enregistrée.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Priority Alerts Column */}
                <div className="lg:col-span-4 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-bold text-sm text-slate-900">Actions prioritaires</h2>
                    <button
                      onClick={() => setActiveTab('stock_levels')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Niveaux de stock →
                    </button>
                  </div>
                  <div className="p-4 space-y-3 flex-1">
                    {lowStockProducts.length === 0 && unreadMessagesCount === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500 space-y-2">
                        <CheckCircle className="w-6 h-6 text-emerald-600 mx-auto" />
                        <p>Aucune alerte critique en attente.</p>
                      </div>
                    ) : (
                      <>
                        {lowStockProducts.slice(0, 4).map(p => (
                          <div key={p.id} className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 truncate">{p.name}</div>
                              <div className="text-[11px] text-amber-800 font-medium tabular-nums">Stock restant : {p.stock} u.</div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => setRestockModalProducts([p])}
                                className="px-2 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-semibold rounded inline-flex items-center gap-1"
                                title="Générer un mail de réapprovisionnement"
                              >
                                <Mail className="w-3 h-3 text-blue-700" /> Mail
                              </button>
                              <button
                                onClick={() => updateProductStock(p.id, p.stock + 10)}
                                className="px-2.5 py-1 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-[11px] font-bold rounded"
                              >
                                +10
                              </button>
                            </div>
                          </div>
                        ))}

                        {unreadChatCount > 0 && (
                          <button
                            onClick={() => { setMessagesSubTab('chat'); setActiveTab('messages'); }}
                            className="w-full p-3 rounded-lg border border-blue-200 bg-blue-50/70 text-left flex items-center justify-between hover:bg-blue-100/70 transition-colors"
                          >
                            <div>
                              <div className="text-xs font-bold text-blue-950">{unreadChatCount} message(s) Tchat en direct</div>
                              <div className="text-[11px] text-blue-700">Répondre au client maintenant</div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-blue-600" />
                          </button>
                        )}

                        {unreadContactCount > 0 && (
                          <button
                            onClick={() => { setMessagesSubTab('contact'); setActiveTab('messages'); }}
                            className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 text-left flex items-center justify-between hover:bg-slate-100 transition-colors"
                          >
                            <div>
                              <div className="text-xs font-bold text-slate-900">{unreadContactCount} demande(s) formulaire contact</div>
                              <div className="text-[11px] text-slate-600">Ouvrir la messagerie</div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-500" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 2: ORDERS & INSPECTOR DRAWER                          */}
          {/* ========================================================== */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {/* Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {['Toutes', 'En préparation', 'Expédié', 'En cours de livraison', 'Livré', 'SAV'].map(st => (
                      <button
                        key={st}
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          orderStatusFilter === st
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Rechercher ID, client, email..."
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshOrders}
                      disabled={isRefreshingOrders}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                      title="Actualiser les commandes depuis le serveur"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingOrders ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">Actualiser</span>
                    </button>
                  </div>
                </div>

                {/* Payment Method & Click & Collect Validation Filter */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">Paiement :</span>
                    {[
                      { id: 'all' as const, label: 'Tous paiements' },
                      { id: 'card' as const, label: 'CB en ligne' },
                      { id: 'store_card' as const, label: 'CB au magasin' },
                      { id: 'store_cash' as const, label: 'Espèces magasin' },
                      {
                        id: 'pending_pickup' as const,
                        label: `Retraits C&C à valider (${pendingPickupValidationCount})`
                      }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOrderPaymentFilter(opt.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          orderPaymentFilter === opt.id
                            ? opt.id === 'pending_pickup'
                              ? 'bg-amber-600 text-white'
                              : 'bg-blue-700 text-white'
                            : opt.id === 'pending_pickup' && pendingPickupValidationCount > 0
                              ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                              : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                    {filteredOrders.length} / {orders.length} commande(s)
                  </span>
                </div>
              </div>

              {/* Orders Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-3 px-4">Commande</th>
                        <th className="py-3 px-4">Client</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Livraison</th>
                        <th className="py-3 px-4">Paiement &amp; Facture</th>
                        <th className="py-3 px-4 text-right">Montant</th>
                        <th className="py-3 px-4">Statut</th>
                        <th className="py-3 px-4 text-right">Détails</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map(o => {
                        const invoiceReady = isOrderInvoiceReady(o);
                        return (
                          <tr
                            key={o.id}
                            onClick={() => setSelectedOrder(o)}
                            className={`hover:bg-slate-50 cursor-pointer ${selectedOrder?.id === o.id ? 'bg-blue-50/40' : ''}`}
                          >
                            <td className="py-3 px-4">
                              <div className="font-mono font-bold text-slate-900">{o.id}</div>
                              {o.returnRequest && (
                                <span className="text-[10px] font-bold text-amber-700">SAV demandé</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-800">{o.shippingAddress?.fullName || 'Client'}</div>
                              <div className="text-[11px] text-slate-400">{o.shippingAddress?.email || ''}</div>
                            </td>
                            <td className="py-3 px-4 text-slate-500">{o.date}</td>
                            <td className="py-3 px-4">
                              <div className="uppercase font-medium text-slate-600">{o.carrier}</div>
                              {o.pickupSlot && (
                                <div className="text-[10px] font-bold text-emerald-700 mt-0.5">
                                  {formatPickupSlotSummary(o.pickupSlot)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-bold ${getPaymentMethodBadgeClass(o.paymentMethod)}`}>
                                {getPaymentMethodShortLabel(o.paymentMethod)}
                              </span>
                              <div className="mt-1">
                                {invoiceReady ? (
                                  <span className="text-[10px] font-semibold text-emerald-700">
                                    Facture {o.invoiceNumber || `FAC-${o.id}`}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold text-amber-700 inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> Retrait à valider
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-slate-900">{(Number(o.totalAmount) || 0).toFixed(2)} €</td>
                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 rounded border text-[11px] font-semibold ${statusBadgeClass(o.status)}`}>
                                {o.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold inline-flex items-center gap-1">
                                <Eye className="w-3 h-3" /> Inspecter
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400 space-y-2">
                            <div>Aucune commande ne correspond à ces critères.</div>
                            {(orderSearch || orderStatusFilter !== 'Toutes' || orderPaymentFilter !== 'all') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderSearch('');
                                  setOrderStatusFilter('Toutes');
                                  setOrderPaymentFilter('all');
                                }}
                                className="text-xs font-semibold text-blue-700 hover:underline"
                              >
                                Réinitialiser les filtres
                              </button>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 2B: STOCK LEVELS & REPLENISHMENT DASHBOARD            */}
          {/* ========================================================== */}
          {activeTab === 'stock_levels' && (
            <AdminStockDashboard
              products={products}
              updateProductStock={updateProductStock}
              onOpenInventory={() => setActiveTab('inventory')}
              showToast={showToast}
              restockConfig={restockConfig}
              restockEmails={restockEmails}
              onUpdateRestockConfig={handleUpdateRestockConfig}
              onOpenRestockEmail={(targetProducts) => setRestockModalProducts(targetProducts)}
            />
          )}

          {/* ========================================================== */}
          {/* VIEW 3: INVENTORY & CATALOG                                */}
          {/* ========================================================== */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Nom, marque ou EAN..."
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <select
                    value={inventoryCategory}
                    onChange={(e) => setInventoryCategory(e.target.value)}
                    className="w-full sm:w-auto px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white font-medium"
                  >
                    {['Tous', ...Array.from(new Set([...catalogCategories.map(c => c.name), ...CATEGORIES.filter(c => c !== 'Tous')]))].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-400 mr-1" />
                  {[
                    { id: 'all', label: 'Tous' },
                    { id: 'low', label: `Stock critique (≤${criticalThreshold})` },
                    { id: 'out', label: 'Rupture' }
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setInventoryStockFilter(f.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        inventoryStockFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-3 px-4">Produit / EAN</th>
                        <th className="py-3 px-4">Marque</th>
                        <th className="py-3 px-4">Catégorie</th>
                        <th className="py-3 px-4 text-right">Prix TTC</th>
                        <th className="py-3 px-4">Stock</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredInventory.map(p => (
                        <tr key={p.id} className="hover:bg-slate-50/80">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-3">
                              <img src={p.image} alt={p.name} referrerPolicy="no-referrer" className="w-9 h-9 rounded-lg object-contain bg-white p-0.5 border border-slate-200 shrink-0" />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 truncate max-w-[240px] flex items-center gap-1.5">
                                  <span className="truncate">{p.name}</span>
                                  {p.noIndex && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                                      noindex
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-slate-400 truncate max-w-[260px]">
                                  {p.ean} • {p.volume}{p.weightGrams ? ` • ${formatWeight(p.weightGrams)}` : ''}{p.slug ? ` • /produit/${p.slug}` : ''}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-slate-600">
                                  {p.colorHex && (
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                                      style={{ backgroundColor: p.colorHex }}
                                      title={p.colorName}
                                    />
                                  )}
                                  <span className="truncate max-w-[220px]">
                                    {[p.variety, p.model, p.colorName].filter(Boolean).join(' · ') || 'Standard'}
                                  </span>
                                  {Array.isArray(p.variants) && p.variants.length > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-bold text-[9px] shrink-0">
                                      {p.variants.length} déclinaison{p.variants.length > 1 ? 's' : ''}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-600 font-medium">{p.brand}</td>
                          <td className="py-2.5 px-4 text-slate-600">{p.category}</td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="font-bold text-slate-900">{p.price.toFixed(2)} €</div>
                            {p.oldPrice && <div className="text-[10px] text-slate-400 line-through">{p.oldPrice.toFixed(2)} €</div>}
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="inline-flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${p.stock === 0 ? 'bg-rose-600' : p.stock <= criticalThreshold ? 'bg-amber-500' : 'bg-emerald-600'}`} />
                              <span className="font-bold text-slate-800">{p.stock} u.</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              {p.stock <= criticalThreshold && (
                                <button
                                  onClick={() => setRestockModalProducts([p])}
                                  className="px-2 py-1 border border-rose-200 bg-rose-50 hover:bg-rose-100 rounded text-rose-700 font-bold inline-flex items-center gap-1 whitespace-nowrap"
                                  title="Générer un mail de réapprovisionnement"
                                >
                                  <Mail className="w-3 h-3" /> Réappro
                                </button>
                              )}
                              <button
                                onClick={() => updateProductStock(p.id, p.stock - 1)}
                                className="px-2 py-1 border border-slate-200 bg-white hover:bg-slate-100 rounded text-slate-700 font-bold"
                                title="Retirer 1"
                              >
                                -1
                              </button>
                              <button
                                onClick={() => updateProductStock(p.id, p.stock + 10)}
                                className="px-2 py-1 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded text-blue-800 font-bold"
                                title="Restocker +10"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => setEditingProduct(p)}
                                className="p-1.5 border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 rounded"
                                title="Modifier la fiche"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === p.id ? (
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    onClick={() => { deleteProduct(p.id); setConfirmDeleteId(null); }}
                                    className="px-2 py-1 bg-rose-600 text-white rounded font-bold text-[10px]"
                                  >
                                    Supprimer
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 bg-slate-200 text-slate-700 rounded font-bold text-[10px]"
                                  >
                                    Annuler
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmDeleteId(p.id)}
                                  className="p-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredInventory.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400">Aucun produit trouvé.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 3B: SHIPPING WEIGHT RATES & CARRIERS                  */}
          {/* ========================================================== */}
          {activeTab === 'shipping' && (
            <AdminShippingDashboard showToast={showToast} />
          )}

          {/* ========================================================== */}
          {/* VIEW 4: PROMO CODES                                        */}
          {/* ========================================================== */}
          {activeTab === 'promos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="font-bold text-sm text-slate-900">Codes Promotionnels ({promoCodes.length})</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Remise</th>
                        <th className="py-3 px-4">Min.</th>
                        <th className="py-3 px-4">Description</th>
                        <th className="py-3 px-4">État</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {promoCodes.map(promo => (
                        <tr key={promo.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold text-blue-900">{promo.code}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">-{promo.discountPercent}%</td>
                          <td className="py-3 px-4 text-slate-600">{promo.minOrder > 0 ? `${promo.minOrder} €` : '—'}</td>
                          <td className="py-3 px-4 text-slate-600">{promo.description}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${promo.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                              {promo.active ? 'Actif' : 'Inactif'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => handleTogglePromo(promo.id, !promo.active)}
                                className="px-2.5 py-1 border border-slate-200 bg-white hover:bg-slate-100 rounded text-[11px] font-semibold"
                              >
                                {promo.active ? 'Désactiver' : 'Activer'}
                              </button>
                              <button
                                onClick={() => handleDeletePromo(promo.id)}
                                className="p-1.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <form onSubmit={handleCreatePromo} className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <h3 className="font-bold text-sm text-slate-900">Nouveau code promo</h3>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    value={newPromo.code}
                    onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })}
                    placeholder="ex: HIVER15"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase font-bold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Remise (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      required
                      value={newPromo.discountPercent}
                      onChange={(e) => setNewPromo({ ...newPromo, discountPercent: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Minimum (€)</label>
                    <input
                      type="number"
                      min={0}
                      value={newPromo.minOrder}
                      onChange={(e) => setNewPromo({ ...newPromo, minOrder: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Libellé client</label>
                  <input
                    type="text"
                    value={newPromo.description}
                    onChange={(e) => setNewPromo({ ...newPromo, description: e.target.value })}
                    placeholder="ex: -15% sur votre commande"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
                <button type="submit" className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs rounded-lg">
                  Créer le code promo
                </button>
              </form>
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 6: USERS                                              */}
          {/* ========================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: `Tous (${adminUsers.length})` },
                    { id: 'customer', label: 'Clients' },
                    { id: 'admin', label: 'Administrateurs' }
                  ].map(r => (
                    <button
                      key={r.id}
                      onClick={() => setUserRoleFilter(r.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        userRoleFilter === r.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Rechercher un compte..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-3 px-4">Nom</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Rôle</th>
                        <th className="py-3 px-4">Inscription</th>
                        <th className="py-3 px-4 text-right">Commandes</th>
                        <th className="py-3 px-4 text-right">Total dépensé</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-semibold text-slate-900">{u.name}</td>
                          <td className="py-3 px-4 text-slate-600">{u.email}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${u.role === 'admin' ? 'bg-slate-900 text-white border-slate-900' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                              {u.role === 'admin' ? 'Administrateur' : 'Client'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500">{u.createdAt}</td>
                          <td className="py-3 px-4 text-right font-semibold">{u.ordersCount}</td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900">{u.totalSpent.toFixed(2)} €</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 7: MESSAGES & LIVE CHAT INBOX                         */}
          {/* ========================================================== */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              {/* Sub-tab Switcher: Live Chat vs Contact Form */}
              <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap gap-2">
                <button
                  onClick={() => setMessagesSubTab('chat')}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                    messagesSubTab === 'chat'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Tchat en direct ({chatSessions.length})</span>
                  {unreadChatCount > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${messagesSubTab === 'chat' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700'}`}>
                      {unreadChatCount} non lu(s)
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setMessagesSubTab('contact')}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                    messagesSubTab === 'contact'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>Formulaire Contact ({contactMessages.length})</span>
                  {unreadContactCount > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${messagesSubTab === 'contact' ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-700'}`}>
                      {unreadContactCount} nouveau(x)
                    </span>
                  )}
                </button>
              </div>

              {messagesSubTab === 'chat' ? (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[500px]">
                  {/* Left Chat Sessions List */}
                  <div className="lg:col-span-4 min-w-0 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100 max-h-[300px] lg:max-h-[560px] overflow-y-auto">
                    {chatSessions.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">
                        Aucune conversation tchat reçue pour le moment.
                      </div>
                    ) : (
                      chatSessions.map(sess => {
                        const lastMsg = sess.messages[sess.messages.length - 1];
                        return (
                          <button
                            key={sess.id}
                            onClick={() => handleSelectChatSession(sess)}
                            className={`w-full text-left p-4 hover:bg-slate-50 transition-colors space-y-1.5 ${
                              activeChatSession?.id === sess.id ? 'bg-blue-50/70' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                                {sess.unreadByAdmin > 0 && <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />}
                                <span className="truncate">{sess.visitorName}</span>
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono shrink-0">{sess.updatedAt}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                sess.status === 'Résolu'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}>
                                {sess.status}
                              </span>
                              {sess.unreadByAdmin > 0 && (
                                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold tabular-nums">
                                  {sess.unreadByAdmin} nouveau(x)
                                </span>
                              )}
                            </div>
                            {lastMsg && (
                              <div className="text-[11px] text-slate-500 line-clamp-1">
                                <strong>{lastMsg.sender === 'user' ? 'Client' : 'Parapharmacie'} :</strong> {lastMsg.text}
                              </div>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Right Live Chat Conversation Thread */}
                  <div className="lg:col-span-8 min-w-0 flex flex-col h-[520px] lg:h-[560px]">
                    {!activeChatSession ? (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-400 p-6 text-center">
                        Sélectionnez une conversation tchat à gauche pour lire les messages et répondre au client en direct.
                      </div>
                    ) : (
                      <>
                        {/* Thread Header */}
                        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 truncate">{activeChatSession.visitorName}</div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {activeChatSession.visitorEmail || 'Visiteur anonyme'} • Session <span className="font-mono">{activeChatSession.id}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleToggleChatStatus(activeChatSession)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                              activeChatSession.status === 'Résolu'
                                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                                : 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {activeChatSession.status === 'Résolu' ? 'Réouvrir la discussion' : 'Marquer comme résolu'}
                          </button>
                        </div>

                        {/* Thread Messages */}
                        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50/40">
                          {activeChatSession.messages.map(msg => (
                            <div
                              key={msg.id}
                              className={`flex ${msg.sender === 'pharmacist' ? 'justify-end' : 'justify-start'}`}
                            >
                              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                                msg.sender === 'pharmacist'
                                  ? 'bg-blue-700 text-white rounded-br-xs'
                                  : msg.sender === 'bot'
                                    ? 'bg-slate-100 text-slate-600 border border-slate-200 italic'
                                    : 'bg-white text-slate-900 border border-slate-200 shadow-xs rounded-bl-xs'
                              }`}>
                                <div className="text-[10px] font-bold opacity-80 mb-0.5">
                                  {msg.senderName || (msg.sender === 'user' ? activeChatSession.visitorName : 'Myrlan Parapharmacie')}
                                </div>
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                                <div className="text-[9px] text-right mt-1 opacity-70">{msg.timestamp}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Advisor Live Reply Input */}
                        <form onSubmit={handleSendChatReply} className="p-3 sm:p-4 border-t border-slate-200 bg-white flex gap-2 shrink-0">
                          <input
                            type="text"
                            value={chatReplyInput}
                            onChange={(e) => setChatReplyInput(e.target.value)}
                            placeholder="Répondre au client en direct..."
                            className="flex-1 min-w-0 px-3.5 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                          />
                          <button
                            type="submit"
                            disabled={isSendingChatReply || !chatReplyInput.trim()}
                            className="px-4 py-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Envoyer</span>
                          </button>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[460px]">
                  {/* Left Contact Message List */}
                  <div className="lg:col-span-5 min-w-0 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                    {contactMessages.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">Aucun message reçu via le formulaire de contact.</div>
                    ) : (
                      contactMessages.map(m => (
                        <button
                          key={m.id}
                          onClick={() => setSelectedMessageId(m.id)}
                          className={`w-full text-left p-4 hover:bg-slate-50 transition-colors space-y-1 ${
                            activeMessage?.id === m.id ? 'bg-blue-50/60' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-xs text-slate-900 truncate flex items-center gap-1.5">
                              {m.status === 'Nouveau' && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                              {m.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">{m.createdAt}</span>
                          </div>
                          <div className="text-xs font-semibold text-blue-800 truncate">{m.subject}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{m.message}</div>
                        </button>
                      ))
                    )}
                  </div>

                  {/* Right Contact Reading Pane */}
                  <div className="lg:col-span-7 min-w-0 p-6 flex flex-col justify-between">
                    {!activeMessage ? (
                      <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                        Sélectionnez un message pour le consulter.
                      </div>
                    ) : (
                      <div className="space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                          <div>
                            <span className={`px-2.5 py-0.5 rounded border text-[10px] font-bold ${statusBadgeClass(activeMessage.status)}`}>
                              {activeMessage.status}
                            </span>
                            <h3 className="text-lg font-bold text-slate-900 mt-2">{activeMessage.subject}</h3>
                            <div className="text-xs text-slate-500 mt-0.5">
                              De <strong>{activeMessage.name}</strong> ({activeMessage.email}{activeMessage.phone ? ` • ${activeMessage.phone}` : ''})
                            </div>
                          </div>
                          <span className="text-xs font-mono text-slate-400">{activeMessage.createdAt}</span>
                        </div>

                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {activeMessage.message}
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                          {activeMessage.status === 'Nouveau' && (
                            <button
                              onClick={() => handleMarkMessageRead(activeMessage.id)}
                              className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                            >
                              <CheckCircle className="w-3.5 h-3.5" /> Marquer comme traité
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================== */}
          {/* VIEW 8: DESIGN & HERO THEME SELECTOR                       */}
          {/* ========================================================== */}
          {activeTab === 'design' && (
            <AdminDesignDashboard
              showToast={showToast}
              onNavigateStore={() => navigate('/')}
            />
          )}

          {activeTab === 'menu_editor' && (
            <AdminMenuEditor showToast={showToast} />
          )}

          {activeTab === 'blog_editor' && (
            <AdminBlogEditor showToast={showToast} />
          )}

          {activeTab === 'visual_pages' && (
            <AdminVisualPageEditor
              customPages={customPages}
              onPagesChange={setCustomPages}
              onPreviewPage={(slug) => navigate(`/${slug}`)}
              showToast={showToast}
            />
          )}

          {/* ========================================================== */}
          {/* VIEW 9: EMAIL TEMPLATES & NOTIFICATIONS                    */}
          {/* ========================================================== */}
          {activeTab === 'email_templates' && (
            <AdminEmailTemplatesDashboard
              showToast={showToast}
              adminEmail={currentUser.email}
            />
          )}

          {/* ========================================================== */}
          {/* VIEW 9: WEBMASTER & SEO TOOLS                              */}
          {/* ========================================================== */}
          {activeTab === 'webmaster' && (
            <AdminWebmasterDashboard
              products={products}
              onEditProduct={(product) => setEditingProduct(product)}
              showToast={showToast}
            />
          )}

          {/* ========================================================== */}
          {/* VIEW 10: CLICK & COLLECT EXPRESS (PHOTO / LISTE)           */}
          {/* ========================================================== */}
          {activeTab === 'express' && (
            <AdminExpressClickCollectDashboard
              requests={expressRequests}
              onRequestsChange={setExpressRequests}
              showToast={showToast}
            />
          )}

          {/* ========================================================== */}
          {/* VIEW 10B: PHARMACY APPOINTMENTS                            */}
          {/* ========================================================== */}
          {activeTab === 'appointments' && (
            <AdminAppointmentsDashboard showToast={showToast} />
          )}

          {/* ========================================================== */}
          {activeTab === 'crm' && (
            <AdminCrmDashboard showToast={showToast} />
          )}

          {activeTab === 'reviews' && (
            <AdminReviewsDashboard showToast={showToast} />
          )}

          {/* ========================================================== */}
          {/* VIEW 11: SECURITY, FIREWALL & ANTI-PHISHING                */}
          {/* ========================================================== */}
          {activeTab === 'security' && (
            <AdminSecurityDashboard showToast={showToast} />
          )}

        </main>
      </div>

      {/* ================================================================== */}
      {/* SLIDE-OVER: ORDER INSPECTOR                                        */}
      {/* ================================================================== */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setSelectedOrder(null)} />
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Détail Commande</div>
                <h3 className="font-mono font-bold text-lg text-slate-900">{selectedOrder.id}</h3>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Click & Collect Pickup Validation & Deferred Invoice Block */}
              {selectedOrder.carrier === 'click_and_collect' && !isOrderInvoiceReady(selectedOrder) && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-amber-950">Retrait Click &amp; Collect en attente de validation</div>
                      <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                        La facture officielle n’est pas encore émise. Validez cette vente une fois le colis remis au client au comptoir de Draguignan.
                      </p>
                    </div>
                  </div>

                  {selectedOrder.paymentMethod === 'card' ? (
                    <div className="p-2.5 rounded-lg bg-white border border-amber-200 flex items-center gap-2 text-blue-900 font-semibold">
                      <CreditCard className="w-4 h-4 text-blue-700 shrink-0" />
                      <span>Déjà réglée par Carte bancaire en ligne — aucun encaissement au comptoir requis.</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-amber-950">
                        Confirmer le mode d’encaissement réel au magasin ({selectedOrder.totalAmount.toFixed(2)} €) :
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPickupPaymentChoice('store_card')}
                          className={`p-2.5 rounded-lg border text-left transition-colors flex items-center gap-2 ${
                            pickupPaymentChoice === 'store_card'
                              ? 'bg-emerald-700 text-white border-emerald-700 font-bold'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50 font-semibold'
                          }`}
                        >
                          <CreditCard className="w-4 h-4 shrink-0" />
                          <span>CB au magasin (TPE)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickupPaymentChoice('store_cash')}
                          className={`p-2.5 rounded-lg border text-left transition-colors flex items-center gap-2 ${
                            pickupPaymentChoice === 'store_cash'
                              ? 'bg-amber-700 text-white border-amber-700 font-bold'
                              : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50 font-semibold'
                          }`}
                        >
                          <Banknote className="w-4 h-4 shrink-0" />
                          <span>Espèces au magasin</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isValidatingPickup}
                    onClick={handleValidateClickCollectPickup}
                    className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {isValidatingPickup
                      ? 'Validation & génération facture...'
                      : selectedOrder.paymentMethod === 'card'
                        ? 'Confirmer le retrait client & Générer la facture'
                        : 'Valider encaissement + retrait & Générer la facture'}
                  </button>
                </div>
              )}

              {selectedOrder.carrier === 'click_and_collect' && isOrderInvoiceReady(selectedOrder) && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-emerald-950">
                  <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-bold">
                      Retrait &amp; vente validés — Facture {selectedOrder.invoiceNumber || `FAC-${selectedOrder.id}`} générée
                    </div>
                    {selectedOrder.pickupValidatedAt && (
                      <div className="text-[11px] text-emerald-800">
                        Validé le {selectedOrder.pickupValidatedAt}
                        {selectedOrder.pickupValidatedBy ? ` par ${selectedOrder.pickupValidatedBy}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Status Stepper */}
              <div className="space-y-2">
                <div className="font-bold text-slate-700">Statut d’expédition</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(['En préparation', 'Expédié', 'En cours de livraison', 'Livré', 'Annulée'] as const).map(st => (
                    <button
                      key={st}
                      onClick={() => updateOrderStatus(selectedOrder.id, st)}
                      className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        selectedOrder.status === st
                          ? st === 'Annulée'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Client & Address */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="font-bold text-slate-900 mb-1">Client &amp; Livraison</div>
                <div>{selectedOrder.shippingAddress.fullName}</div>
                <div className="text-slate-600">{selectedOrder.shippingAddress.email} • {selectedOrder.shippingAddress.phone}</div>
                <div className="text-slate-600">{selectedOrder.shippingAddress.address}, {selectedOrder.shippingAddress.postalCode} {selectedOrder.shippingAddress.city}</div>
                <div className="pt-1 text-slate-500">Transporteur : <strong className="uppercase">{selectedOrder.carrier}</strong> • Suivi : <span className="font-mono">{selectedOrder.trackingNumber}</span></div>
                <div className="pt-0.5 flex flex-wrap items-center gap-2">
                  <span className="text-slate-500">Paiement :</span>
                  <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${getPaymentMethodBadgeClass(selectedOrder.paymentMethod)}`}>
                    {getPaymentMethodLabel(selectedOrder.paymentMethod, selectedOrder.paymentStatus)}
                  </span>
                </div>
                {selectedOrder.pickupSlot && (
                  <div className="text-emerald-800 font-bold flex items-center gap-1.5 pt-0.5">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>Créneau Click &amp; Collect : {formatPickupSlotSummary(selectedOrder.pickupSlot)}</span>
                  </div>
                )}
                {(selectedOrder.totalWeightGrams !== undefined || selectedOrder.shippingFee !== undefined) && (
                  <div className="text-slate-600 tabular-nums">
                    {selectedOrder.totalWeightGrams ? (
                      <span>Poids colis : <strong className="font-mono text-slate-900">{formatWeight(selectedOrder.totalWeightGrams)}</strong></span>
                    ) : null}
                    {selectedOrder.totalWeightGrams && selectedOrder.shippingFee !== undefined ? ' • ' : ''}
                    {selectedOrder.shippingFee !== undefined ? (
                      <span>Frais de port : <strong className="text-slate-900">{selectedOrder.shippingFee === 0 ? 'Gratuit' : `${selectedOrder.shippingFee.toFixed(2)} €`}</strong></span>
                    ) : null}
                  </div>
                )}
              </div>

              {/* SAV Alert */}
              {selectedOrder.returnRequest && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1 text-amber-950">
                  <div className="font-bold">Demande SAV / Retour ({selectedOrder.returnRequest.status})</div>
                  <div><strong>Motif :</strong> {selectedOrder.returnRequest.reason}</div>
                  <div><strong>Détails :</strong> {selectedOrder.returnRequest.details}</div>
                </div>
              )}

              {/* Items */}
              <div className="space-y-2">
                <div className="font-bold text-slate-700">Articles ({selectedOrder.items.length})</div>
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 tabular-nums">
                  {selectedOrder.items.map((item, idx) => {
                    const unitPrice = getEffectiveProductPrice(item.product, item.selectedVariant);
                    const varLabel = formatVariantInlineLabel(item.product, item.selectedVariant);
                    const lineEan = getEffectiveProductEan(item.product, item.selectedVariant);
                    return (
                      <div key={idx} className="p-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">{item.product.name}</div>
                          {varLabel && (
                            <div className="text-[11px] text-slate-600 flex items-center gap-1.5 mt-0.5">
                              {item.selectedVariant?.colorHex && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                                  style={{ backgroundColor: item.selectedVariant.colorHex }}
                                />
                              )}
                              <span className="truncate">{varLabel}</span>
                            </div>
                          )}
                          <div className="text-[11px] text-slate-400">
                            Qté : {item.quantity} × {unitPrice.toFixed(2)} €
                            {lineEan ? <span className="font-mono ml-2">• EAN {lineEan}</span> : null}
                          </div>
                        </div>
                        <div className="font-bold text-slate-900 shrink-0">{(unitPrice * item.quantity).toFixed(2)} €</div>
                      </div>
                    );
                  })}
                  <div className="p-3 bg-slate-50 flex justify-between font-bold text-sm text-blue-900">
                    <span>Total TTC</span>
                    <span>{selectedOrder.totalAmount.toFixed(2)} €</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              {!isOrderInvoiceReady(selectedOrder) ? (
                <span className="text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  Facture disponible après validation retrait
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePdf(selectedOrder)}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Télécharger Facture PDF
                </button>
              )}
              <button
                onClick={() => navigate(`/commande-confirmee/${encodeURIComponent(selectedOrder.id)}`)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 ml-auto"
              >
                <Printer className="w-3.5 h-3.5" /> {isOrderInvoiceReady(selectedOrder) ? 'Aperçu Facture' : 'Bon de réservation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SLIDE-OVER: ADD / EDIT PRODUCT (MANDATORY + SEO)                   */}
      {/* ================================================================== */}
      <AdminProductFormModal
        isOpen={isAddProductOpen || Boolean(editingProduct)}
        mode={editingProduct ? 'edit' : 'create'}
        initialProduct={editingProduct}
        onClose={() => {
          setIsAddProductOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={editingProduct ? handleSaveEditProductPayload : handleCreateProductPayload}
        uploadImageToServer={uploadImageToServer}
      />

      {/* ================================================================== */}
      {/* MODAL: RESTOCK PROCUREMENT EMAIL GENERATOR                         */}
      {/* ================================================================== */}
      <RestockEmailModal
        isOpen={Boolean(restockModalProducts)}
        initialProducts={restockModalProducts || []}
        config={restockConfig}
        onClose={() => setRestockModalProducts(null)}
        onEmailSent={(record) => {
          setRestockEmails(prev => [record, ...prev]);
        }}
        showToast={showToast}
      />
    </div>
  );
};
