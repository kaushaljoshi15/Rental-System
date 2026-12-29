'use client'

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { validateCoupon } from "@/actions/coupon"
import { confirmBooking } from "@/actions/bookings"
import { getDeliveryDetails } from "@/lib/shipping"
import { quoteTotals } from "@/lib/pricing"
import { initiateRazorpayCheckout, getRazorpayKeyId } from "@/actions/payments"
import { toast } from "sonner"
import { useCustomer } from "@/context/customer-context"
import { 
Ticket, CreditCard, Wallet, FileText, ArrowRight, Lock, ShieldCheck, Loader2, Check, AlertCircle, Building, Coins
 } from "lucide-react"

interface Address {
  id: string
  name: string
  phone: string
  pincode: string
  locality: string
  areaStreet: string
  city: string
  state: string
  landmark?: string
  altPhone?: string
  type: "HOME" | "WORK"
  isDefault: boolean
  latitude?: number
  longitude?: number
}

interface CheckoutPanelProps {
  orderId: string
  duration: number
  baseTotal: number
  weekendSurcharge: number
  initialWalletBalance: number
  cartTotal: number // baseTotal + weekendSurcharge
  securityDeposit: number
  dbDiscountAmount?: number
  confirmedOrdersCount?: number
  userAddressJson?: string | null
}

