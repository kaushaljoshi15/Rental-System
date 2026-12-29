'use client'

import React, { createContext, useContext, useState } from 'react'

import { markNotificationAsRead } from "@/actions/notifications"
import { useHydrated } from "@/lib/use-hydrated"

export type Language = 'en' | 'hi' | 'gu'

export interface VendorState {
  kycStatus: string
  notifications: { id: string, title: string, message: string, isRead: boolean, createdAt: Date }[]
}

interface VendorContextProps {
  language: Language
  setLanguage: (lang: Language) => void
  t: (key: string) => string
  searchQuery: string
  setSearchQuery: (query: string) => void
  notifications: VendorState["notifications"]
  markNotificationRead: (id: string) => void
  unreadCount: number
  kycVerified: 'PENDING' | 'VERIFIED' | 'REJECTED'
}

const VendorContext = createContext<VendorContextProps | undefined>(undefined)

const translations: Record<Language, Record<string, string>> = {
  en: {
    dashboard: "Dashboard",
    mylistings: "My Products",
    addproduct: "Add Product",
    orders: "Orders",
    calendar: "Calendar",
    earnings: "Earnings",
    reviews: "Reviews",
    settings: "Settings",
    seller_hub: "Seller Hub",
    welcome_back: "Welcome back",
    total_revenue: "Total Revenue",
    active_rentals: "Active Rentals",
    pending_orders: "Pending Orders",
    avg_rating: "Avg Rating",
    quick_actions: "Quick Actions",
    recent_requests: "Recent Rental Requests",
    low_stock_alert: "Low Stock & Returns",
    all_orders: "All Orders",
    pending: "Pending",
    active: "Active",
    completed: "Completed",
    cancelled: "Cancelled",
    search_placeholder: "Search products, orders, or customers...",
    withdraw: "Withdraw",
    kyc_status: "KYC Status",
    verified: "Verified",
    gstin: "GSTIN",
    gst_summary: "GST Summary",
    availability: "Availability",
    reply: "Reply",
    save: "Save Changes",
  },
  hi: {
    dashboard: "डैशबोर्ड",
    mylistings: "मेरे उत्पाद",
    addproduct: "उत्पाद जोड़ें",
    orders: "ऑर्डर सूची",
    calendar: "कैलेंडर",
    earnings: "कमाई",
    reviews: "समीक्षाएं",
    settings: "सेटिंग्स",
    seller_hub: "विक्रेता हब",
    welcome_back: "स्वागत है",
    total_revenue: "कुल आय",
    active_rentals: "सक्रिय किराये",
    pending_orders: "लंबित ऑर्डर",
    avg_rating: "औसत रेटिंग",
    quick_actions: "त्वरित कार्रवाई",
    recent_requests: "हाल के अनुरोध",
    low_stock_alert: "कम स्टॉक और रिटर्न",
    all_orders: "सभी ऑर्डर",
    pending: "लंबित",
    active: "सक्रिय",
    completed: "पूरा किया गया",
    cancelled: "रद्द किया गया",
    search_placeholder: "उत्पाद, ऑर्डर या ग्राहकों को खोजें...",
    withdraw: "निकासी",
    kyc_status: "केवाईसी स्थिति",
    verified: "सत्यापित",
    gstin: "जीएसटी नंबर",
    gst_summary: "जीएसटी सारांश",
    availability: "उपलब्धता",
    reply: "उत्तर दें",
    save: "बदलाव सहेजें",
  },
  gu: {
    dashboard: "ડેશબોર્ડ",
    mylistings: "મારા ઉત્પાદનો",
    addproduct: "ઉમેરો ઉત્પાદન",
    orders: "ઓર્ડર સૂચિ",
    calendar: "કેલેન્ડર",
    earnings: "કમાણી",
    reviews: "સમીક્ષાઓ",
    settings: "સેટિંગ્સ",
    seller_hub: "વિક્રેતા હબ",
    welcome_back: "સ્વાગત છે",
    total_revenue: "કુલ આવક",
    active_rentals: "સક્રિય ભાડા",
    pending_orders: "બાકી ઓર્ડર્સ",
    avg_rating: "સરેરાશ રેટિંગ",
    quick_actions: "ઝડપી ક્રિયાઓ",
    recent_requests: "તાજેતરના ઓર્ડર",
    low_stock_alert: "ઓછો સ્ટોક અને રિટર્ન",
    all_orders: "બધા ઓર્ડર્સ",
    pending: "બાકી",
    active: "સક્રિય",
    completed: "પૂર્ણ થયેલ",
    cancelled: "રદ કરેલ",
    search_placeholder: "ઉત્પાદન, ઓર્ડર અથવા ગ્રાહકો શોધો...",
    withdraw: "ઉપાડ",
    kyc_status: "કેવાયસી સ્થિતિ",
    verified: "વેરિફાઇડ",
    gstin: "જીએસટી નંબર",
    gst_summary: "જીએસટી સારાંશ",
    availability: "ઉપલબ્ધતા",
    reply: "જવાબ આપો",
    save: "ફેરફારો સાચવો",
  }
}

export function VendorProvider({ children, user }: { children: React.ReactNode, user: VendorState }) {
  const hydrated = useHydrated()
  const [preferred, setLanguage] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      const lang = localStorage.getItem("vendor_lang")
      if (lang === "gu" || lang === "hi") return lang
    }
    return "en"
  })
  const language = hydrated ? preferred : "en"
  const [searchQuery, setSearchQuery] = useState("")
  const kycVerified = user.kycStatus === "VERIFIED" || user.kycStatus === "REJECTED" ? user.kycStatus : "PENDING"
  const [read, setRead] = useState<string[]>([])
  const notifications = user.notifications.map(n => ({ ...n, isRead: n.isRead || read.includes(n.id) }))

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang)
    localStorage.setItem("vendor_lang", lang)
  }
  const markNotificationRead = async (id: string) => {
    const result = await markNotificationAsRead(id)
    if (result.success) setRead(previous => [...previous, id])
  }

  const t = (key: string) => {
    return translations[language][key] || translations['en'][key] || key
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <VendorContext.Provider value={{
      language,
      setLanguage: handleSetLanguage,
      t,
      searchQuery,
      setSearchQuery,
      notifications,
      markNotificationRead,
      unreadCount,
      kycVerified
    }}>
      {children}
    </VendorContext.Provider>
  )
}

export function useVendor() {
  const context = useContext(VendorContext)
  if (!context) {
    throw new Error('useVendor must be used within a VendorProvider')
  }
  return context
}
