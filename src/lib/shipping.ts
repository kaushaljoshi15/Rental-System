export interface Address {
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

export function getDeliveryDetails(defaultAddress: Address | undefined, confirmedOrdersCount: number) {
    if (!defaultAddress) {
      return { charge: 0, isEligible: false, error: "No delivery address configured. Please add/configure an address in profile settings." }
    }

    const city = (defaultAddress.city || "").toLowerCase()
    const locality = (defaultAddress.locality || "").toLowerCase()
    const street = (defaultAddress.areaStreet || "").toLowerCase()
    const fullAddress = `${street} ${locality} ${city}`.toLowerCase()

    const isAhmedabad = fullAddress.includes("ahmedabad")
    const isGandhinagar = fullAddress.includes("gandhinagar")

    if (!isAhmedabad && !isGandhinagar) {
      return { charge: 0, isEligible: false, error: "Delivery is only available in Ahmedabad and Gandhinagar. Please configure a valid address." }
    }

    // Determine base delivery charge dynamically (lowered to be more affordable)
    let baseCharge = 50 // default cheap base charge

    if (isGandhinagar) {
      if (fullAddress.includes("infocity") || fullAddress.includes("gift city") || fullAddress.includes("giftcity")) {
        baseCharge = 30
      } else if (fullAddress.includes("sargasan") || fullAddress.includes("kudasan") || fullAddress.includes("raysan") || fullAddress.includes("koba")) {
        baseCharge = 50
      } else {
        // Sector checks (e.g. "sector 1", "sector 2", etc.)
        const sectorMatch = fullAddress.match(/sector\s*(\d+)/)
        if (sectorMatch) {
          const sectorNum = parseInt(sectorMatch[1], 10)
          if (sectorNum >= 1 && sectorNum <= 7) {
            baseCharge = 60
          } else if (sectorNum >= 11 && sectorNum <= 16) {
            baseCharge = 40
          } else if (sectorNum >= 21 && sectorNum <= 30) {
            baseCharge = 70
          }
        }
      }
    } else if (isAhmedabad) {
      if (fullAddress.includes("bopal") || fullAddress.includes("ghuma") || fullAddress.includes("shela")) {
        baseCharge = 60
      } else if (fullAddress.includes("satellite") || fullAddress.includes("vastrapur") || fullAddress.includes("bodakdev") || fullAddress.includes("thaltej") || fullAddress.includes("jodhpur")) {
        baseCharge = 30
      } else if (fullAddress.includes("maninagar") || fullAddress.includes("ghodasar") || fullAddress.includes("ctm") || fullAddress.includes("naroda")) {
        baseCharge = 90
      } else if (fullAddress.includes("nikol") || fullAddress.includes("bapunagar") || fullAddress.includes("krishnanagar")) {
        baseCharge = 80
      } else if (fullAddress.includes("c g road") || fullAddress.includes("cg road") || fullAddress.includes("navrangpura") || fullAddress.includes("ashram road") || fullAddress.includes("paldi")) {
        baseCharge = 40
      } else if (fullAddress.includes("gota") || fullAddress.includes("sola") || fullAddress.includes("chandkheda") || fullAddress.includes("motera")) {
        baseCharge = 70
      } else if (fullAddress.includes("kalupur") || fullAddress.includes("astodia") || fullAddress.includes("lal darwaja") || fullAddress.includes("old city")) {
        baseCharge = 60
      }
    }

    // "first three rental has the delivery charge is 0 so not give the delivery charge but then any rent the product so make the delivery charge"
    const isFree = (confirmedOrdersCount || 0) < 3

    return {
      charge: isFree ? 0 : baseCharge,
      originalCharge: baseCharge,
      isFreePromotion: isFree,
      isEligible: true,
      error: null,
      addressString: `${defaultAddress.areaStreet}, ${defaultAddress.locality}, ${defaultAddress.city}`
    }
  }