export function CheckoutPanel({
  orderId,
  duration,
  baseTotal,
  weekendSurcharge,
  initialWalletBalance,
  cartTotal,
  securityDeposit,
  dbDiscountAmount = 0,
  confirmedOrdersCount = 0,
  userAddressJson = null
}: CheckoutPanelProps) {
  const router = useRouter()
  const { refresh } = useCustomer()
  const [rzpKey, setRzpKey] = useState<string | null>(null)

  // Warm up redirected target page
  useEffect(() => {
    router.prefetch("/?tab=orders")
    getRazorpayKeyId().then(key => setRzpKey(key)).catch(() => setRzpKey(null))
  }, [router])


  // Coupon state
  const [couponCode, setCouponCode] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    discountType: string
    discountValue: number
  } | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)
  const [couponSuccess, setCouponSuccess] = useState<string | null>(null)
  const [validatingCoupon, setValidatingCoupon] = useState(false)

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState("CASH_ON_DELIVERY")
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  const [activeModal, setActiveModal] = useState<null | "PROCESSING" | "COUPON_UNLOCKED">(null)
  const [unlockedCoupon, setUnlockedCoupon] = useState<string | null>(null)

  // Parse addresses array from the passed JSON prop
  const parseAddresses = (str: string | null | undefined): Address[] => {
    if (!str || str.trim() === "") return []
    try {
      const parsed = JSON.parse(str)
      if (Array.isArray(parsed)) return parsed as Address[]
    } catch {
      return []
    }
    return []
  }

  const addresses = parseAddresses(userAddressJson)
  const defaultAddress = addresses.find(a => a.isDefault) || addresses[0]

  const deliveryDetails = getDeliveryDetails(defaultAddress, confirmedOrdersCount ?? 0)
  const deliveryCharge = deliveryDetails.charge
  const locationError = deliveryDetails.error
  const location = deliveryDetails.addressString || ""

  // Dynamic calculations
  let discountAmount = dbDiscountAmount
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "PERCENTAGE") {
      discountAmount = Math.round((appliedCoupon.discountValue / 100) * cartTotal * 100) / 100
    } else if (appliedCoupon.discountType === "FIXED") {
      discountAmount = Math.min(cartTotal, appliedCoupon.discountValue)
    }
  }

  const { tax, deposit: dynamicSecurityDeposit, total: grandTotal } =
    quoteTotals(cartTotal, discountAmount, securityDeposit || 0, deliveryCharge)

  const isWalletPayment = paymentMethod === "WALLET"
  const hasInsufficientWallet = isWalletPayment && initialWalletBalance < grandTotal

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    setValidatingCoupon(true)
    setCouponError(null)
    setCouponSuccess(null)
    
    try {
      const res = await validateCoupon(couponCode, cartTotal)
      if (res.success && res.coupon) {
        setAppliedCoupon(res.coupon)
        setCouponSuccess(`Coupon "${res.coupon.code}" applied!`)
      } else {
        setAppliedCoupon(null)
        setCouponError(res.message || "Invalid coupon code.")
      }
    } catch {
      setAppliedCoupon(null)
      setCouponError("Failed to validate coupon.")
    } finally {
      setValidatingCoupon(false)
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setCouponCode("")
    setCouponSuccess(null)
    setCouponError(null)
  }

  const executeCheckoutBackend = async () => {
    setCheckoutLoading(true)
    setCheckoutError(null)
    setActiveModal("PROCESSING")
    try {
      const res = await confirmBooking(orderId, paymentMethod, appliedCoupon?.code, undefined, location, deliveryCharge, grandTotal)
      if (res.success) {
        await refresh()
        toast.success("Booking confirmed.")
        if (res.unlockedCoupon) {
          setUnlockedCoupon(res.unlockedCoupon)
          setActiveModal("COUPON_UNLOCKED")
        } else {
          setActiveModal(null)
          router.push("/?tab=orders")
          router.refresh()
        }
      } else {
        setActiveModal(null)
        setCheckoutError(res.message || "Checkout failed.")
        toast.error(res.message || "Checkout failed.")
      }
    } catch (err) {
      setActiveModal(null)
      const errorMsg = (err instanceof Error ? err.message : "") || "An unexpected error occurred."
      setCheckoutError(errorMsg)
      toast.error(errorMsg)
    } finally {
      setCheckoutLoading(false)
    }
  }

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true)
        return
      }
      const script = document.createElement("script")
      script.src = "https://checkout.razorpay.com/v1/checkout.js"
      const timeout = window.setTimeout(() => resolve(false), 15000)
      script.onload = () => { window.clearTimeout(timeout); resolve(!!window.Razorpay) }
      script.onerror = () => resolve(false)
      document.body.appendChild(script)
    })
  }

  const handleRealCheckout = async () => {
    setCheckoutLoading(true)
    setCheckoutError(null)

    // Load SDK script dynamically
    const scriptLoaded = await loadRazorpayScript()
    if (!scriptLoaded) {
      toast.error("Failed to load payment gateway SDK. Please check your internet connection.")
      setCheckoutLoading(false)
      return
    }
    
    // 1. Call secure server action to create a Razorpay order
    const gatewayOrder = await initiateRazorpayCheckout(orderId, appliedCoupon?.code, deliveryCharge, grandTotal, location)
    if (!gatewayOrder.success || !gatewayOrder.id) {
      toast.error(gatewayOrder.message || "Failed to initiate payment order.")
      setCheckoutLoading(false)
      return
    }

    let razorpayMethod: string | undefined = undefined
    if (paymentMethod === "CREDIT_CARD" || paymentMethod === "DEBIT_CARD") {
      razorpayMethod = "card"
    } else if (paymentMethod === "UPI") {
      razorpayMethod = "upi"
    } else if (paymentMethod === "NET_BANKING") {
      razorpayMethod = "netbanking"
    }

    // 2. Options for the Razorpay SDK checkout overlay
    const options = {
      key: rzpKey || "", 
      amount: gatewayOrder.amount, // in paise
      currency: gatewayOrder.currency || "INR",
      name: "RentKart",
      description: `Payment for booking order #${orderId.slice(-8).toUpperCase()}`,
      order_id: gatewayOrder.id,
      handler: async function (response: RazorpayResponse) {
        // Callback executed upon successful payment in the popup
        setCheckoutLoading(true)
        setActiveModal("PROCESSING")
        try {
          const res = await confirmBooking(orderId, "RAZORPAY", appliedCoupon?.code, {
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature
          }, location, deliveryCharge, grandTotal)
          
          if (res.success) {
            await refresh()
            toast.success("Payment confirmed and booking verified!")
            if (res.unlockedCoupon) {
              setUnlockedCoupon(res.unlockedCoupon)
              setActiveModal("COUPON_UNLOCKED")
            } else {
              setActiveModal(null)
              router.push("/?tab=orders")
              router.refresh()
            }
          } else {
            setActiveModal(null)
            setCheckoutError(res.message || "Checkout validation failed.")
            toast.error(res.message || "Checkout validation failed.")
          }
        } catch {
          setActiveModal(null)
          setCheckoutError("Check your orders before retrying. If you were charged, contact support.")
          toast.error("Check your orders before retrying. If you were charged, contact support.")
        } finally {
          setCheckoutLoading(false)
        }
      },
      prefill: {
        method: razorpayMethod,
      },
      theme: {
        color: "#1e3a8a",
      },
      modal: {
        ondismiss: function () {
          setCheckoutLoading(false)
        }
      }
    }

    try {
      const rzp = new window.Razorpay!(options)
      rzp.open()
    } catch {
      toast.error("Razorpay SDK failed to load. Please verify your config.")
      setCheckoutLoading(false)
    }
  }

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!defaultAddress || locationError) {
      setCheckoutError(locationError || "An active delivery address is required to proceed.")
      toast.error(locationError || "Please configure a valid delivery address first.")
      return
    }

    if (hasInsufficientWallet) {
      setCheckoutError("Insufficient wallet balance. Please choose another method or load funds.")
      return
    }

    if (paymentMethod === "WALLET" || paymentMethod === "CASH_ON_DELIVERY") {
      // Wallet and COD are immediate
      await executeCheckoutBackend()
    } else {
      // Check if Razorpay keys are configured
      const hasRazorpayKeys = !!rzpKey
      
      if (hasRazorpayKeys) {
        // Run actual real-time payment gateway popup
        try {
          await handleRealCheckout()
        } catch {
          setCheckoutLoading(false)
          setCheckoutError("Payment could not start. Please check your connection.")
        }
      } else {
        setCheckoutError("Online payments are unavailable. Choose wallet or cash on delivery.")
      }
    }
  }

  return (
    <div className="space-y-6">
      {!rzpKey && <p className="rounded-lg bg-secondary p-3 text-sm">Online payments are unavailable. Choose wallet or cash on delivery.</p>}
      <Card className="p-6 bg-white border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.02)] rounded-2xl relative overflow-hidden">
        <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider mb-5 flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="w-4 h-4 text-slate-450" /> Pricing Structure
        </h3>
        
        {/* Pricing Items */}
        <div className="space-y-3.5 border-b border-slate-100 pb-4.5 mb-5 text-xs font-semibold text-slate-500">
          <div className="flex justify-between">
            <span className="text-slate-450">Rental Days</span>
            <span className="text-slate-800 font-extrabold">{duration} Days</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-450">Base Subtotal</span>
            <span className="text-slate-800 font-bold font-mono">₹{baseTotal.toLocaleString()}</span>
          </div>
          {weekendSurcharge > 0 && (
            <div className="flex justify-between items-center text-[#C5A880]">
              <span className="flex items-center gap-1">
                Weekend Surcharge
                <span className="text-[8px] bg-amber-500/10 text-[#6F4E37] px-1.5 py-0.5 rounded font-black uppercase tracking-wider scale-90">Peak</span>
              </span>
              <span className="font-mono font-bold">+ ₹{weekendSurcharge.toLocaleString()}</span>
            </div>
          )}
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>{appliedCoupon ? "Promo Code Discount" : "Event Bundle Discount"}</span>
              <span className="font-mono">- ₹{discountAmount.toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-450">Market CGST/SGST (18%)</span>
            <span className="text-slate-800 font-bold font-mono">₹{tax.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-450">Security Deposit (100% Refundable)</span>
            <span className="text-slate-800 font-bold font-mono">₹{dynamicSecurityDeposit.toLocaleString()}</span>
          </div>
          {deliveryCharge > 0 && (
            <div className="flex justify-between text-emerald-600 font-bold">
              <span>Delivery Charge (Ahmedabad)</span>
              <span className="font-mono">+ ₹{deliveryCharge.toLocaleString()}</span>
            </div>
          )}
        </div>
          {/* Grand Estimate Card */}
        <div className="flex justify-between items-center mb-6 bg-gradient-to-r from-slate-900 to-slate-950 text-white p-4.5 rounded-2xl border border-slate-800/80 shadow-md relative overflow-hidden select-none">
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#FAF5EF]/50 rounded-full blur-2xl pointer-events-none" />
          <div className="space-y-1 relative z-10 text-left">
            <span className="text-[9px] font-black uppercase tracking-widest text-[#8D7B68]">Estimated Total Due</span>
            <p className="text-[8px] text-slate-450 font-bold leading-none">Simulation all inclusive</p>
          </div>
          <span className="text-xl font-black text-[#6F4E37] font-mono tracking-tight relative z-10">
            ₹{grandTotal.toLocaleString()}
          </span>
        </div>

        {/* Delivery Location Status */}
        <div className="border-t border-slate-100 pt-4.5 mb-6 space-y-2.5">
          <div className="flex items-center justify-between text-left">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#6F4E37]" /> Delivery Destination
            </span>
            {!defaultAddress && (
              <span className="text-[8px] font-black text-rose-600 uppercase bg-rose-50 border border-rose-100/70 px-1.5 py-0.5 rounded-md">Required</span>
            )}
          </div>
          <div className="p-3.5 bg-slate-50/80 border border-slate-200/40 rounded-2xl text-xs font-semibold text-slate-700 text-left">
            {defaultAddress ? (
              <div className="space-y-1">
                <p className="truncate text-slate-800 font-bold">
                  {defaultAddress.locality}, {defaultAddress.city}
                </p>
                {locationError ? (
                  <div className="flex gap-1.5 items-start text-[10px] text-rose-600 font-bold bg-rose-50 p-2 rounded-lg border border-rose-100/50 mt-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{locationError}</span>
                  </div>
                ) : deliveryDetails.isFreePromotion ? (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 mt-1 font-sans">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 animate-pulse" /> Free Delivery Promo Applied (₹0)
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-1 font-medium font-sans">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> Delivery Location Verified (₹{deliveryCharge})
                  </p>
                )}
              </div>
            ) : (
              <div className="flex gap-2 items-start text-[10px] text-rose-600 font-bold bg-rose-50/70 p-2.5 rounded-xl border border-rose-100/30">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>Please select or add a setup address at the top of the cart to continue checkout.</span>
              </div>
            )}
          </div>
        </div>

        {/* Promo Coupon Form */}
        <div className="border-t border-slate-100 pt-4.5 mb-6 space-y-2.5 font-sans">
          <Label htmlFor="coupon" className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5 text-[#6F4E37]" /> Add Promo Code
          </Label>
          <div className="flex gap-2">
            <Input
              id="coupon"
              type="text"
              placeholder="Enter Promo Code (e.g. WELCOME10)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              disabled={!!appliedCoupon || validatingCoupon}
              className="text-xs rounded-xl h-10 border-slate-200 uppercase font-mono tracking-wide focus-visible:ring-slate-450 text-slate-800 bg-white placeholder:text-slate-400"
            />
            {appliedCoupon ? (
              <Button
                type="button"
                variant="outline"
                onClick={handleRemoveCoupon}
                className="text-xs font-black h-10 rounded-full px-5 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer uppercase tracking-wider"
              >
                Remove
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleApplyCoupon}
                disabled={validatingCoupon || !couponCode.trim()}
                className="btn-beast disabled:opacity-50 text-xs h-10 rounded-full px-6 transition-all cursor-pointer shadow-sm"
              >
                {validatingCoupon ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Apply"}
              </Button>
            )}
          </div>
          {couponError && <p className="text-[10px] text-rose-600 font-bold text-left">{couponError}</p>}
          {couponSuccess && (
            <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1 text-left">
              <Check className="w-3.5 h-3.5 text-emerald-600" /> {couponSuccess}
            </p>
          )}
        </div>

        {/* Payment Methods */}
        <div className="border-t border-slate-100 pt-4.5 mb-6 space-y-3">
          <Label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-[#6F4E37]" /> Select Payment Method
          </Label>
          <div className="grid grid-cols-1 gap-2.5">
            {[
              { value: "CREDIT_CARD", label: "Credit Card", desc: "Visa, Mastercard, RuPay cards" },
              { value: "DEBIT_CARD", label: "Debit Card", desc: "ATM / Debit transfers" },
              { value: "UPI", label: "BHIM UPI (GPay / PhonePe)", desc: "Instant checkout via secure UPI" },
              { value: "NET_BANKING", label: "Net Banking", desc: "Support for 50+ Indian banks" },
              { value: "WALLET", label: "Digital Wallet Balance", desc: "Pay using RentKart wallet", isWallet: true },
              { value: "CASH_ON_DELIVERY", label: "Cash on Delivery (COD)", desc: "Pay on order setup completion" },
            ].filter(opt => rzpKey || opt.isWallet || opt.value === "CASH_ON_DELIVERY").map((opt) => {
              const isSelected = paymentMethod === opt.value;
              const isWallet = !!opt.isWallet;

              return (
                <button type="button" aria-pressed={isSelected}
                  key={opt.value}
                  onClick={() => setPaymentMethod(opt.value)}
                  className={`group flex items-center justify-between p-3.5 border rounded-2xl cursor-pointer transition-all duration-200 select-none text-left ${
                    isSelected 
                      ? "border-[#C5A880] bg-[#FAF5EF]/50 shadow-xs" 
                      : "border-slate-200/60 hover:border-slate-300 hover:bg-slate-50/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                      isSelected ? "border-[#C5A880] bg-[#C5A880]" : "border-slate-350 bg-white group-hover:border-slate-450"
                    }`}>
                      {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />}
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        {isWallet && <Wallet className="w-3.5 h-3.5 text-[#6F4E37]" />}
                        {opt.label}
                      </span>
                      <p className="text-[10px] text-slate-400 font-semibold leading-none">{opt.desc}</p>
                    </div>
                  </div>
                  {isWallet && (
                    <span className="text-xs font-black text-slate-900 font-mono">
                      ₹{initialWalletBalance.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {paymentMethod === "CASH_ON_DELIVERY" && (
            <div className="flex flex-col gap-2 p-3.5 bg-amber-50/60 text-[#6F4E37] rounded-2xl border border-amber-200/40 text-xs mt-3.5 font-sans text-left">
              <div className="flex gap-2.5 items-start">
                <Coins className="w-4 h-4 shrink-0 mt-0.5 text-[#C5A880]" />
                <div className="space-y-1">
                  <p className="font-extrabold text-slate-900">Cash on Delivery (COD) Selected</p>
                  <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                    You can pay the delivery executive in cash or via UPI scan once the items are delivered to your location and setup is complete.
                  </p>
                </div>
              </div>
            </div>
          )}

          {hasInsufficientWallet && (
            <div className="flex flex-col gap-2.5 p-3.5 bg-rose-50 text-rose-800 rounded-2xl border border-rose-200/40 text-xs mt-3.5 font-sans text-left">
              <div className="flex gap-2.5 items-start">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <p className="font-bold">Insufficient Wallet Balance</p>
                  <p className="text-[11px] opacity-90 mt-0.5 leading-relaxed font-semibold">
                    Required: ₹{grandTotal.toLocaleString()}, Available: ₹{initialWalletBalance.toLocaleString()}.
                  </p>
                  <Button
                    type="button"
                    onClick={() => router.push("/?tab=wallet")}
                    className="mt-2 w-full"
                  >
                    Manage wallet
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {checkoutError && (
          <div className="p-3.5 bg-rose-50 text-rose-800 rounded-xl border border-rose-200/50 text-xs mb-4 font-bold font-sans text-left">
            {checkoutError}
          </div>
        )}

        <form onSubmit={handleCheckout} className="mt-6">
          <Button 
            type="submit" 
            disabled={checkoutLoading || hasInsufficientWallet || !defaultAddress || !!locationError}
            className="w-full btn-beast text-xs h-10 px-6 rounded-full transition-all cursor-pointer shadow-sm"
          >
            {checkoutLoading ? (
              <span className="flex items-center gap-1.5 justify-center font-black">
                <Loader2 className="w-4 h-4 animate-spin" /> Processing Transaction...
              </span>
            ) : (
              <span className="flex items-center gap-1.5 justify-center font-black">
                Confirm booking <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </Button>
        </form>
        <p className="text-[10px] text-center text-slate-400 mt-4 leading-relaxed font-semibold font-sans">
          *Contract is locked instantly. Cancellation policies apply upon confirmation.
        </p>
      </Card>

      {/* Trust Badges box */}
      <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-3.5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] font-sans">
        <div className="flex gap-2.5 items-start">
          <Lock className="w-4 h-4 text-slate-450 mt-0.5 shrink-0" />
          <p className="text-[11px] text-slate-500 font-medium leading-relaxed font-semibold">
            <span className="font-bold text-slate-800">Payment options</span>. Razorpay handles online payments.
          </p>
        </div>
        <div className="flex gap-2.5 items-start">
          <ShieldCheck className="w-4 h-4 text-slate-455 mt-0.5 shrink-0" />
          <p className="text-[11px] text-slate-500 font-medium leading-relaxed font-semibold">
            <span className="font-bold text-slate-800">Cancellations</span>. Refunds follow the cancellation policy and original payment method.
          </p>
        </div>
      </div>

      {/* --- PAYMENT GATEWAY MODALS --- */}
      {activeModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200 font-sans">
          
          {/* Processing Modal Screen */}
          {activeModal === "PROCESSING" && (
            <Card className="w-full max-w-xs bg-white rounded-3xl p-6 border border-slate-100 shadow-2xl text-center flex flex-col items-center justify-center py-10 animate-in zoom-in-95 duration-200 select-none font-sans">
              <div className="relative flex items-center justify-center mb-5">
                <div className="absolute w-16 h-16 rounded-full border-4 border-slate-100 border-t-[#C5A880] animate-spin" />
                <Lock className="w-5 h-5 text-[#6F4E37] animate-pulse" />
              </div>
              <p className="text-xs font-black text-slate-805 uppercase tracking-widest mb-1.5 font-sans">Processing secure payment</p>
              <p className="text-[10px] text-slate-400 leading-normal font-semibold max-w-[190px] font-sans">
                Validating transaction with security ledger. Please wait.
              </p>
            </Card>
          )}

          {/* Unlocked Reward Coupon Modal (Best Animation) */}
          {activeModal === "COUPON_UNLOCKED" && unlockedCoupon && (
            <div className="relative w-full max-w-sm flex items-center justify-center">
              <style dangerouslySetInnerHTML={{__html: `
                @keyframes ticket-pop {
                  0% { transform: scale(0.3) rotate(-10deg); opacity: 0; }
                  70% { transform: scale(1.1) rotate(3deg); opacity: 1; }
                  100% { transform: scale(1) rotate(0deg); }
                }
                @keyframes shine {
                  0% { background-position: -200% 0; }
                  100% { background-position: 200% 0; }
                }
                @keyframes float {
                  0%, 100% { transform: translateY(0); }
                  50% { transform: translateY(-8px); }
                }
                @keyframes particle {
                  0% { transform: translate(0, 0) scale(1); opacity: 1; }
                  100% { transform: translate(var(--tw-x), var(--tw-y)) scale(0); opacity: 0; }
                }
                .ticket-box {
                  animation: ticket-pop 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
                }
                .shiny-btn {
                  background: linear-gradient(90deg, #C5A880, #FBBF24, #C5A880);
                  background-size: 200% auto;
                  animation: shine 3s linear infinite;
                }
                .floating-ticket {
                  animation: float 4s ease-in-out infinite;
                }
                .confetti-particle {
                  position: absolute;
                  width: 8px;
                  height: 8px;
                  border-radius: 50%;
                  animation: particle 1.5s ease-out forwards;
                }
              `}} />

              {/* Simulated Confetti Particles */}
              {[...Array(24)].map((_, i) => {
                const angle = (i / 24) * 360;
                const distance = 80 + Math.random() * 80;
                const x = Math.cos((angle * Math.PI) / 180) * distance;
                const y = Math.sin((angle * Math.PI) / 180) * distance - 20;
                const colors = ["#C5A880", "#EF4444", "#3B82F6", "#10B981", "#8B5CF6", "#EC4899"];
                const color = colors[i % colors.length];
                return (
                  <div
                    key={i}
                    className="confetti-particle"
                    style={{
                      left: "50%",
                      top: "50%",
                      backgroundColor: color,
                      "--tw-x": `${x}px`,
                      "--tw-y": `${y}px`,
                    } as React.CSSProperties}
                  />
                );
              })}

              <Card className="ticket-box w-full bg-slate-950 text-white rounded-3xl p-6 border border-amber-500/40 shadow-[0_0_50px_rgba(245,158,11,0.2)] text-center relative overflow-hidden font-sans select-none">
                <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-900 rounded-full border-r border-amber-500/20" />
                <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-900 rounded-full border-l border-amber-500/20" />

                <div className="flex flex-col items-center justify-center pt-2 pb-4">
                  <div className="floating-ticket bg-amber-500/10 border border-amber-500/20 p-3 rounded-2xl mb-4 text-amber-400">
                    <Ticket className="w-8 h-8" />
                  </div>
                  <span className="text-[10px] bg-amber-500/20 text-amber-400 px-3 py-1 rounded-full font-black uppercase tracking-widest font-sans">
                    Reward Unlocked! 🎉
                  </span>
                  <h3 className="text-lg font-black uppercase tracking-wide mt-3 text-slate-100 font-sans">
                    Booking Confirmed!
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-normal font-semibold max-w-[240px] mt-1.5 font-sans">
                    We appreciate your business! You&apos;ve unlocked a discount coupon for your next rent order:
                  </p>

                  {/* Ticket Element */}
                  <div className="w-full bg-slate-900/80 border border-dashed border-amber-500/30 rounded-2xl p-4 my-5 flex flex-col items-center justify-center relative">
                    <div className="text-2xl font-black text-amber-400 font-mono tracking-tight">
                      10% DISCOUNT
                    </div>
                    <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mt-1 font-sans">
                      Min Booking: ₹3,000 | Profit Protection Promo
                    </div>
                    
                    {/* Code Display */}
                    <div className="mt-3.5 flex items-center justify-between w-full bg-slate-955/80 border border-slate-800 rounded-xl px-3.5 py-2 font-mono text-xs font-black">
                      <span className="text-amber-400 select-all">{unlockedCoupon}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(unlockedCoupon || "")
                          toast.success("Coupon code copied to clipboard!")
                        }}
                        className="h-7 text-[10px] font-black text-slate-300 hover:text-white px-2 hover:bg-slate-850"
                      >
                        Copy
                      </Button>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={() => {
                      setActiveModal(null)
                      setUnlockedCoupon(null)
                      router.push("/?tab=orders")
                      router.refresh()
                    }}
                    className="shiny-btn w-full text-slate-950 font-extrabold text-xs h-11 rounded-xl cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Go to My Orders
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
