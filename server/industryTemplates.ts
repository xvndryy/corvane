export interface IndustryProfile {
  category: string;
  brandName: string;
  phone: string;
  address: string;
  palette: {
    primary: string;
    secondary: string;
    background: string;
    text: string;
    accent: string;
  };
  fonts: {
    heading: string;
    body: string;
  };
  badge: string;
  heroHeadline: string;
  heroSubheadline: string;
  painPointBullet1: string;
  painPointBullet2: string;
  painPointBullet3: string;
  primaryCtaLabel: string;
  primaryCtaUrl: string;
  secondaryCtaLabel: string;
  secondaryCtaUrl: string;
  phoneCtaLabel: string;
  whyDifferent: {
    title: string;
    badge: string;
    story: string;
    founderName: string;
    founderRole: string;
    founderImage: string;
    promise: string;
  };
  services: Array<{
    title: string;
    description: string;
    tag: string;
    iconName?: string;
    imageUrl?: string;
  }>;
  testimonials: Array<{
    quote: string;
    name: string;
    role: string;
    rating: number;
    timeframe?: string;
    highlight?: string;
  }>;
  stats: Array<{
    value: string;
    label: string;
  }>;
  trustSignals: string[];
}

export function detectIndustryProfile(prompt: string, businessData?: any, personalization?: any): IndustryProfile {
  const p = (prompt || "").trim();
  const lower = p.toLowerCase();
  
  // Extract business name
  let name = businessData?.name || "";
  if (!name) {
    const match = p.match(/(?:called|named|for|brand)\s+["']?([A-Za-z0-9\s&'-]+?)["']?(?:\s+in|\s+with|\s+that|\s+a|\.|,|$)/i);
    if (match && match[1].trim().length > 2 && match[1].trim().length < 35) {
      name = match[1].trim();
    } else {
      const words = p.split(/\s+/).filter(w => w.length > 3 && !["design", "website", "create", "build", "modern", "minimal", "sleek", "site", "with"].includes(w.toLowerCase()));
      if (words.length > 0) {
        name = words[0].charAt(0).toUpperCase() + words[0].slice(1);
      } else {
        name = "Apex Local Services";
      }
    }
  }

  // Capitalize name
  name = name.split(" ").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const phone = businessData?.phone || "(800) 555-0199";
  const address = businessData?.formattedAddress || businessData?.address || "Serving the Greater Metro Area";

  // Personalization hooks
  const pOwner = personalization?.ownerName?.trim() || "";
  const pYears = personalization?.yearsInBusiness?.trim() || "";
  const pComplaint = personalization?.biggestComplaint?.trim() || "";
  const pGuarantee = personalization?.guarantee?.trim() || "";
  const pMetric = personalization?.avgJobMetric?.trim() || "";

  // 1. AUTO REPAIR / MECHANIC / BRAKES / TRANSMISSION
  if (
    lower.includes("auto") || 
    lower.includes("car") || 
    lower.includes("mechanic") || 
    lower.includes("brake") || 
    lower.includes("tire") || 
    lower.includes("transmission") || 
    lower.includes("oil change") || 
    lower.includes("engine")
  ) {
    const brand = name.includes("Auto") || name.includes("Repair") ? name : `${name} Auto Care`;
    const founderName = pOwner || "Dave Miller";
    const yearsText = pYears || "2009 (15 years)";
    const complaintText = pComplaint || "Customers didn't know what was actually broken and feared getting ripped off by mysterious $4,000 dealership bills.";
    const guaranteeText = pGuarantee || "Free re-diagnosis if you're not convinced the work is needed, plus 12-month / 12,000-mile parts & labor warranty.";
    const metricText = pMetric || "Average diagnosis: 30 mins • Average oil change: 18 mins";

    return {
      category: "Auto Repair & Diagnostics",
      brandName: brand,
      phone,
      address,
      palette: {
        primary: "#1E3A8A",    // Honest navy
        secondary: "#F0F4F8",  // Industrial clean slate
        background: "#FFFFFF",
        text: "#0F172A",       // Slate text
        accent: "#D97706"      // Safety amber
      },
      fonts: { heading: "Outfit", body: "Inter" },
      badge: "PLAIN ENGLISH DIAGNOSTICS • ZERO SURPRISE UPSELLS",
      heroHeadline: `Your car's making a weird noise. You're worried it'll cost thousands. We'll give you honest answers.`,
      heroSubheadline: `We'll tell you exactly what's wrong in plain English. No surprises. No high-pressure upsells. We even text you photos and videos of the broken part before touching a single bolt.`,
      painPointBullet1: metricText,
      painPointBullet2: "Video & Photo Proof Sent to Your Phone Before Any Work Begins",
      painPointBullet3: guaranteeText,
      primaryCtaLabel: `Call Shop: ${phone}`,
      primaryCtaUrl: `tel:${phone.replace(/[^0-9]/g, "")}`,
      secondaryCtaLabel: "Book Honest Inspection",
      secondaryCtaUrl: "#contact",
      phoneCtaLabel: `Service Desk: ${phone}`,
      whyDifferent: {
        title: `Why ${brand} is Different`,
        badge: "OUR FOUNDER'S STORY",
        story: `When ${founderName} opened this shop in ${yearsText}, he was sick of seeing customers getting ripped off by dealerships charging thousands for repairs they didn't need. ${complaintText} So we built our entire shop on one radical rule: we only recommend repairs your car actually needs to be safe, explained in plain terms you understand. If we wouldn't do it on our own car, we won't sell it to you.`,
        founderName: `${founderName}`,
        founderRole: `Founder & Master Mechanic (${yearsText})`,
        founderImage: "https://images.unsplash.com/photo-1556157382-97eda2d62296?auto=format&fit=crop&w=800&q=80",
        promise: `My promise to you: ${guaranteeText}`
      },
      services: [
        {
          title: "Step 1: We Diagnose (Honestly)",
          description: "We spend 30-45 minutes finding the ROOT problem. No guessing. We take photos and video of the exact worn or broken part so you see what we see. We quote you a fair, fixed price before starting.",
          tag: "STEP 1 • HONEST INSPECTION",
          imageUrl: "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 2: We Fix It (Right)",
          description: "Fixed the way we'd do it for our own family. OEM or top-grade replacement parts only. Hands-on ASE master mechanics with 15+ years experience. Zero rushed shortcuts.",
          tag: "STEP 2 • PRECISION REPAIR",
          imageUrl: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 3: We Stand Behind It",
          description: "Full 12-month / 12,000-mile warranty on all parts and labor. If something doesn't feel or sound 100% right after you drive off, bring it right back and we make it right free of charge.",
          tag: "STEP 3 • 100% GUARANTEE",
          imageUrl: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80"
        }
      ],
      testimonials: [
        {
          quote: "Had a horrible grinding noise my previous mechanic said was the entire transmission ($4,200). Brought it here for a second opinion—they found it was just a loose belt pulley ($180). Still running silky smooth 2 months later.",
          name: "Marcus P.",
          role: "Brooklyn, NY (2 months ago)",
          rating: 5,
          timeframe: "2 months ago",
          highlight: "Saved $4,020 over dishonest quote"
        },
        {
          quote: "As a woman, I usually dread visiting repair shops because of condescending tech-jargon and aggressive add-ons. Dave texted me a 45-second video under my car, explained the brake pad wear, and charged the exact $190 he quoted. Finished in 40 minutes.",
          name: "Sarah T.",
          role: "Greenpoint, NY (3 weeks ago)",
          rating: 5,
          timeframe: "3 weeks ago",
          highlight: "Zero mansplaining & zero upsells"
        }
      ],
      stats: [
        { value: "4,200+", label: "Vehicles Repaired" },
        { value: "98%", label: "Repeat Customer Rate" },
        { value: "4.9 ★", label: "340+ Verified Reviews" },
        { value: "$0", label: "Hidden Fees Ever" }
      ],
      trustSignals: ["4,200+ Cars Serviced", "98% Repeat Drivers", "4.9★ Average Rating (340+ Reviews)", "ASE Master Certified", "Free Re-Diagnosis Guarantee"]
    };
  }

  // 2. PLUMBER / DRAIN / EMERGENCY LEAK
  if (lower.includes("plumb") || lower.includes("drain") || lower.includes("pipe") || lower.includes("leak")) {
    const brand = name.includes("Plumb") || name.includes("Drain") ? name : `${name} Plumbing & Drain`;
    const founderName = pOwner || "Tom Callahan";
    const yearsText = pYears || "2012 (12 years)";
    const complaintText = pComplaint || "Plumbers who don't answer at night, show up hours late, track mud everywhere, and charge 3x emergency overtime.";
    const guaranteeText = pGuarantee || "On-time arrival in under 45 minutes or we credit you $50. Plus 2-year leak-free workmanship guarantee.";
    const metricText = pMetric || "Average emergency arrival: 34 minutes • Flat quotes locked in writing";

    return {
      category: "Emergency Plumbing & Drain",
      brandName: brand,
      phone,
      address,
      palette: {
        primary: "#0284C7",    // Reliable ocean blue
        secondary: "#F0F9FF",  // Arctic fresh tint
        background: "#FFFFFF",
        text: "#0F172A",       // Slate text
        accent: "#EA580C"      // Emergency safety orange
      },
      fonts: { heading: "Outfit", body: "Inter" },
      badge: "REAL HUMANS ANSWER 24/7 • NO OVERTIME CHARGES EVER",
      heroHeadline: `Your pipe burst at midnight. You need a real human to answer the phone and show up.`,
      heroSubheadline: `We answer 24/7. We're at your door in 45 minutes or less. We quote a guaranteed flat price before touching a wrench, and we fix it before morning.`,
      painPointBullet1: metricText,
      painPointBullet2: "Zero Overtime Fees — Same Fair Rate at 2:00 AM as 2:00 PM",
      painPointBullet3: guaranteeText,
      primaryCtaLabel: `Emergency Call: ${phone}`,
      primaryCtaUrl: `tel:${phone.replace(/[^0-9]/g, "")}`,
      secondaryCtaLabel: "Request Rapid Dispatch",
      secondaryCtaUrl: "#contact",
      phoneCtaLabel: `24/7 Hotline: ${phone}`,
      whyDifferent: {
        title: `Why ${brand} is Different`,
        badge: "OUR FOUNDER'S STORY",
        story: `When ${founderName} started plumbing in ${yearsText}, he saw terrified homeowners with flooded kitchens waiting hours on hold while water ruined their floors, only to get slammed with triple overtime fees. ${complaintText} We built this company to be the plumber you actually trust in an emergency: real human dispatchers, clean boot covers, upfront pricing, and zero overtime penalties.`,
        founderName: `${founderName}`,
        founderRole: `Master Plumber & Founder (${yearsText})`,
        founderImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
        promise: `My personal guarantee: ${guaranteeText}`
      },
      services: [
        {
          title: "Step 1: We Diagnose (Honestly)",
          description: "We arrive fast with thermal cameras to locate the exact leak source inside walls without tearing up your drywall needlessly. We explain what failed in plain English and give you a guaranteed flat quote.",
          tag: "STEP 1 • FAST DIAGNOSIS",
          imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 2: We Fix It (Right)",
          description: "Durable copper & PEX piping, heavy-duty industrial seals, and 4000 PSI hydro-jet clearing. We replace bad joints permanently so you never have to worry about water damage again.",
          tag: "STEP 2 • PERMANENT FIX",
          imageUrl: "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 3: We Stand Behind It",
          description: "We wear protective shoe covers, clean up every drop of water, and leave your home spotless. Backed by our full 2-year leak-free guarantee. If it drips, we fix it free.",
          tag: "STEP 3 • 2-YEAR GUARANTEE",
          imageUrl: "https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=800&q=80"
        }
      ],
      testimonials: [
        {
          quote: "Water was gushing through our kitchen ceiling at 1:30 AM on a freezing Tuesday. Tom arrived in 28 minutes, replaced the cracked elbow joint, and charged the exact flat quote he gave on the phone ($320). He literally saved our hardwood floors.",
          name: "David K.",
          role: "Queens, NY (1 month ago)",
          rating: 5,
          timeframe: "1 month ago",
          highlight: "Arrived in 28 mins at 1:30 AM"
        },
        {
          quote: "Another company quoted $6,800 to excavate our entire front driveway for a sewer backup. Tom ran a camera, proved it was just a localized tree root blockage, and cleared it in 90 minutes with hydro jetting for $450.",
          name: "Elena R.",
          role: "Riverdale, NY (3 weeks ago)",
          rating: 5,
          timeframe: "3 weeks ago",
          highlight: "Saved $6,350 on sewer excavation"
        }
      ],
      stats: [
        { value: "3,800+", label: "Emergency Calls Handled" },
        { value: "34 min", label: "Average Arrival Time" },
        { value: "99.2%", label: "First-Visit Resolution" },
        { value: "2 Years", label: "Leak-Free Warranty" }
      ],
      trustSignals: ["3,800+ Emergencies Solved", "Avg 34 Min Dispatch", "Zero Overtime Surcharges", "Licensed & Bonded #PL-89214", "2-Year Leak-Free Warranty"]
    };
  }

  // 3. DENTIST / MEDICAL / ORTHODONTICS
  if (lower.includes("dent") || lower.includes("clinic") || lower.includes("doctor") || lower.includes("teeth") || lower.includes("ortho")) {
    const brand = name.includes("Dental") || name.includes("Clinic") ? name : `${name} Gentle Dental`;
    const founderName = pOwner || "Dr. Elena Vance";
    const yearsText = pYears || "2010 (14 years in practice)";
    const complaintText = pComplaint || "Severe dental phobia, fear of painful injections, and shame from doctors lecturing patients who haven't visited in years.";
    const guaranteeText = pGuarantee || "100% Pain-free commitment with nitrous comfort menu; upfront insurance calculation so you never receive surprise bills.";
    const metricText = pMetric || "Average checkup: 40 mins • Emergency toothache relief in under 60 mins";

    return {
      category: "Dentistry & Comfort Care",
      brandName: brand,
      phone,
      address,
      palette: {
        primary: "#0D9488",    // Calming medical teal
        secondary: "#F0FDFA",  // Crisp ice mint
        background: "#FCFDFD",
        text: "#134E4A",       // Deep clinical slate-teal
        accent: "#2563EB"      // Trust blue
      },
      fonts: { heading: "Outfit", body: "Inter" },
      badge: "PAIN-FREE PROMISE • ZERO-JUDGMENT APPOINTMENTS",
      heroHeadline: `Root canals don't have to hurt. Nitrous oxide on every procedure. You'll sleep right through it.`,
      heroSubheadline: `Afraid of the dentist? You're not alone. Zero-anxiety appointments with ceiling Netflix, pain-free wand numbing, and warm blankets. No lecturing, ever.`,
      painPointBullet1: metricText,
      painPointBullet2: "Delta Dental, Cigna, MetLife, Aetna & BlueCross In-Network",
      painPointBullet3: guaranteeText,
      primaryCtaLabel: "Book Gentle Visit",
      primaryCtaUrl: "#contact",
      secondaryCtaLabel: `Call Desk: ${phone}`,
      secondaryCtaUrl: `tel:${phone.replace(/[^0-9]/g, "")}`,
      phoneCtaLabel: `Patient Care: ${phone}`,
      whyDifferent: {
        title: `Why ${brand} is Different`,
        badge: "MEET DR. VANCE",
        story: `${founderName} had severe dental trauma as a child. When she opened this practice in ${yearsText}, she dedicated it entirely to nervous patients who haven't seen a dentist in 5+ years because of fear or embarrassment. ${complaintText} Our clinic is designed like a relaxing spa, not a sterile hospital. We pause whenever you raise your hand, and we will never lecture you about missed cleanings.`,
        founderName: `${founderName}, DDS`,
        founderRole: `Lead Doctor & Patient Advocate (${yearsText})`,
        founderImage: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=800&q=80",
        promise: `Our patient guarantee: ${guaranteeText}`
      },
      services: [
        {
          title: "Step 1: Gentle 3D Scan (No Choking)",
          description: "Zero messy impression trays. Our 3D wand takes a painless digital map of your smile in 60 seconds. We show you your teeth in high-def 3D and only recommend what's essential.",
          tag: "STEP 1 • PAINLESS 3D SCAN",
          imageUrl: "https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 2: Zero-Pain Comfort Care",
          description: "Nitrous oxide comfort menu, ultra-quiet equipment, and gentle computer-assisted numbing. If you ever feel uneasy, just raise a hand and we pause instantly.",
          tag: "STEP 2 • ZERO-PAIN SEDATION",
          imageUrl: "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 3: A Smile That Lasts Decades",
          description: "Durable biocompatible porcelain restorations that match your natural teeth perfectly. We calculate your exact insurance co-pay before starting so you never get a surprise bill.",
          tag: "STEP 3 • LIFELONG SMILES",
          imageUrl: "https://images.unsplash.com/photo-1598256989800-fe5f95da9787?auto=format&fit=crop&w=800&q=80"
        }
      ],
      testimonials: [
        {
          quote: "I avoided the dentist for 7 years due to panic attacks. Dr. Vance gave me nitrous, put on my favorite show, and did two fillings without me feeling even a tiny pinch. I cried tears of relief on the drive home.",
          name: "Jessica M.",
          role: "Verified Patient (3 weeks ago)",
          rating: 5,
          timeframe: "3 weeks ago",
          highlight: "Zero pain after 7 years of dental fear"
        },
        {
          quote: "My front tooth broke at dinner on Friday night. They took me in Saturday morning, verified my insurance copay upfront ($120), and sculpted a porcelain crown so natural my wife couldn't tell which tooth was broken.",
          name: "Carlos B.",
          role: "Verified Patient (2 months ago)",
          rating: 5,
          timeframe: "2 months ago",
          highlight: "Emergency tooth fix in 90 minutes"
        }
      ],
      stats: [
        { value: "5,100+", label: "Happy Patients Treated" },
        { value: "96%", label: "Report Zero Discomfort" },
        { value: "4.9 ★", label: "410+ Verified Reviews" },
        { value: "$0", label: "Surprise Bills with Co-Pay Lock" }
      ],
      trustSignals: ["5,100+ Relaxed Patients", "96% Zero-Pain Rating", "Ceiling Netflix & Warm Blankets", "In-Network with Top 15 Insurers"]
    };
  }

  // 4. SALON / BEAUTY / HAIR / SPA
  if (lower.includes("salon") || lower.includes("hair") || lower.includes("beauty") || lower.includes("spa") || lower.includes("nail") || lower.includes("barber")) {
    const brand = name.includes("Salon") || name.includes("Studio") ? name : `${name} Hair Atelier`;
    const founderName = pOwner || "Maya Lin";
    const yearsText = pYears || "2015 (9 years styling)";
    const complaintText = pComplaint || "Walking out with an orange brassy dye job or an unwearable haircut because rushed stylists didn't listen.";
    const guaranteeText = pGuarantee || "10-day love-your-hair guarantee: come back for a free tweak anytime with zero awkwardness.";
    const metricText = pMetric || "15-minute consultation before scissors touch hair • 1-client-at-a-time policy";

    return {
      category: "Hair Atelier & Salon",
      brandName: brand,
      phone,
      address,
      palette: {
        primary: "#831843",    // Editorial plum
        secondary: "#FDF2F8",  // Champagne blush
        background: "#FFFDFD",
        text: "#3B0764",       // Velvet plum
        accent: "#D97706"      // Luxury gold
      },
      fonts: { heading: "Playfair Display", body: "Inter" },
      badge: "1-CLIENT-AT-A-TIME • 10-DAY LOVE-YOUR-HAIR GUARANTEE",
      heroHeadline: `Tired of walking out of the salon with a cut or color you secretly hate?`,
      heroSubheadline: `We spend 15 full minutes listening before scissors or dye touch your hair. No rushed appointments, no conveyor-belt styling, and hand-painted balayage that grows out naturally without harsh roots.`,
      painPointBullet1: metricText,
      painPointBullet2: "Ammonia-Free Organic Italian Pigments That Protect Hair Integrity",
      painPointBullet3: guaranteeText,
      primaryCtaLabel: "Book 1-on-1 Session",
      primaryCtaUrl: "#contact",
      secondaryCtaLabel: "View Real Client Work",
      secondaryCtaUrl: "#services",
      phoneCtaLabel: `Studio Desk: ${phone}`,
      whyDifferent: {
        title: `Why ${brand} is Different`,
        badge: "MEET OUR FOUNDER",
        story: `Most high-end salons double-book clients, leaving you sitting with foils while your stylist rushes between 3 other chairs. When ${founderName} opened this atelier in ${yearsText}, she banned that. ${complaintText} We book only one client at a time so you have our undivided attention, a fresh espresso, and an artist who treats your hair like a canvas.`,
        founderName: `${founderName}`,
        founderRole: `Master Colorist & Founder (${yearsText})`,
        founderImage: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
        promise: `Our client promise: ${guaranteeText}`
      },
      services: [
        {
          title: "Step 1: The 15-Minute Honest Consultation",
          description: "We analyze your skin undertone, natural curl texture, and morning styling routine. We tell you honestly what will work best for your lifestyle before scissors or foils touch a strand.",
          tag: "STEP 1 • DEEP CONSULTATION",
          imageUrl: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 2: Lived-In Color & Precision Cut",
          description: "Hand-painted foils and cruelty-free Italian botanical pigments that protect strand health. Dimensional lived-in highlights that still look seamless 12 weeks later.",
          tag: "STEP 2 • CUSTOM ARTISTRY",
          imageUrl: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 3: 10-Day Love-Your-Hair Guarantee",
          description: "Style it at home under your bathroom lighting. If you want a slight layer adjustment or tone tweak, come back within 10 days for a free adjustment. No awkwardness, ever.",
          tag: "STEP 3 • 10-DAY GUARANTEE",
          imageUrl: "https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=800&q=80"
        }
      ],
      testimonials: [
        {
          quote: "My previous salon over-bleached my hair into brittle straw. Maya restored my hair health over 3 sessions and gave me the most dimensional lived-in blonde. It still looked stunning 4 months later without harsh roots.",
          name: "Rachel L.",
          role: "Client for 2 years",
          rating: 5,
          timeframe: "Client for 2 years",
          highlight: "Saved over-bleached hair into gorgeous blonde"
        },
        {
          quote: "First time in 10 years a stylist actually cut my thick wavy hair dry so the curl pattern didn't shrink into an awkward triangle. Waking up and styling my hair takes 3 minutes now.",
          name: "Chloe S.",
          role: "Brooklyn, NY (1 month ago)",
          rating: 5,
          timeframe: "1 month ago",
          highlight: "Cuts that work for real life"
        }
      ],
      stats: [
        { value: "2,400+", label: "Custom Hair Colorings" },
        { value: "99%", label: "Client Love Rate" },
        { value: "1-on-1", label: "Zero Double-Booking" },
        { value: "10 Days", label: "Free Adjustment Window" }
      ],
      trustSignals: ["2,400+ Cuts & Colors", "1-on-1 Undivided Attention", "Ammonia-Free Organic Pigments", "10-Day Free Adjustment Guarantee"]
    };
  }

  // 5. RESTAURANT / BISTRO / DINING
  if (lower.includes("restaurant") || lower.includes("bistro") || lower.includes("pizza") || lower.includes("dining") || lower.includes("cafe") || lower.includes("bakery")) {
    const brand = name.includes("Bistro") || name.includes("Kitchen") ? name : `${name} Artisanal Kitchen`;
    const founderName = pOwner || "Marco Rossi";
    const yearsText = pYears || "2016 (8 years cooking)";
    const complaintText = pComplaint || "Frozen pre-made food, tiny overpriced portions, and rushed dining experiences.";
    const guaranteeText = pGuarantee || "100% scratch-made daily from certified organic local family farms.";
    const metricText = pMetric || "72-hour fermented sourdough • Pastas hand-rolled every morning";

    return {
      category: "Artisanal Kitchen & Wood-Fired Dining",
      brandName: brand,
      phone,
      address,
      palette: {
        primary: "#991B1B",    // Tuscan red
        secondary: "#FEF2F2",  // Warm rose
        background: "#FCFBF7", // Parchment
        text: "#1C1917",       // Charcoal stone
        accent: "#D97706"      // Amber
      },
      fonts: { heading: "Playfair Display", body: "Inter" },
      badge: "HAND-ROLLED SCRATCH PASTA • WOOD-FIRED SEASONAL CRAFT",
      heroHeadline: `Real food cooked slowly over oak embers. No microwaves. No shortcuts.`,
      heroSubheadline: `Savor hand-rolled pastas made each morning, 72-hour sourdough breads, and farm-fresh meats roasted in our wood-fired oven. Paired with natural wines from small growers.`,
      painPointBullet1: metricText,
      painPointBullet2: "Ingredients Sourced Weekly from 12 Certified Organic Family Farms",
      painPointBullet3: guaranteeText,
      primaryCtaLabel: "Reserve a Table",
      primaryCtaUrl: "#contact",
      secondaryCtaLabel: "Explore Today's Menu",
      secondaryCtaUrl: "#services",
      phoneCtaLabel: `Host Stand: ${phone}`,
      whyDifferent: {
        title: `Why ${brand} is Different`,
        badge: "OUR KITCHEN PHILOSOPHY",
        story: `When chef ${founderName} opened this kitchen in ${yearsText}, he refused to buy pre-made sauces or frozen dough. ${complaintText} We roll our pastas by hand at 6:00 AM every single morning, ferment our sourdough for 72 hours, and roast our meats over oak wood. When you eat here, you taste real food made with patience and love.`,
        founderName: `${founderName}`,
        founderRole: `Executive Chef & Founder (${yearsText})`,
        founderImage: "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80",
        promise: `Our food promise: ${guaranteeText}`
      },
      services: [
        {
          title: "Step 1: Scratch Sourcing (Organic Farms)",
          description: "We work directly with 12 local family farms. Our menu changes with the seasons because we only cook what was picked in the soil yesterday.",
          tag: "STEP 1 • LOCAL FARMS",
          imageUrl: "https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 2: Slow Fire & Wood Embers",
          description: "No microwaves or electric ovens. We cook with seasoned red oak and fruitwood embers to caramelize flavors naturally at 850°F.",
          tag: "STEP 2 • OAK WOOD FIRE",
          imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80"
        },
        {
          title: "Step 3: Unhurried Hospitality",
          description: "We never turn tables prematurely. Enjoy candlelit conversation, exceptional natural wines, and genuine hospitality where you are treated like family.",
          tag: "STEP 3 • UNRUSHED HOSPITALITY",
          imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80"
        }
      ],
      testimonials: [
        {
          quote: "The wood-fired sourdough and hand-rolled truffle tagliatelle were extraordinary. The service struck the perfect balance of warm hospitality and zero rush. Easily the best meal in the neighborhood.",
          name: "Anthony Moretti",
          role: "Local Diner (2 weeks ago)",
          rating: 5,
          timeframe: "2 weeks ago",
          highlight: "Real handmade pasta you can taste"
        },
        {
          quote: "Celebrated our 10-year anniversary here. Chef Marco sent over an incredible seasonal appetizer and personally checked on our table. An unforgettable evening.",
          name: "Rachel & Sam S.",
          role: "Local Diners (1 month ago)",
          rating: 5,
          timeframe: "1 month ago",
          highlight: "Flawless hospitality & atmosphere"
        }
      ],
      stats: [
        { value: "72 Hours", label: "Sourdough Fermentation" },
        { value: "12", label: "Local Family Farms" },
        { value: "4.9 ★", label: "850+ Diners on OpenTable" },
        { value: "100%", label: "Scratch-Cooked Daily" }
      ],
      trustSignals: ["100% Scratch-Made Daily", "Sourced from 12 Family Farms", "72-Hour Fermented Sourdough", "4.9★ on OpenTable"]
    };
  }

  // 6. DEFAULT CONTRACTOR / TRADES / HOME SERVICES (Overhauled from corporate speak!)
  const brand = name.includes("Contractor") || name.includes("Builders") ? name : `${name} Craftsman Group`;
  const founderName = pOwner || "Jim Morrison";
  const yearsText = pYears || "2008 (16 years in trades)";
  const complaintText = pComplaint || "Contractors who ghost you, blow past deadlines, and hit you with surprise change-order bills.";
  const guaranteeText = pGuarantee || "Guaranteed fixed price in writing: if we run into unexpected issues behind a wall, we eat the cost—not you.";
  const metricText = pMetric || "Daily photo walkthroughs by 5 PM • On-time completion guarantee";

  return {
    category: "Master Craftsman & Home Renovation",
    brandName: brand,
    phone,
    address,
    palette: {
      primary: "#1E3A8A",    // Deep reliable navy
      secondary: "#EFF6FF",  // Clean arctic tint
      background: "#FFFFFF",
      text: "#0F172A",       // Slate text
      accent: "#D97706"      // Warm amber
    },
    fonts: { heading: "Outfit", body: "Inter" },
    badge: "FIXED-PRICE CONTRACTS • DAILY PHOTO PROGRESS UPDATES",
    heroHeadline: `Tired of contractors who ghost you, blow past deadlines, and double the bill?`,
    heroSubheadline: `We give you a guaranteed fixed price in writing. If we run into an unexpected issue behind a wall, we eat the cost—not you. Daily photo walkthroughs so you always know what's happening.`,
    painPointBullet1: metricText,
    painPointBullet2: "Zero Upfront Material Markups with Itemized Written Contracts",
    painPointBullet3: guaranteeText,
    primaryCtaLabel: "Get a Fixed-Price Quote",
    primaryCtaUrl: "#contact",
    secondaryCtaLabel: `Call Our Team: ${phone}`,
    secondaryCtaUrl: `tel:${phone.replace(/[^0-9]/g, "")}`,
    phoneCtaLabel: `Project Desk: ${phone}`,
    whyDifferent: {
      title: `Why ${brand} is Different`,
      badge: "OUR CRAFTSMAN PLEDGE",
      story: `When ${founderName} started in construction in ${yearsText}, he saw contractors taking deposits and vanishing for weeks, or doubling the bill midway through. ${complaintText} We built our reputation on one promise: we show up every single day at 8:00 AM until your job is done, and the price we quote is the price you pay. No excuses.`,
      founderName: `${founderName}`,
      founderRole: `Master Builder & Founder (${yearsText})`,
      founderImage: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80",
      promise: `Our builder guarantee: ${guaranteeText}`
    },
    services: [
      {
        title: "Step 1: We Diagnose (Honestly)",
        description: "We inspect the problem thoroughly and give you a written, itemized price quote. No vague ballparks, no hidden surprises, and no sudden change orders later.",
        tag: "STEP 1 • HONEST INSPECTION",
        imageUrl: "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=800&q=80"
      },
      {
        title: "Step 2: We Fix It (Right)",
        description: "Experienced master craftspeople who show up at 8:00 AM sharp, protect your floors with drop cloths, and do the work right the first time. Daily progress photo updates.",
        tag: "STEP 2 • MASTER CRAFT",
        imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"
      },
      {
        title: "Step 3: We Stand Behind It",
        description: "Full 12-month written warranty on all craftsmanship. We don't accept your final payment until you walk the job with us and sign off 100% satisfied.",
        tag: "STEP 3 • FULL WARRANTY",
        imageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80"
      }
    ],
    testimonials: [
      {
        quote: "Three other contractors quoted $12,000 and warned the price might go up once they started demolition. Jim gave us a flat $8,400 contract, finished 2 days early, and the final invoice was exactly $8,400. Not a penny more.",
        name: "Marcus Vance",
        role: "Homeowner in Metro Hills (2 months ago)",
        rating: 5,
        timeframe: "2 months ago",
        highlight: "Exact contract price with zero surprises"
      },
      {
        quote: "A severe leak ruined the drywall in our kid's nursery. Jim had his crew here that morning, repaired the roof decking, hung new drywall, and sent photos at every stage. Flawless workmanship.",
        name: "Sarah Jenkins",
        role: "Property Owner (3 weeks ago)",
        rating: 5,
        timeframe: "3 weeks ago",
        highlight: "Daily photo updates & clean job site"
      }
    ],
    stats: [
      { value: "1,200+", label: "Completed Projects" },
      { value: "100%", label: "On-Budget Guarantee" },
      { value: "4.9 ★", label: "320+ Local Homeowners" },
      { value: "12 Mos", label: "Full Workmanship Warranty" }
    ],
    trustSignals: ["1,200+ Projects Completed", "Fixed-Price Guarantee", "Daily Photo Walkthroughs", "Licensed, Bonded & Insured", "12-Month Workmanship Warranty"]
  };
}

export function generateHighQualityIndustryWebsite(prompt: string, businessData?: any, personalization?: any): any {
  const profile = detectIndustryProfile(prompt, businessData, personalization);

  const result: any = {
    id: `proj_${Date.now()}`,
    name: profile.brandName,
    description: profile.heroSubheadline,
    colors: profile.palette,
    fonts: profile.fonts,
    sections: [
      {
        id: "sec-hero",
        type: "hero",
        title: profile.heroHeadline,
        subtitle: profile.badge,
        description: profile.heroSubheadline,
        layoutType: "split",
        primaryButton: {
          label: profile.primaryCtaLabel,
          url: profile.primaryCtaUrl
        },
        secondaryButton: {
          label: profile.secondaryCtaLabel,
          url: profile.secondaryCtaUrl
        },
        items: [
          {
            id: "pain-point-1",
            title: profile.painPointBullet1,
            description: profile.trustSignals[0] || "Top rated"
          },
          {
            id: "pain-point-2",
            title: profile.painPointBullet2,
            description: profile.trustSignals[1] || "Guaranteed"
          },
          {
            id: "pain-point-3",
            title: profile.painPointBullet3,
            description: profile.trustSignals[2] || "Licensed"
          }
        ]
      },
      {
        id: "sec-about",
        type: "about",
        title: profile.whyDifferent.title,
        subtitle: profile.whyDifferent.badge,
        description: profile.whyDifferent.story,
        layoutType: "split",
        primaryButton: {
          label: `Meet ${profile.whyDifferent.founderName}`,
          url: "#contact"
        },
        items: [
          {
            id: "about-founder",
            title: profile.whyDifferent.founderName,
            role: profile.whyDifferent.founderRole,
            description: profile.whyDifferent.promise,
            imageUrl: profile.whyDifferent.founderImage,
            quote: profile.whyDifferent.promise
          }
        ]
      },
      {
        id: "sec-services",
        type: "features",
        title: "How We Do Things Differently",
        subtitle: "PROBLEM → SOLUTION → GUARANTEE",
        description: `No guessing. No surprise invoices. We show you photos of what's broken and back every job with our ironclad guarantee.`,
        layoutType: "grid",
        items: profile.services.map((s, idx) => ({
          id: `srv-${idx + 1}`,
          title: s.title,
          description: s.description,
          subtitle: s.tag,
          imageUrl: s.imageUrl
        }))
      },
      {
        id: "sec-testimonials",
        type: "testimonials",
        title: "Real Customers, Real Problems Solved",
        subtitle: "VERIFIED STORIES WITH OUTCOMES",
        description: profile.trustSignals.join(" • "),
        layoutType: "grid",
        items: profile.testimonials.map((t, idx) => ({
          id: `tst-${idx + 1}`,
          name: t.name,
          role: t.role,
          quote: t.quote,
          description: t.quote
        }))
      },
      {
        id: "sec-contact",
        type: "contact",
        title: "Ready for Honest, Dependable Service?",
        subtitle: "GET IN TOUCH TODAY",
        description: `Fill out the short form below for an instant callback, or call our shop directly at ${profile.phone}.`,
        primaryButton: {
          label: "Request Instant Callback",
          url: "#contact"
        },
        items: [
          { id: "c1", title: "Direct Phone", description: profile.phone },
          { id: "c2", title: "Service Area", description: profile.address },
          { id: "c3", title: "Our Promise", description: profile.whyDifferent.promise }
        ]
      }
    ]
  };

  result.html = renderCompleteStandaloneHtml(result);
  return result;
}

/**
 * Generate a complete, self-contained, production-ready HTML5 file
 * with responsive inline CSS, semantic tags, and working mobile click handlers.
 */
export function renderCompleteStandaloneHtml(project: any): string {
  if (project?.html && typeof project.html === "string" && project.html.includes("<html") && project.html.includes("</html>")) {
    return project.html;
  }
  const profile = detectIndustryProfile(project.name || "Business", { name: project.name, phone: "(800) 555-0199" });
  const p = project.colors || profile.palette;
  const primary = p.primary || "#0284C7";
  const secondary = p.secondary || "#F0F9FF";
  const bg = p.background || "#FFFFFF";
  const text = p.text || "#0F172A";
  const accent = p.accent || "#EA580C";

  const heroSec = project.sections?.find((s: any) => s.type === "hero") || project.sections?.[0];
  const aboutSec = project.sections?.find((s: any) => s.type === "about");
  const servicesSec = project.sections?.find((s: any) => s.type === "features");
  const testSec = project.sections?.find((s: any) => s.type === "testimonials");
  const contactSec = project.sections?.find((s: any) => s.type === "contact");

  const heroTitle = heroSec?.title || profile.heroHeadline;
  const heroBadge = heroSec?.subtitle || profile.badge;
  const heroDesc = heroSec?.description || profile.heroSubheadline;
  const primaryCta = heroSec?.primaryButton?.label || profile.primaryCtaLabel;
  const primaryUrl = heroSec?.primaryButton?.url || profile.primaryCtaUrl;
  const secondaryCta = heroSec?.secondaryButton?.label || profile.secondaryCtaLabel;
  const secondaryUrl = heroSec?.secondaryButton?.url || profile.secondaryCtaUrl;

  const services = servicesSec?.items || profile.services;
  const testimonials = testSec?.items || profile.testimonials;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0">
  <title>${project.name || "Official Website"} | Honest, Dependable Service</title>
  <meta name="description" content="${(heroDesc || '').replace(/"/g, '&quot;')}">
  
  <meta name="theme-color" content="${primary}">
  <meta name="mobile-web-app-capable" content="yes">
  
  <style>
    /* Reset & Base Fonts */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; font-size: 16px; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: ${bg};
      color: ${text};
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    
    .container {
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      padding: 0 1.25rem;
    }
    
    /* Header & Navigation */
    header {
      position: sticky;
      top: 0;
      z-index: 100;
      background-color: rgba(255, 255, 255, 0.98);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      padding: 0.875rem 0;
    }
    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .logo {
      font-size: 1.25rem;
      font-weight: 800;
      color: ${text};
      text-decoration: none;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .logo-badge {
      display: inline-block;
      width: 10px;
      height: 10px;
      background: ${primary};
      border-radius: 50%;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .phone-link {
      color: ${primary};
      text-decoration: none;
      font-weight: 700;
      font-size: 0.875rem;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }
    .phone-link:hover { text-decoration: underline; }
    
    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-weight: 700;
      font-size: 0.9375rem;
      padding: 0.875rem 1.75rem;
      border-radius: 0.75rem;
      text-decoration: none;
      cursor: pointer;
      transition: all 0.2s ease-in-out;
      border: 1px solid transparent;
      min-height: 48px;
    }
    .btn-primary {
      background-color: ${primary};
      color: #FFFFFF;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
    }
    .btn-primary:hover {
      opacity: 0.92;
      transform: translateY(-1px);
    }
    .btn-secondary {
      background-color: ${secondary};
      color: ${text};
      border-color: rgba(15, 23, 42, 0.1);
    }
    .btn-secondary:hover {
      background-color: rgba(15, 23, 42, 0.05);
    }
    .btn-phone {
      background-color: ${accent};
      color: #FFFFFF;
      box-shadow: 0 4px 14px rgba(217, 119, 6, 0.25);
    }
    .btn-phone:hover {
      opacity: 0.94;
    }

    /* Hero Section */
    .hero {
      padding: 3.5rem 0 3rem;
      background: linear-gradient(180deg, ${secondary} 0%, ${bg} 100%);
      border-bottom: 1px solid rgba(15, 23, 42, 0.06);
    }
    .hero-badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 0.35rem 0.85rem;
      background-color: #FFFFFF;
      color: ${primary};
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 9999px;
      margin-bottom: 1.25rem;
    }
    .hero h1 {
      font-size: 2.25rem;
      font-weight: 900;
      line-height: 1.18;
      letter-spacing: -0.03em;
      color: ${text};
      margin-bottom: 1.25rem;
      max-width: 48rem;
    }
    .hero p {
      font-size: 1.125rem;
      color: rgba(15, 23, 42, 0.82);
      line-height: 1.65;
      margin-bottom: 1.75rem;
      max-width: 42rem;
    }
    .hero-cta-group {
      display: flex;
      flex-wrap: wrap;
      gap: 0.875rem;
      margin-bottom: 2rem;
    }
    
    /* Pain Point Relief Bullets */
    .hero-bullets {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.75rem;
      max-width: 42rem;
      margin-top: 1rem;
    }
    @media (min-width: 640px) {
      .hero-bullets {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    .bullet-item {
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      font-size: 0.875rem;
      font-weight: 600;
      color: ${text};
      background: #FFFFFF;
      padding: 0.875rem;
      border-radius: 0.75rem;
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 2px 4px rgba(0,0,0,0.02);
    }
    .bullet-check {
      color: #10B981;
      font-weight: 900;
      flex-shrink: 0;
    }

    /* Founder / Story Section */
    .story-section {
      padding: 4.5rem 0;
      background-color: #FFFFFF;
      border-bottom: 1px solid rgba(15, 23, 42, 0.06);
    }
    .story-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 2.5rem;
      align-items: center;
    }
    @media (min-width: 840px) {
      .story-grid {
        grid-template-columns: 1.2fr 1fr;
      }
    }
    .story-card {
      background: ${secondary};
      border-radius: 1.5rem;
      padding: 2rem;
      border: 1px solid rgba(15, 23, 42, 0.06);
    }
    .story-badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${primary};
      margin-bottom: 0.75rem;
    }
    .story-title {
      font-size: 1.75rem;
      font-weight: 800;
      color: ${text};
      margin-bottom: 1.25rem;
      line-height: 1.25;
    }
    .story-text {
      font-size: 1rem;
      line-height: 1.75;
      color: rgba(15, 23, 42, 0.85);
      margin-bottom: 1.5rem;
    }
    .founder-box {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding-top: 1.25rem;
      border-top: 1px solid rgba(15, 23, 42, 0.1);
    }
    .founder-avatar {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      object-fit: cover;
      border: 2px solid ${primary};
    }
    .founder-name {
      font-weight: 800;
      font-size: 1rem;
      color: ${text};
    }
    .founder-role {
      font-size: 0.8125rem;
      color: rgba(15, 23, 42, 0.6);
    }

    /* Stats Bar */
    .stats-bar {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1rem;
      background: ${text};
      color: #FFFFFF;
      padding: 2rem;
      border-radius: 1.25rem;
      margin: 3rem 0;
    }
    @media (min-width: 640px) {
      .stats-bar {
        grid-template-columns: repeat(4, 1fr);
      }
    }
    .stat-item {
      text-align: center;
    }
    .stat-val {
      font-size: 1.75rem;
      font-weight: 900;
      color: #FFFFFF;
      margin-bottom: 0.25rem;
    }
    .stat-lbl {
      font-size: 0.8125rem;
      color: rgba(255, 255, 255, 0.7);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    /* Section Styles */
    .section {
      padding: 4.5rem 0;
    }
    .section-header {
      text-align: center;
      max-width: 42rem;
      margin: 0 auto 3rem;
    }
    .section-badge {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${primary};
      margin-bottom: 0.75rem;
    }
    .section-header h2 {
      font-size: 2rem;
      font-weight: 800;
      color: ${text};
      margin-bottom: 0.75rem;
      letter-spacing: -0.02em;
    }
    .section-header p {
      font-size: 1rem;
      color: rgba(15, 23, 42, 0.7);
    }
    
    /* 3-Step Service Journey Grid */
    .services-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
    @media (min-width: 768px) {
      .services-grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    .service-card {
      background: #FFFFFF;
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 1.25rem;
      overflow: hidden;
      display: flex;
      flex-col;
      flex-direction: column;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .service-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
    }
    .service-image {
      width: 100%;
      height: 200px;
      object-fit: cover;
      background-color: #E2E8F0;
    }
    .service-content {
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      flex-grow: 1;
    }
    .service-tag {
      font-size: 0.6875rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: ${primary};
      text-transform: uppercase;
      margin-bottom: 0.5rem;
    }
    .service-title {
      font-size: 1.2rem;
      font-weight: 800;
      color: ${text};
      margin-bottom: 0.75rem;
    }
    .service-desc {
      font-size: 0.9375rem;
      color: rgba(15, 23, 42, 0.75);
      line-height: 1.6;
      margin-bottom: 1.25rem;
      flex-grow: 1;
    }
    
    /* Testimonials */
    .testimonials-section {
      background-color: ${secondary};
      padding: 4.5rem 0;
      border-top: 1px solid rgba(15, 23, 42, 0.06);
      border-bottom: 1px solid rgba(15, 23, 42, 0.06);
    }
    .testimonials-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
    @media (min-width: 768px) {
      .testimonials-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    .testimonial-card {
      background: #FFFFFF;
      padding: 2rem;
      border-radius: 1.25rem;
      border: 1px solid rgba(15, 23, 42, 0.06);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
    }
    .rating-stars {
      color: #F59E0B;
      font-size: 1.125rem;
      margin-bottom: 1rem;
      letter-spacing: 0.1em;
    }
    .testimonial-quote {
      font-size: 1rem;
      line-height: 1.7;
      color: ${text};
      margin-bottom: 1.25rem;
      font-style: italic;
    }
    .testimonial-author {
      font-weight: 800;
      font-size: 0.9375rem;
      color: ${text};
    }
    .testimonial-role {
      font-size: 0.8125rem;
      color: rgba(15, 23, 42, 0.6);
      font-weight: 600;
    }
    
    /* Contact Form */
    .contact-container {
      max-width: 36rem;
      margin: 0 auto;
      background: #FFFFFF;
      padding: 2rem;
      border-radius: 1.25rem;
      border: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.04);
    }
    .form-group {
      margin-bottom: 1.25rem;
    }
    .form-group label {
      display: block;
      font-size: 0.875rem;
      font-weight: 700;
      color: ${text};
      margin-bottom: 0.5rem;
    }
    .form-control {
      width: 100%;
      padding: 0.875rem 1rem;
      font-size: 0.9375rem;
      border: 1px solid rgba(15, 23, 42, 0.15);
      border-radius: 0.625rem;
      background-color: #F8FAFC;
      color: ${text};
      font-family: inherit;
    }
    .form-control:focus {
      outline: none;
      border-color: ${primary};
      background-color: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15);
    }
    textarea.form-control {
      resize: vertical;
      min-height: 100px;
    }
    .form-success-box {
      display: none;
      background: #ECFDF5;
      border: 1px solid #A7F3D0;
      color: #065F46;
      padding: 1rem;
      border-radius: 0.75rem;
      font-weight: 600;
      font-size: 0.9375rem;
      text-align: center;
      margin-top: 1rem;
    }
    
    /* Footer */
    footer {
      background-color: #0F172A;
      color: rgba(255, 255, 255, 0.7);
      padding: 3rem 0;
      font-size: 0.875rem;
      text-align: center;
    }
    footer a { color: #FFFFFF; text-decoration: none; }
    
    /* Mobile Call Bar */
    .mobile-call-bar {
      display: block;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 99;
      background: rgba(255, 255, 255, 0.98);
      backdrop-filter: blur(8px);
      padding: 0.75rem 1rem;
      border-top: 1px solid rgba(15, 23, 42, 0.1);
      box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
    }
    @media (min-width: 640px) {
      .mobile-call-bar { display: none; }
    }
  </style>
</head>
<body>

  <!-- Header -->
  <header>
    <div class="container header-inner">
      <a href="#" class="logo">
        <span class="logo-badge"></span>
        ${project.name || "Business"}
      </a>
      <div class="header-actions">
        <a href="tel:${profile.phone.replace(/[^0-9]/g, "")}" class="phone-link">
          📞 ${profile.phone}
        </a>
        <a href="#contact" class="btn btn-primary" style="display: none;">
          Request Service
        </a>
      </div>
    </div>
  </header>

  <!-- Hero Section -->
  <section class="hero">
    <div class="container">
      <span class="hero-badge">${heroBadge}</span>
      <h1>${heroTitle}</h1>
      <p>${heroDesc}</p>
      
      <div class="hero-cta-group">
        <a href="${primaryUrl}" class="btn btn-primary">
          ${primaryCta}
        </a>
        <a href="${secondaryUrl}" class="btn btn-secondary">
          ${secondaryCta}
        </a>
      </div>

      <!-- Fear & Pain Point Relief Bullets -->
      <div class="hero-bullets">
        <div class="bullet-item">
          <span class="bullet-check">✓</span>
          <span>${profile.painPointBullet1}</span>
        </div>
        <div class="bullet-item">
          <span class="bullet-check">✓</span>
          <span>${profile.painPointBullet2}</span>
        </div>
        <div class="bullet-item">
          <span class="bullet-check">✓</span>
          <span>${profile.painPointBullet3}</span>
        </div>
      </div>
    </div>
  </section>

  <!-- Why We Do This Different / Founder Story Section -->
  <section class="story-section" id="about">
    <div class="container">
      <div class="story-grid">
        <div>
          <span class="story-badge">${aboutSec?.subtitle || profile.whyDifferent.badge}</span>
          <h2 class="story-title">${aboutSec?.title || profile.whyDifferent.title}</h2>
          <p class="story-text">${aboutSec?.description || profile.whyDifferent.story}</p>
          
          <div class="founder-box">
            <img src="${profile.whyDifferent.founderImage}" alt="${profile.whyDifferent.founderName}" class="founder-avatar" />
            <div>
              <div class="founder-name">${profile.whyDifferent.founderName}</div>
              <div class="founder-role">${profile.whyDifferent.founderRole}</div>
            </div>
          </div>
        </div>

        <div class="story-card">
          <span class="story-badge">OUR GUARANTEE TO YOU</span>
          <h3 style="font-size: 1.25rem; font-weight: 800; color: ${text}; margin-bottom: 0.75rem;">
            "We only recommend what you actually need."
          </h3>
          <p style="font-size: 0.9375rem; color: rgba(15,23,42,0.8); line-height: 1.65; margin-bottom: 1.25rem;">
            ${profile.whyDifferent.promise}
          </p>
          <a href="#contact" class="btn btn-primary" style="width: 100%;">
            Speak Directly with ${profile.whyDifferent.founderName.split(' ')[0]}
          </a>
        </div>
      </div>

      <!-- Live Real Stats Bar -->
      <div class="stats-bar">
        ${profile.stats.map(s => `
          <div class="stat-item">
            <div class="stat-val">${s.value}</div>
            <div class="stat-lbl">${s.label}</div>
          </div>
        `).join("")}
      </div>
    </div>
  </section>

  <!-- 3-Step Service Journey Section -->
  <section id="services" class="section">
    <div class="container">
      <div class="section-header">
        <span class="section-badge">PROBLEM → SOLUTION → GUARANTEE</span>
        <h2>How We Do Things Differently</h2>
        <p>No guessing. No surprise invoices. We take photos of what's broken and back every repair with our guarantee.</p>
      </div>

      <div class="services-grid">
        ${services.map((s: any, idx: number) => `
          <div class="service-card">
            ${s.imageUrl ? `<img src="${s.imageUrl}" alt="${s.title}" class="service-image" loading="lazy" />` : ''}
            <div class="service-content">
              <div class="service-tag">${s.subtitle || s.tag || `STEP ${idx + 1}`}</div>
              <h3 class="service-title">${s.title}</h3>
              <p class="service-desc">${s.description || ''}</p>
              <a href="#contact" style="color: ${primary}; font-weight: 700; text-decoration: none; font-size: 0.875rem; margin-top: auto;">
                Inquire About Service →
              </a>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  </section>

  <!-- Testimonials -->
  <section class="testimonials-section">
    <div class="container">
      <div class="section-header">
        <span class="section-badge">VERIFIED CLIENT REVIEWS</span>
        <h2>Real Customers, Real Problems Solved</h2>
        <p>${profile.trustSignals.join(" • ")}</p>
      </div>

      <div class="testimonials-grid">
        ${testimonials.map((t: any) => `
          <div class="testimonial-card">
            <div class="rating-stars">★★★★★</div>
            <p class="testimonial-quote">"${t.quote || t.description || 'Fast, courteous, and completely honest.'}"</p>
            <div class="testimonial-author">${t.name}</div>
            <div class="testimonial-role">${t.role || 'Verified Customer'}</div>
          </div>
        `).join("")}
      </div>
    </div>
  </section>

  <!-- Contact Section -->
  <section id="contact" class="section">
    <div class="container">
      <div class="section-header">
        <span class="section-badge">ZERO PRESSURE INQUIRY</span>
        <h2>Ready for Honest Answers & Fair Prices?</h2>
        <p>Fill out the form below for a rapid callback, or call us directly at <strong>${profile.phone}</strong>.</p>
      </div>

      <div class="contact-container">
        <form id="standaloneForm" onsubmit="event.preventDefault(); document.getElementById('formSuccess').style.display='block'; this.reset();">
          <div class="form-group">
            <label for="fullName">Your Full Name</label>
            <input type="text" id="fullName" class="form-control" placeholder="John Doe" required>
          </div>

          <div class="form-group">
            <label for="phone">Phone Number</label>
            <input type="tel" id="phone" class="form-control" placeholder="(555) 000-0000" required>
          </div>

          <div class="form-group">
            <label for="email">Email Address</label>
            <input type="email" id="email" class="form-control" placeholder="john@example.com" required>
          </div>

          <div class="form-group">
            <label for="notes">What's happening? (Describe your problem in plain English)</label>
            <textarea id="notes" class="form-control" placeholder="E.g., Strange squealing noise when braking, pipe leaking under kitchen sink, or need consultation..."></textarea>
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 0.5rem;">
            Submit Request for Free Advice & Estimate
          </button>
          
          <div id="formSuccess" class="form-success-box">
            ✓ Thank you! We received your request. A team member will call you shortly.
          </div>
        </form>
      </div>
    </div>
  </section>

  <!-- Footer -->
  <footer>
    <div class="container">
      <p style="font-weight: 700; color: #FFFFFF; margin-bottom: 0.5rem;">${project.name || "Business"}</p>
      <p style="margin-bottom: 1rem;">${profile.address} • Call: <a href="tel:${profile.phone.replace(/[^0-9]/g, "")}">${profile.phone}</a></p>
      <p style="font-size: 0.75rem; opacity: 0.6;">© ${new Date().getFullYear()} ${project.name || "Business"}. All rights reserved.</p>
    </div>
  </footer>

  <!-- Sticky Mobile Bottom Call Bar -->
  <div class="mobile-call-bar">
    <div style="display: flex; gap: 0.75rem;">
      <a href="tel:${profile.phone.replace(/[^0-9]/g, "")}" class="btn btn-phone" style="flex: 1; padding: 0.625rem; font-size: 0.875rem;">
        📞 Call Now
      </a>
      <a href="#contact" class="btn btn-primary" style="flex: 1; padding: 0.625rem; font-size: 0.875rem;">
        Book Online
      </a>
    </div>
  </div>

</body>
</html>`;
}
