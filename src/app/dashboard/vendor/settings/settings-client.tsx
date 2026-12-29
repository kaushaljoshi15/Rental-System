'use client'

import React, { useState } from 'react'
import { useRouter } from "next/navigation"
import { useVendor } from '@/components/vendor-context'
import { 
  Building2, ShieldCheck, Upload, AlertTriangle, Loader2
 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { toast } from 'sonner'
import { updateVendorSettings, submitVendorKyc } from "@/actions/vendor-actions"
import { cn } from '@/lib/utils'

interface UserProfile {
  id: string
  name: string
  email: string
  phoneNumber: string | null
  companyName: string | null
  gstin: string | null
  address: string | null
  isVerifiedVendor: boolean
  aadhaarNumber: string | null
  panNumber: string | null
  kycStatus: string
  kycDocUrl: string | null
  signature?: string | null
  bankDetails?: string | null
}

interface SettingsClientProps {
  user: UserProfile
}

type TabType = 'business' | 'kyc'

export function SettingsClient({ user }: SettingsClientProps) {
  const { t } = useVendor()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabType>('business')

  // --- Business Form States ---
  const [companyName, setCompanyName] = useState(user.companyName || '')
  const [gstin, setGstin] = useState(user.gstin || '')
  const [address, setAddress] = useState(user.address || '')
  const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || '')
  const [signature, setSignature] = useState(user.signature || '')
  const [bankDetails, setBankDetails] = useState(user.bankDetails || '')
  const [isSaving, setIsSaving] = useState(false)

  // --- KYC Form States ---
  const [aadhaar, setAadhaar] = useState(user.aadhaarNumber || '')
  const [pan, setPan] = useState(user.panNumber || '')
  const [fileName, setFileName] = useState<string | null>(user.kycDocUrl ? 'Uploaded Proof Document' : null)
  const [isKycSubmitting, setIsKycSubmitting] = useState(false)

  // --- Handlers ---
  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    // Validate GSTIN if provided
    if (gstin && gstin.trim().length !== 15) {
      toast.error("GSTIN must be exactly 15 alphanumeric characters.")
      setIsSaving(false)
      return
    }

    const res = await updateVendorSettings({
      companyName: companyName.trim() || undefined,
      gstin: gstin.toUpperCase().trim() || undefined,
      address: address.trim() || undefined,
      phoneNumber: phoneNumber.trim() || undefined,
      signature: signature.trim() || undefined,
      bankDetails: bankDetails.trim() || undefined,
    })

    setIsSaving(false)
    if (res.success) {
      toast.success(res.message || "Business settings saved.")
    } else {
      toast.error(res.message || "Failed to save settings.")
    }
  }

  const [documentFile, setDocumentFile] = useState<File>()
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 750000 || !["application/pdf", "image/png", "image/jpeg"].includes(file.type)) {
      toast.error("Use a PDF, PNG or JPEG up to 750 KB.")
      return
    }
    setDocumentFile(file)
    setFileName(file.name)
  }

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsKycSubmitting(true)

    // Clean numbers
    const cleanAadhaar = aadhaar.replace(/\s+/g, '')
    const cleanPan = pan.toUpperCase().trim()

    if (cleanAadhaar.length !== 12 || isNaN(Number(cleanAadhaar))) {
      toast.error("Aadhaar Card number must be exactly 12 digits.")
      setIsKycSubmitting(false)
      return
    }

    if (cleanPan.length !== 10) {
      toast.error("PAN Card must be exactly 10 alphanumeric characters.")
      setIsKycSubmitting(false)
      return
    }

    if (!fileName && user.kycStatus !== 'VERIFIED') {
      toast.error("Please upload a verification document (PDF/Image).")
      setIsKycSubmitting(false)
      return
    }

    // Call submitVendorKyc server action
    const res = await submitVendorKyc({
      aadhaarNumber: cleanAadhaar,
      panNumber: cleanPan,
      document: documentFile
    })

    setIsKycSubmitting(false)
    if (res.success) {
      router.refresh()
      toast.success(res.message || "Submitted for administrator review.")
    } else {
      toast.error(res.message || "Failed to sync KYC in database.")
    }
  }

  const formatAadhaar = (val: string) => {
    const nums = val.replace(/\D/g, '').slice(0, 12)
    const parts = []
    for (let i = 0; i < nums.length; i += 4) {
      parts.push(nums.slice(i, i + 4))
    }
    return parts.join(' ')
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto select-none pb-12">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{t('settings')}</h1>
          <p className="text-slate-550 dark:text-slate-400 text-xs font-medium mt-1">
            Manage your store details, verify your KYC, set preferences, and fetch API keys.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">KYC Status:</span>
          {user.kycStatus === 'VERIFIED' ? (
            <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30 flex items-center gap-1 text-[10px] font-black uppercase py-1 px-2.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Approved
            </Badge>
          ) : (
            <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/20 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30 flex items-center gap-1 text-[10px] font-black uppercase py-1 px-2.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Pending Verification
            </Badge>
          )}
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* Left Hand Navigation Links */}
        <div className="md:col-span-1 space-y-1">
          <button
            onClick={() => setActiveTab('business')}
            className={cn(
              "w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5",
              activeTab === 'business'
                ? "bg-slate-900 text-white dark:bg-slate-800"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
            )}
          >
            <Building2 className="w-4 h-4" />
            Business Details
          </button>
          
          <button
            onClick={() => setActiveTab('kyc')}
            className={cn(
              "w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center gap-2.5",
              activeTab === 'kyc'
                ? "bg-slate-900 text-white dark:bg-slate-800"
                : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
            )}
          >
            <ShieldCheck className="w-4 h-4" />
            KYC Verification
          </button>

        </div>

        {/* Right Hand Forms Card Content */}
        <div className="md:col-span-3">
          
          {/* TAB 1: Business Details */}
          {activeTab === 'business' && (
            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm rounded-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-extrabold text-slate-900 dark:text-slate-50">Business & Store Account Info</CardTitle>
                <CardDescription className="text-xs font-semibold text-slate-400">
                  Provide primary company parameters. These fields populate customer invoices automatically.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveBusiness} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="companyName" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Company/Legal Name</Label>
                      <Input
                        id="companyName"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Royal Decor Rentals Ltd."
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-semibold focus-visible:ring-amber-500/50"
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="gstin" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">GSTIN Number (Indian Tax ID)</Label>
                      <Input
                        id="gstin"
                        value={gstin}
                        onChange={(e) => setGstin(e.target.value)}
                        placeholder="e.g. 24AAAAB1234C1Z1"
                        maxLength={15}
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase tracking-wider focus-visible:ring-amber-500/50"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="phoneNumber" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Primary Phone</Label>
                      <Input
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-semibold focus-visible:ring-amber-500/50"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Account Email (Read Only)</Label>
                      <Input
                        id="email"
                        value={user.email}
                        readOnly
                        disabled
                        className="bg-slate-100 dark:bg-slate-900/50 border-none rounded-xl text-xs font-semibold text-slate-400 cursor-not-allowed"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="signature" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Digital Authorized Signature</Label>
                      <Input
                        id="signature"
                        value={signature}
                        onChange={(e) => setSignature(e.target.value)}
                        placeholder="e.g. John Doe (type full name to sign)"
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-semibold focus-visible:ring-amber-500/50 font-serif italic"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="bankDetails" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Bank Account Details (For Payout Settlements)</Label>
                      <Input
                        id="bankDetails"
                        value={bankDetails}
                        onChange={(e) => setBankDetails(e.target.value)}
                        placeholder="e.g. HDFC Bank, A/C: 5010012345678, IFSC: HDFC0000123"
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-semibold focus-visible:ring-amber-500/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Billing Address</Label>
                    <textarea
                      id="address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Enter legal business address..."
                      className="w-full min-h-[90px] p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border-none text-xs font-semibold outline-none focus:ring-2 focus:ring-amber-500/50"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      type="submit"
                      disabled={isSaving}
                      className="bg-amber-500 hover:bg-amber-600 text-[#0F172A] font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-sm"
                    >
                      {isSaving && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                      Save Store Profile
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* TAB 2: KYC Verification */}
          {activeTab === 'kyc' && (
            <Card className="border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm rounded-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-base font-extrabold text-slate-900 dark:text-slate-50">Government Identity KYC Verification</CardTitle>
                <CardDescription className="text-xs font-semibold text-slate-400">
                  Verify business owners identity details to activate high-limit wallet withdrawals.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleKycSubmit} className="space-y-5">
                  
                  {user.kycStatus === 'VERIFIED' && (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-xl flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">Your Store is Fully Verified in PostgreSQL!</h4>
                        <p className="text-[10px] font-semibold text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                          Verification is complete. You can update Aadhaar/PAN fields to request corrections.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="aadhaar" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Aadhaar Card Number (12 Digits)</Label>
                      <Input
                        id="aadhaar"
                        value={aadhaar}
                        onChange={(e) => setAadhaar(formatAadhaar(e.target.value))}
                        placeholder="XXXX XXXX XXXX"
                        maxLength={14}
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold tracking-wider focus-visible:ring-amber-500/50"
                      />
                    </div>
                    
                    <div className="space-y-1.5">
                      <Label htmlFor="pan" className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">PAN Card Number (10 Chars)</Label>
                      <Input
                        id="pan"
                        value={pan}
                        onChange={(e) => setPan(e.target.value)}
                        placeholder="e.g. ABCDE1234F"
                        maxLength={10}
                        className="bg-slate-50 dark:bg-slate-900 border-none rounded-xl text-xs font-bold uppercase tracking-widest focus-visible:ring-amber-500/50"
                      />
                    </div>
                  </div>

                  {/* Document Upload Box */}
                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-black uppercase text-slate-550 dark:text-slate-400">Identity Proof Document</Label>
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-amber-500/50 dark:hover:border-amber-500/50 rounded-xl p-6 transition-all text-center relative">
                      <input
                        type="file"
                        id="kyc-file"
                        onChange={handleFileChange}
                        accept=".pdf,.png,.jpg,.jpeg"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={isKycSubmitting}
                      />
                      <div className="space-y-2">
                        <div className="h-10 w-10 bg-slate-50 dark:bg-slate-900 rounded-full flex items-center justify-center mx-auto border border-slate-100 dark:border-slate-800">
                          <Upload className="w-4 h-4 text-slate-400" />
                        </div>
                        <div className="text-xs">
                          {fileName ? (
                            <span className="font-extrabold text-slate-900 dark:text-slate-500">{fileName}</span>
                          ) : (
                            <span className="font-bold text-slate-500">Drag Aadhaar/PAN PDF, or <span className="text-amber-500">browse file</span></span>
                          )}
                        </div>
                        <p className="text-[9px] text-slate-400 font-semibold">Supports PDF, PNG, JPG up to 5MB</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={isKycSubmitting}
                      className="bg-amber-500 hover:bg-amber-600 text-[#0F172A] font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-sm"
                    >
                      {isKycSubmitting && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                      {user.kycStatus === 'VERIFIED' ? "Update Credentials" : "Submit KYC Verification"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

        </div>
      </div>
    </div>
  )
}
