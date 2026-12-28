import type { Lang } from "./prefs";

/** Taglish for the customer and cleaner apps, looked up by the English text. Text without an entry stays in English. */
const FIL: Record<string, string> = {
  // Shared
  "Go back": "Bumalik", "Close": "Isara", "Back": "Bumalik", "Change": "Palitan", "Continue": "Magpatuloy", "Saving…": "Sine-save…",
  "Request sent": "Naipadala na", "Confirmed": "Confirmed", "On the way": "Papunta na", "In progress": "Ginagawa na", "Done": "Tapos na", "Cancelled": "Cancelled",
  "Main": "Pangunahing menu",
  // Home and services
  "Add your condo unit": "Idagdag ang condo unit mo", "Your profile": "Profile mo", "What do you need, {name}?": "Ano’ng kailangan mo, {name}?",
  "Search services": "Maghanap ng service", "Search plumbing, aircon": "Hanapin: plumbing, aircon", "Services": "Mga service",
  "Prices for your {size}": "Presyo para sa {size} mo", "Prices for a {size}": "Presyo para sa {size}",
  
  "Every cleaner passes an ID and NBI clearance check.": "Bawat cleaner ay na-check ang ID at NBI clearance.",
  "Service not available": "Hindi available ang service", "See the price for your unit size": "Tingnan ang presyo para sa laki ng unit mo", "What we do": "Ano’ng gagawin namin",
  "Cleaners bring their own tools and supplies. Someone should be home to let them in.": "May dalang sariling gamit ang cleaner. Dapat may tao sa bahay para papasukin sila.",
  "Choose a schedule": "Pumili ng schedule",
  "They bring their own tools. Someone should be home to let them in.": "May dala silang sariling gamit. Dapat may tao sa bahay para papasukin sila.",
  "Plumbing": "Plumbing", "Leaks, clogs and faucets. Parts not included": "Tagas, bara at gripo. Hindi kasama ang piyesa", "Find and fix small leaks": "Hanapin at ayusin ang maliliit na tagas", "Unclog sinks, drains and toilets": "Tanggal-bara sa lababo, drain at toilet",
  "Replace faucets and bidet hoses": "Palit ng gripo at bidet hose", "Test the water flow": "I-test ang daloy ng tubig", "Dry and tidy the area": "Tuyuin at ayusin ang paligid",
  "Aircon cleaning": "Linis ng aircon", "1 aircon for Studio, 2 for 1BR, 3 for 2BR, 4 for 3BR": "1 aircon sa Studio, 2 sa 1BR, 3 sa 2BR, 4 sa 3BR", "Wash the filters and cover": "Hugas ng filters at cover", "Clean the coils and blower": "Linis ng coils at blower",
  "Flush the drain line": "Banlaw ng drain line", "Protect the wall and floor": "Takpan ang dingding at sahig", "Check that it cools well": "I-check kung malamig na ulit",
  "Small repairs": "Maliliit na repair", "Shelves, doors, hinges and locks. Parts not included": "Shelves, pinto, bisagra at lock. Hindi kasama ang piyesa", "Mount shelves, TVs and curtain rods": "Kabit ng shelves, TV at curtain rod", "Fix doors, hinges and drawers": "Ayos ng pinto, bisagra at drawer",
  "Replace knobs and locks": "Palit ng doorknob at lock", "Reseal sinks and showers": "Bagong sealant sa lababo at shower", "Clean up after the work": "Linis pagkatapos ng trabaho",
  "Furniture assembly": "Pagbuo ng furniture", "Up to 2 pieces for Studio, 3 for 1BR, 4 for 2BR, 5 for 3BR": "Hanggang 2 piraso sa Studio, 3 sa 1BR, 4 sa 2BR, 5 sa 3BR", "Check that all parts are there": "I-check kung kumpleto ang parts", "Build beds, cabinets, desks and shelves": "Buo ng kama, cabinet, desk at shelves",
  "Level it and tighten everything": "Ipantay at higpitan lahat", "Move it to where you want it": "Ilagay kung saan mo gusto", "Gather the boxes for disposal": "Ipunin ang mga kahon para itapon",
  "Sofa and mattress": "Sofa at kutson", "Stains, dust and odors. Dries in 4 to 8 hours": "Mantsa, alikabok at amoy. Matutuyo sa 4 hanggang 8 oras", "Vacuum dust and crumbs": "Vacuum ng alikabok at mumo", "Treat stains": "Tanggal-mantsa", "Shampoo the fabric": "Shampoo ng tela", "Extract the dirt and water": "Higop ng dumi at tubig", "Remove odors": "Tanggal-amoy",
  "Paint touch-ups": "Retoke ng pintura", "Small holes, marks and scuffs. You provide the paint": "Maliliit na butas, marka at gasgas. Ikaw ang bahala sa pintura", "Cover floors and furniture": "Takpan ang sahig at furniture", "Fill small holes and cracks": "Tapal sa maliliit na butas at bitak", "Sand the wall smooth": "Liha ng dingding", "Paint to match the wall": "Pinturang kakulay ng dingding",
  "Weekly upkeep for a lived-in unit": "Lingguhang linis para sa unit na tinitirhan", "Grout, corners and behind furniture": "Grout, mga sulok at likod ng furniture",
  "Empty unit, ready for turnover": "Bakanteng unit, ready na for turnover", "Fine dust, paint specks and debris": "Pinong alikabok, tilamsik ng pintura at debris",
  "Sweep and mop all floors": "Walis at mop sa lahat ng sahig", "Dust surfaces and shelves": "Punas ng alikabok sa surfaces at shelves", "Wipe kitchen counters and stove": "Punas sa kitchen counter at kalan",
  "Scrub toilet, sink and shower": "Kuskos sa toilet, lababo at shower", "Make beds and take out trash": "Ayos ng kama at tapon ng basura", "Everything in Regular clean": "Lahat ng nasa Regular clean",
  "Scrub tile grout and shower glass": "Kuskos sa grout ng tiles at shower glass", "Degrease stove and range hood": "Tanggal-sebo sa kalan at range hood", "Clean behind movable furniture": "Linis sa likod ng nauusog na furniture",
  "Wipe doors, switches and baseboards": "Punas sa pinto, switch at baseboard", "Full deep clean of an empty unit": "Buong deep clean ng bakanteng unit", "Inside cabinets and closets": "Loob ng cabinets at closets",
  "Inside windows and tracks": "Loob ng bintana at mga riles nito", "Remove tape and light marks": "Tanggal ng tape at mga bahid", "Photos for your turnover report": "Photos para sa turnover report mo",
  "Vacuum fine construction dust": "Vacuum ng pinong construction dust", "Remove paint and cement specks": "Tanggal ng tilamsik ng pintura at semento", "Wipe walls, lights and vents": "Punas sa pader, ilaw at vents",
  "Polish floors and glass": "Pakintab ng sahig at salamin", "Bag light debris for disposal": "Supot ng magaang debris para itapon",
  "Inside fridge": "Loob ng ref", "Inside oven": "Loob ng oven", "Inside windows": "Loob ng bintana", "Wash and fold": "Laba at tupi", "Sofa vacuum": "Vacuum ng sofa", "Balcony": "Balcony",
  // Booking
  "Choose your unit": "Piliin ang unit mo", "Any extras?": "May idadagdag ka ba?", "Pick a date and time": "Pumili ng araw at oras", "Review your booking": "I-check ang booking mo", "{n} of {all}": "{n} sa {all}",
  "Crossed-out times would finish after 9 PM.": "Ang mga oras na may guhit ay matatapos lampas 9 PM.", "Add a unit": "Magdagdag ng unit",
  "Tell us where to send your cleaner. You only need to do this once.": "Sabihin kung saan pupunta ang cleaner. Isang beses mo lang ’to gagawin.",
  "Access notes for your cleaner": "Access notes para sa cleaner mo", "Unit": "Unit", "Schedule": "Schedule", "Estimated time": "Tinatayang tagal", "Payment": "Bayad", "Cash after the job": "Cash pagkatapos ng trabaho", "Total": "Total",
  "Change unit": "Palitan ang unit", "Change schedule": "Palitan ang schedule",
  "You can reschedule or cancel for free until your cleaner is on the way.": "Libre ang reschedule o cancel hangga’t hindi pa papunta ang cleaner mo.",
  "Booking…": "Nagbu-book…", "Add a unit first": "Magdagdag muna ng unit", "Confirm booking": "I-confirm ang booking", "Pick a time": "Pumili ng oras",
  "Cleaners can now see your booking for {unit}. We’ll tell you when one takes it.": "Nakikita na ng cleaners ang booking mo para sa {unit}. Sasabihan ka namin kapag may kumuha na.", "{service}, {price} in cash": "{service}, {price} na cash", "Booking {number}": "Booking {number}",
  "View booking": "Tingnan ang booking", "Back to home": "Bumalik sa home",
  // Bookings
  "Upcoming": "Paparating", "Past": "Nakaraan", "Unit {number}": "Unit {number}", "Book again": "Mag-book ulit", "Rate": "I-rate", "You rated {n} of 5": "{n} sa 5 ang rating mo",
  "See services": "Tingnan ang services",
  "your cleaner": "ang cleaner mo", "You rated {who} {n} out of 5": "{n} sa 5 ang rating mo kay {who}", "How did {who} do?": "Kumusta ang trabaho ni {who}?", "How did your cleaner do?": "Kumusta ang trabaho ng cleaner mo?",
  "You rated your cleaner {n} out of 5": "{n} sa 5 ang rating mo sa cleaner mo", "{n} stars": "{n} stars", "Review": "Review", "What went well? (optional)": "Ano’ng nagustuhan mo? (optional)", "Thanks for the rating": "Salamat sa rating", "Sending…": "Ipinapadala…", "Send rating": "Ipadala ang rating",
  "Booking": "Booking", "No cleaner": "Walang cleaner", "Finding your cleaner": "Hinahanapan ka ng cleaner", "Approved by our team": "Approved ng team namin",
  "This booking was cancelled. You were not charged.": "Na-cancel ang booking na ito. Wala kang babayaran.",
  "We’re looking for your cleaner": "Hinahanapan ka namin ng cleaner", "You have a cleaner": "May cleaner ka na", "Your cleaner is heading to your building": "Papunta na sa building mo ang cleaner", "Work has started in your unit": "Nagsimula na ang trabaho sa unit mo", "All finished. Pay in cash and leave a rating": "Tapos na. Magbayad ng cash at mag-iwan ng rating",
  "Photos": "Photos", "Before": "Bago", "After": "Pagkatapos", "Extras: {list}": "Dagdag: {list}", "Reschedule": "I-reschedule", "Cancel booking": "I-cancel ang booking", "Pick a new time": "Pumili ng bagong oras",
  "Booking moved": "Nailipat ang booking", "Moving…": "Inililipat…", "Move to {when}": "Ilipat sa {when}", "Cancel this booking?": "I-cancel ang booking na ’to?", "There’s no fee.": "Walang bayad ang pag-cancel.", "Keep it": "’Wag na", "Booking cancelled": "Na-cancel ang booking", "Cancelling…": "Kina-cancel…",
  // Notifications
  "Mark all read": "Nabasa lahat", "Unread": "Hindi pa nababasa", "Refreshing…": "Nire-refresh…", "You’re offline. Check your connection.": "Offline ka. I-check ang connection mo.", "Just now": "Ngayon lang",
  "Your cleaner is on the way": "Papunta na ang cleaner mo", "Work has started": "Nagsimula na ang trabaho", "Your booking is done": "Tapos na ang booking mo", "Cleaning has started": "Nagsimula na ang linis", "Your clean is done": "Tapos na ang linis", "Please pay in cash and leave a rating.": "Magbayad ng cash at mag-iwan ng rating.",
  "You were not charged.": "Wala kang babayaran.", "We’re finding you a new cleaner": "Hinahanapan ka namin ng bagong cleaner", "Your date and time stay the same.": "Pareho pa rin ang araw at oras mo.", "Your cleaner can’t make it. Your booking stays on the same day and time, so you don’t need to book again.": "Hindi makakapunta ang cleaner mo. Tuloy pa rin ang booking mo sa parehong araw at oras, kaya hindi mo na kailangang mag-book ulit.",
  "No cleaner could take your booking": "Walang cleaner na nakakuha ng booking mo", "You were not charged. Please book another time.": "Wala kang babayaran. Mag-book sa ibang oras.", "We’re sorry, we couldn’t do this booking. You were not charged.": "Pasensya na, hindi namin nagawa ang booking na ’to. Wala kang babayaran.", "We’re sorry, we couldn’t do this clean. You were not charged.": "Pasensya na, hindi namin nagawa ang linis na ’to. Wala kang babayaran.",
  // Empty lists
  "Nothing booked yet": "Wala ka pang booking", "Pick a service and we’ll send a cleaner to your unit.": "Pumili ng service at magpapadala kami ng cleaner sa unit mo.", "No past bookings yet": "Wala pang nakaraang booking", "Your finished and cancelled bookings will show here.": "Dito lalabas ang mga natapos at na-cancel na booking.",
  "We can’t find this booking": "Hindi namin makita ang booking na ’to", "It may be older than the bookings we show here.": "Baka mas luma na ito sa mga booking na nandito.", "No notifications yet": "Wala pang notifications", "We’ll tell you here when something changes with a booking.": "Dito ka namin sasabihan kapag may nagbago sa booking mo.",
  "No match for “{q}”": "Walang tugma sa “{q}”", "Try “aircon” or “sofa”, or see every service.": "Subukan ang “aircon” o “sofa”, o tingnan lahat ng service.", "Clear search": "Burahin ang search", "No services right now": "Walang service sa ngayon", "We’re updating our menu. Please check back soon.": "Ina-update namin ang menu. Balik ka ulit soon.",
  "We don’t offer this right now": "Hindi namin ito ino-offer sa ngayon", "Go back to see our other services.": "Bumalik para makita ang iba pang service.", "No units yet": "Wala ka pang unit", "No extras right now": "Walang extras sa ngayon", "You can continue without any.": "Puwede kang magpatuloy kahit wala nito.", "No buildings yet": "Wala pang building", "We’re adding condos soon. Please check back.": "Magdadagdag kami ng condos soon. Balik ka ulit.",
  // Units
  "Where should we go?": "Saan kami pupunta?", "Building": "Building", "Tower": "Tower", "Floor": "Floor", "Size": "Laki", "Access notes": "Access notes", "Gate pass, lobby or elevator rules": "Rules sa gate pass, lobby o elevator", "Save unit": "I-save ang unit", "Unit saved": "Na-save ang unit",
  
  // Profile
  "Edit profile": "I-edit ang profile", "Change photo": "Palitan ang photo", "{n} booking done": "{n} booking na tapos", "{n} bookings done": "{n} booking na tapos", "Your units": "Mga unit mo", "Add unit": "Magdagdag", "Remove this unit?": "Tanggalin ang unit na ’to?", "Your past bookings here will stay. You can add the unit again later.": "Mananatili ang mga nakaraang booking mo rito. Puwede mong idagdag ulit ang unit.", "Remove": "Tanggalin", "Removing…": "Tinatanggal…", "Unit removed": "Natanggal ang unit", "Remove unit {number}": "Tanggalin ang unit {number}",
  "The checked unit is used for new bookings.": "Ang naka-check na unit ang gagamitin sa bagong bookings.", "Add your condo unit to start booking.": "Idagdag ang condo unit mo para makapag-book.",
  "General": "General", "Security": "Security", "Language": "Wika", "Dark mode": "Dark mode", "About": "Tungkol sa app", "Privacy policy": "Privacy policy", "About Linis": "Tungkol sa Linis", "Log out": "Mag-log out", "Log out of Linis?": "Mag-log out sa Linis?", "You’ll need to log in again to come back.": "Kailangan mong mag-log in ulit para makabalik.", "Stay": "Dito lang", "Logging out…": "Nagla-log out…", "We couldn’t log you out. Check your connection and try again.": "Hindi ka na-log out. I-check ang connection mo at subukan ulit.", "Choose your language": "Piliin ang wika mo",
  "Name": "Pangalan", "Email": "Email", "Birthday": "Birthday", "Bio": "Bio", "Example: Condo life with two cats and too many plants.": "Halimbawa: Condo life kasama ang dalawang pusa at sobrang daming halaman.",
  "You log in with this email, so it can’t be changed here.": "Ito ang gamit mo sa pag-log in, kaya hindi ito mapapalitan dito.", "Update": "I-update", "Updating…": "Ina-update…", "Profile updated": "Na-update ang profile",
  "Position your photo": "Ayusin ang photo mo", "Drag to move. Pinch or slide to zoom.": "I-drag para igalaw. Pinch o slide para mag-zoom.", "Photo position. Use the arrow keys to move it.": "Puwesto ng photo. Gamitin ang arrow keys para igalaw.", "Zoom": "Zoom", "Use photo": "Gamitin", "Move photo": "Igalaw ang photo",
  // Notification settings
  "Notification settings": "Notification settings",
  "Booking updates": "Updates sa booking", "When you book, move or cancel, and when you get a cleaner": "Kapag nag-book, naglipat o nag-cancel ka, at kapag may cleaner ka na", "Job progress": "Takbo ng trabaho", "When your cleaner is on the way and when they start": "Kapag papunta na ang cleaner mo at kapag nagsimula na",
  "Payment and rating": "Bayad at rating", "When your booking is done and it’s time to pay and rate": "Kapag tapos na ang booking mo at oras nang magbayad at mag-rate", "Important changes": "Mahahalagang pagbabago", "If we need to cancel your booking or change your cleaner": "Kapag kailangan naming i-cancel ang booking mo o palitan ang cleaner mo", "Always on": "Laging naka-on",
  "Switching one off hides new updates only. You can always check a booking in the Bookings tab.": "Mga bagong update lang ang itatago kapag naka-off. Makikita mo pa rin ang booking sa Bookings tab.", "Setting not found.": "Hindi makita ang setting.",
  // Alerts
  "Know when your cleaner is coming": "Malaman kung papunta na ang cleaner mo", "Get an alert when you have a cleaner, when they’re on the way and when they’re done.": "Makakuha ng alert kapag may cleaner ka na, kapag papunta na sila at kapag tapos na.",
  "You can change this any time in Notification settings.": "Mababago mo ’to kahit kailan sa Notification settings.", "Allow notifications": "Payagan ang notifications", "Not now": "Mamaya na", "Turning on…": "Ino-on…",
  "Alerts on this device": "Alerts sa device na ’to", "See updates even when Linis is closed.": "Makita ang updates kahit sarado ang Linis.",
  "On iPhone, add Linis to your Home Screen first: tap Share, then Add to Home Screen. Then open Linis from there.": "Sa iPhone, idagdag muna ang Linis sa Home Screen: i-tap ang Share, tapos Add to Home Screen. Doon mo buksan ang Linis.",
  "This browser can’t show alerts. Try Chrome or Edge.": "Hindi kaya ng browser na ’to ang alerts. Subukan ang Chrome o Edge.",
  "Alerts are blocked for Linis. Allow notifications in your browser’s site settings, then come back here.": "Naka-block ang alerts ng Linis. Payagan ang notifications sa site settings ng browser mo, tapos bumalik dito.",
  "We couldn’t turn on alerts. Check your connection and try again.": "Hindi namin na-on ang alerts. I-check ang connection mo at subukan ulit.",
  "Choose which updates you want to get.": "Piliin kung aling updates ang gusto mong matanggap.",
  // Security
  "Change your password": "Palitan ang password mo", "You’ll stay logged in here. Other devices will be logged out.": "Naka-log in ka pa rin dito. Mala-log out ang ibang devices.", "Current password": "Kasalukuyang password", "New password": "Bagong password", "Confirm new password": "Ulitin ang bagong password",
  "At least 8 characters": "Hindi bababa sa 8 characters", "Change password": "Palitan ang password", "Changing…": "Pinapalitan…", "Password changed": "Napalitan ang password", "The new passwords don’t match.": "Hindi magkapareho ang bagong password.",
  "You log in with Google, so there’s no password to change here.": "Google ang gamit mo sa pag-log in, kaya walang password na papalitan dito.",
  // Errors
  "That didn’t save. Check your connection and try again.": "Hindi na-save. I-check ang connection mo at subukan ulit.", "Choose a building and size.": "Pumili ng building at laki.", "Enter your unit number.": "Ilagay ang unit number mo.", "That building isn’t available.": "Hindi available ang building na ’yan.",
  "You have many new bookings already. Wait for a cleaner to take one, or try again in an hour.": "Marami ka nang bagong booking. Hintayin munang may kumuha, o subukan ulit makalipas ang isang oras.", "You can save up to 20 units. Remove one first.": "Hanggang 20 units lang ang puwedeng i-save. Magtanggal muna ng isa.",
  "Unit not found.": "Hindi makita ang unit.", "This unit has an upcoming booking. Cancel that first.": "May paparating na booking ang unit na ’to. I-cancel muna ’yon.", "Something is missing. Please start again.": "May kulang. Magsimula ulit.", "Pick another date and time.": "Pumili ng ibang araw at oras.",
  "The price or time has changed. Check your booking and try again.": "Nagbago ang presyo o oras. I-check ang booking mo at subukan ulit.", "Your cleaner isn’t free then. Pick another time.": "Hindi free ang cleaner mo sa oras na ’yan. Pumili ng iba.", "This unit already has a booking at that time.": "May naka-book na sa unit na ’to sa oras na ’yan.",
  "Booking not found.": "Hindi makita ang booking.", "This booking would finish too late. Pick an earlier time.": "Masyadong gabi na matatapos ang booking. Pumili ng mas maaga.", "This booking can’t be moved anymore.": "Hindi na malilipat ang booking na ’to.", "This booking can’t be cancelled anymore.": "Hindi na maka-cancel ang booking na ’to.",
  "Choose 1 to 5 stars.": "Pumili ng 1 hanggang 5 stars.", "This booking can’t be rated.": "Hindi mare-rate ang booking na ’to.", "Notification not found.": "Hindi makita ang notification.",
  "Enter your full name.": "Ilagay ang buong pangalan mo.", "Enter a real birthday.": "Ilagay ang tamang birthday.", "Keep your bio to 150 characters.": "Hanggang 150 characters lang ang bio.", "Enter your current password.": "Ilagay ang kasalukuyang password mo.",
  "Use at least 8 characters for your password.": "Gumamit ng hindi bababa sa 8 characters sa password.", "Use 128 characters or fewer for your password.": "Hanggang 128 characters lang ang password.", "Your new password must be different.": "Dapat iba ang bagong password mo.", "Too many tries. Wait a minute, then try again.": "Masyadong maraming subok. Maghintay ng isang minuto, tapos subukan ulit.",
  "Your current password is wrong.": "Mali ang kasalukuyang password mo.", "We couldn’t change your password. Please try again.": "Hindi namin napalitan ang password mo. Subukan ulit.",
  "Photos can be up to 5 MB.": "Hanggang 5 MB lang ang photo.", "We couldn’t open that photo. Try a JPG or PNG.": "Hindi namin mabuksan ang photo. Subukan ang JPG o PNG.", "Choose a JPG, PNG or WebP photo.": "Pumili ng JPG, PNG o WebP na photo.", "That didn’t upload. Please try again.": "Hindi na-upload. Subukan ulit.", "No connection. Please try again.": "Walang connection. Subukan ulit.",
  // Cleaner: jobs
  "Jobs": "Jobs", "Finished": "Tapos na", "Profile": "Profile", "unpaid": "hindi pa bayad", "Hi, {name}": "Hi, {name}", "This month:": "Ngayong buwan:", "{n} job": "{n} job", "{n} jobs": "{n} job", "cash received": "cash na natanggap", "Updates": "Updates", "Got it": "Sige",
  "I’m on the way": "Papunta na ako", "Start job": "Simulan ang job", "Finish job": "Tapusin ang job", "Tap again to finish": "I-tap ulit para tapusin", "I can’t do this job": "Hindi ko kaya ang job na ’to", "Give this job back?": "Ibalik ang job na ’to?", "Other cleaners can take it, and we’ll tell the customer.": "Puwede itong kunin ng ibang cleaner, at sasabihan namin ang customer.", "Give it back": "Ibalik", "Giving back…": "Ibinabalik…", "Job given back": "Naibalik na ang job",
  "Available": "Available", "My jobs": "Mga job ko", "Take this job": "Kunin ang job", "Taking…": "Kinukuha…", "This job is yours": "Sa ’yo na ang job", "{size} unit": "{size} unit", "You’ll see the unit number and access notes after you take it.": "Makikita mo ang unit number at access notes kapag nakuha mo na ang job.",
  "You have another job at this time.": "May iba kang job sa oras na ’to.", "This job is outside your working hours.": "Wala sa oras ng trabaho mo ang job na ’to.", "Another cleaner took this job first.": "Naunahan ka ng ibang cleaner.", "The customer moved this job. Check the new time.": "Inilipat ng customer ang job. I-check ang bagong oras.", "This job was cancelled.": "Na-cancel ang job na ’to.", "This job isn’t open anymore.": "Hindi na available ang job na ’to.",
  "Checklist": "Checklist", "Show checklist": "Checklist", "Hide checklist": "Isara", "{n} of {all} done": "{n} sa {all} tapos na", "You can tick these off once you start the job.": "Puwede mo itong i-check kapag nagsimula ka na.",
  "{unit}, for {who}": "{unit}, para kay {who}", "{from} to {to}": "{from} – {to}", "You can start this job on {day}.": "Puwede mong simulan ang job na ’to sa {day}.", "Before photos": "Before photos", "After photos": "After photos",
  "I received {price} cash": "Natanggap ko ang {price} cash", "{price} cash received": "Natanggap ang {price} cash", "Cash received": "Natanggap na ang cash", "Undo": "I-undo",
  "Did you receive {price} cash?": "Natanggap mo ba ang {price} cash?", "Count it first. After this, you can’t add photos to this job.": "Bilangin muna. Pagkatapos nito, hindi ka na makakapagdagdag ng photos sa job na ’to.", "Not yet": "Hindi pa", "Yes, received": "Oo, natanggap",
  "New job": "Bagong job", "New job available": "May bagong job", "Job cancelled by the customer": "Kinansela ng customer ang job", "Job cancelled": "Na-cancel ang job", "Our team stopped this job.": "Itinigil ng team namin ang job na ’to.", "Job taken off your list": "Inalis ang job sa listahan mo", "Did you receive the cash?": "Natanggap mo na ba ang cash?", "You don’t need to go.": "Hindi mo na kailangang pumunta.", "Job given to another cleaner": "Ibinigay ang job sa ibang cleaner", "Customer moved a job": "Inilipat ng customer ang job",
  "No open jobs right now": "Wala pang bagong job ngayon", "New bookings show here. The first cleaner to take a job gets it.": "Dito lalabas ang mga bagong booking. Ang unang cleaner na kumuha ang makakakuha ng job.", "You have no jobs yet": "Wala ka pang job", "Take a job from the Available list and it will show here.": "Kumuha ng job sa Available na listahan at lalabas ito dito.", "See available jobs": "Tingnan ang available", "No finished jobs yet": "Wala pang natapos na job", "Jobs you finish will show here with their ratings.": "Dito lalabas ang mga natapos mong job at ang ratings nila.",
  // Cleaner: schedule
  "Weekly hours": "Oras kada linggo", "to": "–", "Day off": "Day off", "Days off": "Mga day off", "Add": "Idagdag", "Save": "I-save", "Saved": "Na-save", "You can only take jobs that fit fully inside these hours.": "Mga job lang na kasya sa oras na ’to ang puwede mong kunin.",
  // Cleaner: profile
  "Approved cleaner": "Approved na cleaner", "Your work": "Trabaho mo", "job done": "job na tapos", "jobs done": "job na tapos", "rating": "rating", "joined": "sumali", "{n} stars: {count}": "{n} stars: {count}", "Your ratings show here once a customer rates your work.": "Dito lalabas ang ratings kapag ni-rate ng customer ang trabaho mo.",
  "Your documents": "Mga dokumento mo", "Valid ID": "Valid ID", "NBI clearance": "NBI clearance", "Checked": "Na-check na", "Only you and our admin team can see these.": "Ikaw at ang admin team lang namin ang nakakakita nito.",
  "Mobile number": "Mobile number", "We checked this name against your ID. Ask the team if it needs to change.": "Na-check namin ang pangalang ’to sa ID mo. Sabihan ang team kung kailangang palitan.", "Example: Five years of condo cleaning. Kitchens are my favorite.": "Halimbawa: Limang taon nang naglilinis ng condo. Paborito ko ang kusina.",
  "Don’t miss a new job": "’Wag palampasin ang bagong job", "Get an alert when there’s a new job you can take, or when yours is moved or cancelled.": "Makakuha ng alert kapag may bagong job na puwede mong kunin, o kapag inilipat o na-cancel ang sa ’yo.", "You can change this any time in your Profile.": "Mababago mo ’to kahit kailan sa Profile mo.",
  "You’ll always see open jobs and updates in your Jobs tab too.": "Laging makikita rin ang mga bagong job at updates sa Jobs tab mo.", "New jobs and changes": "Mga bagong job at pagbabago", "When there’s a new job you can take, or when yours is moved or cancelled": "Kapag may bagong job na puwede mong kunin, o kapag inilipat o na-cancel ang sa ’yo",
  // Cleaner: errors
  "Job not found.": "Hindi makita ang job.", "This job changed. Refresh and check.": "Nagbago ang job na ’to. I-refresh at i-check.", "You can’t give this job back anymore.": "Hindi mo na maibabalik ang job na ’to.", "It’s too late to undo this. Ask the team for help.": "Hindi na ito maa-undo. Magpatulong sa team.",
  "Enter a PH mobile number, like 0917 123 4567.": "Maglagay ng PH mobile number, tulad ng 0917 123 4567.", "You can’t add photos to this job right now.": "Hindi ka makakapagdagdag ng photos sa job na ’to ngayon.", "This job is paid, so its photos can’t change anymore.": "Bayad na ang job na ’to, kaya hindi na mababago ang photos.",
  "You can add up to 6 photos here.": "Hanggang 6 na photos lang dito.", "That didn’t work. Please try again.": "Hindi gumana. Subukan ulit.", "That didn’t save. Please try again.": "Hindi na-save. Subukan ulit.",
};
/** Sentences the server builds around a name, a date or a number. */
const PATTERNS: [RegExp, string][] = [
  [/^You have a job on (.+)\. Give it back first, or keep that time\.$/, "May job ka sa $1. Ibalik muna ’yon, o panatilihin ang oras na ’yon."],
  [/^(.+) needs at least 2 hours\.$/, "Hindi bababa sa 2 oras ang kailangan sa $1."],
  [/^Choose a date in the next (\d+) days\.$/, "Pumili ng araw sa susunod na $1 araw."],
  [/^(.+) is your cleaner$/, "Si $1 ang cleaner mo"],
  [/^(.+) requested$/, "Na-request ang $1"],
  [/^(.+)\. We’re (?:assigning|looking for) your cleaner\.$/, "$1. Hinahanapan ka namin ng cleaner."],
  [/^(.+)\. If you did, confirm it in Finished\.$/, "$1. Kung oo, i-confirm ito sa Tapos na."],
  [/^Now on (.+)$/, "Sa $1 na"],
  [/^(\d+) min ago$/, "$1 min ang nakalipas"],
  [/^(\d+) hrs? ago$/, "$1 oras ang nakalipas"],
  [/^(\d+) days? ago$/, "$1 araw ang nakalipas"],
];

export type T = (text: string, values?: Record<string, string | number>) => string;
export const translate = (lang: Lang): T => (text, values) => {
  let out = text;
  if (lang === "fil") {
    const hit = PATTERNS.find(([p]) => p.test(text));
    out = FIL[text] ?? (hit ? text.replace(hit[0], hit[1]) : text);
  }
  return values ? out.replace(/\{(\w+)\}/g, (all, k) => String(values[k] ?? all)) : out;
};
