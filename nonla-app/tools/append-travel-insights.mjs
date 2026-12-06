#!/usr/bin/env node
import { readFileSync, writeFileSync } from "fs";
import { chdir } from "process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

chdir(join(dirname(fileURLToPath(import.meta.url)), ".."));

const path = "data/_crawl/social_travel_insights.json";
const doc = JSON.parse(readFileSync(path, "utf8"));

const NEW_ISSUES = [
  {
    id: "PHONE-SNATCH-TRANSIT",
    platform: "Reddit r/VietNam & r/solofemaletravellers",
    topic: "Giật điện thoại khi vừa đi bộ vừa cầm xem bản đồ sát lòng đường (TP.HCM Q1, Chợ Bến Thành)",
    category: "TRANSPORT",
    location: "TP.HCM (Quận 1, Quận 3, Chợ Bến Thành) & các tuyến phố đông",
    severity: "HIGH",
    tourist_profile: "Khách đi bộ một mình cầm điện thoại mở Google Maps ngoài vỉa hè",
    incident_summary: "Nhiều du khách đứng sát mép đường hoặc đi bộ dưới lòng đường vì vỉa hè bị xe máy chiếm chỗ, giơ điện thoại bằng một tay để xem bản đồ khiến kẻ đi xe máy áp sát giật mất điện thoại.",
    red_flags: [
      "Đứng sát mép lề đường giơ điện thoại hướng ra phía dòng xe chạy",
      "Đeo túi xách hoặc ba lô lỏng lẻo bên phía đường xe chạy"
    ],
    actionable_solution_vi: "Khi cần xem bản đồ, hãy bước hẳn vào sâu bên trong vỉa hè hoặc vào hiên cửa hàng quay lưng ra đường, giữ chắc máy bằng hai tay và dùng dây đeo chéo.",
    actionable_solution_en: "Step inside a shop doorway or away from the curb before checking maps on your phone. Hold the phone with both hands and keep bags zipped across your chest away from traffic.",
    emergency_contact: "Công an phản ứng nhanh: 113 | Đường dây nóng hỗ trợ du lịch TP.HCM: 1022",
    topic_vi: "Giật điện thoại khi vừa đi bộ vừa mở bản đồ sát lòng đường",
    topic_en: "Motorbike phone-snatch risk while checking maps curbside",
    incident_summary_en: "Walkers forced off obstructed sidewalks often hold phones loosely near traffic to check navigation, creating easy snatch opportunities for passing motorbikes.",
    red_flags_en: [
      "Holding a smartphone loosely with one hand facing passing traffic",
      "Wearing shoulder bags on the roadside shoulder while walking in crowded districts"
    ]
  },
  {
    id: "COMMISSION-DRIVER-REDIRECT",
    platform: "Reddit r/VietNam & TripAdvisor",
    topic: "Tài xế nói quán đã đóng cửa để chở sang quán quen tính hoa hồng (Phú Quốc, Nha Trang, Đà Nẵng)",
    category: "TRANSPORT",
    location: "Phú Quốc, Nha Trang, Đà Nẵng, Hội An",
    severity: "HIGH",
    tourist_profile: "Khách đi taxi hoặc xe công nghệ tới quán ăn, cơ sở ngọc trai, điểm mua đặc sản",
    incident_summary: "Một số tài xế báo sai rằng nhà hàng hoặc điểm tham quan khách chọn đã đóng cửa/chất lượng kém, rồi gợi ý chở tới quán quen hoặc cửa hàng đặc sản có chi trả hoa hồng với giá cao hơn mặt bằng.",
    red_flags: [
      "Tài xế chủ động nói địa điểm bạn chọn hôm nay đóng cửa dù giờ mở cửa vẫn hoạt động",
      "Gợi ý đưa đi nơi 'ngon hơn, rẻ hơn' không có tên rõ ràng trên bản đồ"
    ],
    actionable_solution_vi: "Kiểm tra trực tiếp giờ mở cửa hoặc gọi điện cho quán trước khi đổi điểm đến; kiên quyết yêu cầu tài xế thả đúng tọa độ đã đặt.",
    actionable_solution_en: "Verify opening hours yourself by checking reviews or calling ahead; politely insist on being dropped off at your original pinned destination.",
    emergency_contact: "Tổng đài Hỗ trợ Du lịch: 1800 599 920 | Phú Quốc: 0297 3846 218",
    topic_vi: "Tài xế báo quán đóng cửa để chở sang điểm có hoa hồng",
    topic_en: "Drivers redirecting tourists away from chosen restaurants to commission venues",
    incident_summary_en: "Some drivers claim your chosen restaurant is closed or low quality and offer to take you to a 'better' spot that pays driver commissions and charges higher prices.",
    red_flags_en: [
      "Driver claiming your destination suddenly closed without checking",
      "Unsolicited detours to pearl shops, souvenir outlets, or unfamiliar seafood restaurants"
    ]
  },
  {
    id: "FAKE-RESORT-BOOKING",
    platform: "Tuổi Trẻ & Reddit r/VietNam",
    topic: "Trang đặt phòng villa/resort mạo danh trên mạng xã hội yêu cầu chuyển khoản đặt cọc (Phú Quốc, Đà Lạt)",
    category: "ACCOMMODATION",
    location: "Phú Quốc, Đà Lạt, Hạ Long, Vũng Tàu",
    severity: "CRITICAL",
    tourist_profile: "Gia đình và nhóm bạn đặt villa/resort qua Facebook hoặc tin nhắn trực tiếp",
    incident_summary: "Nhiều trang mạng xã hội sao chép tên và ảnh thật của các resort 5 sao tại Phú Quốc và Đà Lạt, chạy quảng cáo giá ưu đãi rồi yêu cầu chuyển khoản trước 50–100% tiền cọc vào tài khoản cá nhân.",
    red_flags: [
      "Trang mạng xã hội mới lập hoặc đổi tên gần đây, chỉ nhận chuyển khoản ngân hàng cá nhân",
      "Giá phòng thấp hơn 30–50% so với Booking, Agoda hoặc website chính thức của khách sạn"
    ],
    actionable_solution_vi: "Chỉ đặt phòng qua nền tảng OTA uy tín (Booking, Agoda, Traveloka) hoặc gọi số điện thoại bàn chính thức của khu nghỉ dưỡng để đối chiếu tài khoản doanh nghiệp trước khi chuyển tiền.",
    actionable_solution_en: "Book through established platforms (Booking, Agoda) or verify the resort's official website and corporate bank name by phone before sending any deposit.",
    emergency_contact: "Công an: 113 | Tổ phản ứng nhanh Du lịch Phú Quốc / Sở Du lịch địa phương",
    topic_vi: "Trang mạo danh resort/villa yêu cầu chuyển khoản đặt cọc qua mạng xã hội",
    topic_en: "Impersonated resort social pages requesting direct deposit transfers",
    incident_summary_en: "Fraudulent social media pages copy real resort photos at steep discounts and request bank transfers to personal accounts, leaving travelers without a room on arrival.",
    red_flags_en: [
      "Social media pages asking for bank transfers to a personal account name",
      "Room rates 30-50% cheaper than major booking platforms during peak season"
    ]
  },
  {
    id: "PASSPORT-MOTORBIKE-DISPUTE",
    platform: "Reddit r/solotravel & r/VietNam",
    topic: "Giữ hộ chiếu bản chính và tranh chấp vết trầy xước khi thuê xe máy tự lái",
    category: "TRANSPORT",
    location: "Toàn quốc (Đà Lạt, Phú Quốc, Hội An, Hà Giang, Sa Pa)",
    severity: "HIGH",
    tourist_profile: "Du khách thuê xe máy tự lái qua tiệm lẻ ngoài phố",
    incident_summary: "Một số tiệm cho thuê xe giữ hộ chiếu gốc hoặc không lập biên bản hiện trạng lúc giao xe, dẫn tới tranh cãi đòi phí sửa chữa trầy xước cũ cao gấp nhiều lần khi trả xe.",
    red_flags: [
      "Yêu cầu giữ hộ chiếu gốc mà không chấp nhận tiền đặt cọc hoặc bản sao",
      "Giao xe vội vàng, không kiểm tra phanh, lốp, đèn và không có biên bản tình trạng xe"
    ],
    actionable_solution_vi: "Ưu tiên thuê xe qua chính khách sạn/homestay đang ở; quay video 360 độ toàn bộ vết trầy xước, phanh, lốp, đồng hồ công-tơ-mét trước mặt chủ xe khi nhận.",
    actionable_solution_en: "Rent through your accommodation when possible, offer a cash deposit plus passport photo instead of leaving the original passport, and film a 360-degree walkaround video at pickup.",
    emergency_contact: "Công an địa phương: 113 | Đại sứ quán nước sở tại nếu bị giữ giấy tờ",
    topic_vi: "Giữ hộ chiếu gốc và tranh chấp vết trầy khi trả xe máy",
    topic_en: "Original passport retention and scratch-fee disputes on motorbike rentals",
    incident_summary_en: "Walk-in bike shops sometimes hold original passports and demand high repair fees for pre-existing scratches when the bike is returned.",
    red_flags_en: [
      "Refusing a cash deposit and insisting on holding your original passport",
      "Rushing handover without documenting existing body scratches or brake condition"
    ]
  },
  {
    id: "MIRROR-EVISA-PORTALS",
    platform: "Reddit r/VietNam & r/solotravel",
    topic: "Trang web dịch vụ mạo danh cổng E-visa thu phí gấp nhiều lần mức chính thức",
    category: "VISA_LEGAL",
    location: "Toàn quốc - Trực tuyến trước khi khởi hành",
    severity: "HIGH",
    tourist_profile: "Khách quốc tế lần đầu tự xin thị thực điện tử (E-visa) Việt Nam",
    incident_summary: "Các trang trung gian chạy quảng cáo ở top đầu kết quả tìm kiếm với giao diện giống cổng nhà nước, thu 60–150 USD cho dịch vụ mà cổng chính thức chỉ thu 25 USD (một lần) hoặc 50 USD (nhiều lần).",
    red_flags: [
      "Tên miền không kết thúc bằng .gov.vn (như .com, .org, .net)",
      "Hiển thị phí cao hơn 25 USD hoặc bán gói 'hồ sơ bảo đảm' trước khi điền xong"
    ],
    actionable_solution_vi: "Chỉ nộp hồ sơ trực tiếp tại cổng chính thức duy nhất của Chính phủ Việt Nam có đuôi .gov.vn (evisa.gov.vn hoặc xuatnhapcanh.gov.vn) và kiểm tra kỹ thời hạn hộ chiếu còn ít nhất 6 tháng.",
    actionable_solution_en: "Only submit applications on the official government domain ending in .gov.vn (evisa.gov.vn) and ensure your passport has at least 6 months validity from your arrival date.",
    emergency_contact: "Cục Quản lý Xuất nhập cảnh: +84 24 3826 4026",
    topic_vi: "Trang dịch vụ E-visa không chính thức thu phí cao bất thường",
    topic_en: "Third-party E-visa lookalike websites charging heavy markups",
    incident_summary_en: "Commercial lookalike sites rank high in search ads and charge USD 60-150+ for standard E-visas that cost USD 25 (single) or USD 50 (multiple) on the official .gov.vn portal.",
    red_flags_en: [
      "Domain URL does not end strictly in .gov.vn",
      "Checkout fee significantly above USD 25/50 with urgent upsell pop-ups"
    ]
  },
  {
    id: "PASSPORT-6MONTH-BOARDING-DENIAL",
    platform: "Reddit r/VietNam & State.gov",
    topic: "Bị từ chối lên máy bay tại sân bay đi vì hộ chiếu còn hạn dưới 6 tháng",
    category: "VISA_LEGAL",
    location: "Toàn quốc - Các chuyến bay quốc tế tới Việt Nam",
    severity: "CRITICAL",
    tourist_profile: "Mọi khách quốc tế bay sang Việt Nam",
    incident_summary: "Quy định hộ chiếu phải còn hạn tối thiểu 6 tháng tính từ ngày nhập cảnh và còn ít nhất 1–2 trang trống được thực thi tuyệt đối; nhiều khách bị hãng bay từ chối làm thủ tục ngay từ nước xuất phát dù đã có E-visa.",
    red_flags: [
      "Hộ chiếu còn hạn từ 3 đến dưới 6 tháng tính tới ngày hạ cánh tại Việt Nam",
      "Hộ chiếu hết trang trống để đóng dấu nhập cảnh"
    ],
    actionable_solution_vi: "Kiểm tra ngày hết hạn hộ chiếu trước khi đặt vé và xin E-visa; gia hạn hộ chiếu mới nếu ngày về sát hoặc vượt mốc 6 tháng còn lại.",
    actionable_solution_en: "Verify your passport has at least 6 full months of validity remaining on your arrival date (not departure date) plus two blank pages before booking flights or visas.",
    emergency_contact: "Cục Quản lý Xuất nhập cảnh: +84 24 3826 4026",
    topic_vi: "Rào cản quy định hộ chiếu còn hạn tối thiểu 6 tháng khi nhập cảnh",
    topic_en: "Strict 6-month passport validity rule causing airline boarding denials",
    incident_summary_en: "Airlines and border officers enforce a strict 6-month minimum passport validity from arrival date with zero tolerance, denying boarding even to travelers holding approved E-visas.",
    red_flags_en: [
      "Passport expiring within 6 months of your planned arrival date",
      "Fewer than two blank visa/stamp pages left in the passport"
    ]
  },
  {
    id: "BILL-EXTRAS-VAT-SERVICE",
    platform: "Reddit r/VietNam & r/solotravel",
    topic: "Hóa đơn tăng 15–20% vì VAT 10%, phí phục vụ 5%, khăn lạnh và món đặt sẵn trên bàn",
    category: "OVERCHARGING",
    location: "Toàn quốc (TP.HCM Quận 1, Phố Cổ Hà Nội, Hội An, Đà Nẵng)",
    severity: "MEDIUM",
    tourist_profile: "Khách ăn nhà hàng, quán nhậu, quán vỉa hè lần đầu",
    incident_summary: "Nhiều khách ngạc nhiên khi thấy tổng thanh toán cao hơn giá trên thực đơn do chưa tính 8–10% VAT, 5% phí phục vụ (nhà hàng) hoặc tính tiền riêng khăn lạnh, trà đá, đậu phộng đặt sẵn trên bàn (quán bình dân).",
    red_flags: [
      "Cuối trang menu in chữ nhỏ 'Prices exclude VAT & service charge'",
      "Khăn ướt, đĩa lạc rang hoặc rau/bánh tráng đặt sẵn trên bàn mà khách không gọi"
    ],
    actionable_solution_vi: "Hỏi trước xem giá đã gồm VAT/phí phục vụ chưa; nếu không dùng khăn lạnh hay đĩa lạc đặt sẵn, giữ nguyên bọc và nhờ nhân viên cất đi trước khi ăn.",
    actionable_solution_en: "Check menu footnotes for VAT/service charge; leave unopened wet wipes, peanuts, or extra side plates untouched and politely ask staff to remove them if not wanted.",
    emergency_contact: "Tổng đài Bảo vệ Người tiêu dùng: 1800 6838",
    topic_vi: "Phụ thu VAT, phí phục vụ và đồ đặt sẵn trên bàn tính tiền riêng",
    topic_en: "Unexpected bill additions: VAT, service charge, wet wipes, and table extras",
    incident_summary_en: "Final restaurant bills often exceed listed menu prices due to excluded 8-10% VAT and 5% service charges, or per-item charges for pre-placed wet wipes and peanuts.",
    red_flags_en: [
      "Small print at the bottom of menus stating VAT and service charge are excluded",
      "Sealed wet wipes, iced tea, or peanuts placed on the table automatically"
    ]
  },
  {
    id: "LOOKALIKE-POLYMER-NOTES",
    platform: "Reddit r/VietNam & r/solotravel",
    topic: "Nhầm lẫn hoặc bị tráo tờ 500.000₫ với 20.000₫ / 50.000₫ dưới ánh đèn tối",
    category: "PAYMENT",
    location: "Toàn quốc (chợ đêm, taxi, hàng rong buổi tối)",
    severity: "HIGH",
    tourist_profile: "Khách mới đến Việt Nam chưa quen mệnh giá tiền polymer nhiều số 0",
    incident_summary: "Các tờ 20.000₫ (xanh dương) và 500.000₫ (xanh lơ), hoặc 10.000₫ và 200.000₫ có màu sắc dễ nhầm trong ánh sáng yếu; khách dễ rút nhầm tờ lớn hoặc bị người bán nhanh tay tráo tờ nhỏ hơn rồi báo đưa thiếu.",
    red_flags: [
      "Trả tiền mặt buổi tối ở quầy thiếu sáng mà không nhìn kỹ số 0",
      "Người bán hoặc tài xế cầm tờ tiền đưa khuất tầm nhìn rồi trả lại báo đưa nhầm tờ 20k"
    ],
    actionable_solution_vi: "Tách riêng tờ 200k–500k sang ngăn ví khác với tiền lẻ 10k–50k; đọc to mệnh giá trước khi đưa tay và kiểm đếm tiền thối ngay tại quầy.",
    actionable_solution_en: "Keep 200k and 500k notes in a separate wallet compartment from 10k-50k notes. Say the denomination aloud before handing it over and count change carefully.",
    emergency_contact: "Công an địa phương: 113",
    topic_vi: "Nhầm lẫn tiền polymer cùng tông màu (500k vs 20k / 50k)",
    topic_en: "Confusion and note-swap mistakes between lookalike VND polymer banknotes",
    incident_summary_en: "Under dim street lighting, the blue 500,000 VND and 20,000 VND notes look similar, leading to accidental overpayment or sleight-of-hand swaps when making change.",
    red_flags_en: [
      "Paying from a single mixed wad of large and small notes in dim lighting",
      "Vendor pulling cash directly from your hand or momentarily hiding the note from view"
    ]
  },
  {
    id: "FRIENDLY-STRANGER-DETOUR",
    platform: "Reddit r/VietNam & r/solotravel",
    topic: "Người lạ bắt chuyện tiếng Anh thân thiện dẫn vào quán giá cao hoặc xin tiền mua sữa",
    category: "OVERCHARGING",
    location: "Hà Nội (Phố Cổ), TP.HCM (Quận 1)",
    severity: "MEDIUM",
    tourist_profile: "Khách đi du lịch một mình dễ bắt chuyện ngoài phố",
    incident_summary: "Một số người tiếp cận khách đi một mình bằng câu mở đầu thân thiện ('Bạn đến từ đâu?', 'Bạn giống người quen của tôi'), sau đó dẫn vào quán cà phê/bar có hoá đơn rất cao hoặc kể chuyện người thân ốm để xin tiền.",
    red_flags: [
      "Người lạ chủ động bắt chuyện quá nhiệt tình rồi nhanh chóng rủ đi uống nước/tham quan quán cụ thể",
      "Kể câu chuyện hoàn cảnh éo le cần tiền mặt gấp hoặc nhờ mua giúp sữa hộp đắt tiền"
    ],
    actionable_solution_vi: "Giữ thái độ lịch sự nhưng dứt khoát từ chối lời mời đi cùng người lạ mới gặp ngoài phố hoặc chuyển hướng sang chỗ đông người.",
    actionable_solution_en: "Stay polite but decline unsolicited invitations from strangers to visit specific bars, cafes, or shops, and walk away firmly from urgent cash-request stories.",
    emergency_contact: "Công an địa phương: 113",
    topic_vi: "Chiêu bắt chuyện thân thiện dẫn vào quán giá cao hoặc xin tiền",
    topic_en: "Overly friendly street approaches leading to overpriced venues or cash pleas",
    incident_summary_en: "Solo travelers are sometimes approached by fluent English speakers making small talk before steering them toward high-markup bars, tours, or urgent personal money requests.",
    red_flags_en: [
      "Sudden enthusiastic compliments followed by an invitation to a nearby cafe or bar",
      "Long emotional stories asking you to buy baby formula or lend emergency cash"
    ]
  },
  {
    id: "NORTHERN-WINTER-PM25",
    platform: "Reddit r/VietNam & VietnamNet",
    topic: "Ô nhiễm bụi mịn PM2.5 tăng cao vào mùa đông (tháng 10 – tháng 3 tại Hà Nội & miền Bắc)",
    category: "HEALTH_HYGIENE",
    location: "Hà Nội (Hoàn Kiếm), Sa Pa, Ninh Bình, Hạ Long",
    severity: "MEDIUM",
    tourist_profile: "Khách nhạy cảm hô hấp, người có bệnh hen suyễn, gia đình có trẻ nhỏ",
    incident_summary: "Từ tháng 10 đến tháng 3, nghịch nhiệt và lặng gió khiến chỉ số AQI/PM2.5 tại Hà Nội và đồng bằng sông Hồng thường xuyên ở mức kém đến xấu, gây rát họng, ho khan cho du khách chưa chuẩn bị khẩu trang lọc bụi.",
    red_flags: [
      "Trời mù sương xám đục vào sáng sớm dù không có mưa",
      "Chỉ số AQI trên AirVisual / IQAir vượt ngưỡng 150"
    ],
    actionable_solution_vi: "Theo dõi AQI hàng ngày, mang theo khẩu trang chuẩn N95/KN95 khi đi bộ hoặc ngồi xe máy giờ cao điểm, và ưu tiên đi tham quan ngoài trời vào đầu giờ chiều.",
    actionable_solution_en: "Check daily IQAir readings between October and March, carry N95/KN95 masks for street walks or motorbike rides, and schedule outdoor sightseeing for afternoon hours.",
    emergency_contact: "Cấp cứu Y tế: 115",
    topic_vi: "Bụi mịn PM2.5 mùa đông tại Hà Nội và đồng bằng Bắc Bộ",
    topic_en: "Winter PM2.5 air quality spikes in Hanoi and Northern Vietnam (Oct-Mar)",
    incident_summary_en: "Temperature inversions from October to March frequently push PM2.5 levels into unhealthy ranges in Hanoi, causing throat irritation for unprepared visitors.",
    red_flags_en: [
      "Dense grey haze at street level during cool mornings",
      "IQAir / AirVisual index exceeding 150 during rush hours"
    ]
  },
  {
    id: "URBAN-NOISE-SIDEWALK-BARRIER",
    platform: "Reddit r/VietNam & r/solofemaletravellers",
    topic: "Vỉa hè bị chiếm dụng, xe lăn khó di chuyển và tiếng ồn giao thông ban đêm",
    category: "WEATHER_DISASTERS",
    location: "Hà Nội (Phố Cổ), TP.HCM (Quận 1), Đà Lạt, Nha Trang",
    severity: "MEDIUM",
    tourist_profile: "Người lớn tuổi, gia đình đẩy xe trẻ em, người dùng xe lăn, khách khó ngủ",
    incident_summary: "Vỉa hè thường bị xe máy dựng kín hoặc bậc thềm cao không có dốc cho xe lăn; người đi bộ phải đi dưới lòng đường cùng xe máy, đồng thời phòng khách sạn mặt phố lớn thường chịu tiếng còi xe và karaoke khuya.",
    red_flags: [
      "Khách sạn nằm ngay mặt tiền đường lớn nhiều quán nhậu/bar hoặc ngã tư có đèn đỏ",
      "Thông tin 'wheelchair accessible' trên bản đồ trực tuyến chưa được kiểm chứng thực tế"
    ],
    actionable_solution_vi: "Đặt phòng nằm trong ngõ yên tĩnh (hẻm) hoặc tầng cao và mang nút bịt tai khi ngủ; sang đường với tốc độ chậm, đều và ổn định để dòng xe máy tự né.",
    actionable_solution_en: "Book rooms tucked inside quiet alleys or on upper floors and pack earplugs. Cross streets at a slow, steady pace without sudden stops; never assume online accessibility tags are accurate.",
    emergency_contact: "Cấp cứu Y tế: 115 | Hỗ trợ giao thông/khẩn cấp: 113",
    topic_vi: "Vỉa hè hẹp, thiếu lối xe lăn và tiếng ồn đô thị ban đêm",
    topic_en: "Obstructed sidewalks, scarce wheelchair ramps, and late-night street noise",
    incident_summary_en: "Parked motorbikes and high curbs force pedestrians into traffic and make urban sidewalks tough for strollers or wheelchairs, while street-facing rooms face heavy horn noise.",
    red_flags_en: [
      "Hotel rooms facing main arterial roads or late-night nightlife strips",
      "Walking on narrow streets without watching approaching scooters from behind"
    ]
  },
  {
    id: "TET-HOLIDAY-CLOSURES",
    platform: "Reddit r/VietNam & VietnamTourism",
    topic: "Hàng quán đóng cửa hàng loạt, hết vé tàu xe và phụ thu 20–50% dịp Tết Nguyên Đán",
    category: "OVERCHARGING",
    location: "Toàn quốc (Hà Nội, TP.HCM, Hội An, Đà Lạt, Huế, Cần Thơ)",
    severity: "HIGH",
    tourist_profile: "Du khách sang Việt Nam vào tháng 1 hoặc tháng 2 đúng dịp Tết Âm lịch",
    incident_summary: "Trong khoảng 3–7 ngày quanh giao thừa và đầu năm mới Âm lịch, phần lớn quán ăn gia đình và chợ địa phương đóng cửa nghỉ Tết; tàu hỏa và vé máy bay nội địa hết sớm, còn các quán mở cửa thường áp dụng phụ thu 20–50%.",
    red_flags: [
      "Chuyến đi trùng tuần giao thừa Tết Nguyên Đán mà chưa đặt trước tàu xe và phòng nghỉ",
      "Đến quán ăn vỉa hè nổi tiếng dịp mùng 1–mùng 4 Tết mà không kiểm tra lịch mở cửa"
    ],
    actionable_solution_vi: "Đặt vé máy bay, tàu hỏa và khách sạn trước 2–3 tháng; dùng màn hình Lịch Âm trong Nón Lá để biết ngày Tết và chuẩn bị tâm lý cho phụ thu dịch vụ dịp lễ.",
    actionable_solution_en: "Book domestic flights, trains, and hotels 2-3 months ahead if visiting during Lunar New Year; expect family stalls to close for 3-5 days and open venues to add 20-50% holiday surcharges.",
    emergency_contact: "Đường dây nóng Du lịch Quốc gia: 1800 599 920",
    topic_vi: "Đóng cửa hàng quán và phụ thu cao điểm dịp Tết Nguyên Đán",
    topic_en: "Lunar New Year (Tết) business closures, sold-out transit, and holiday surcharges",
    incident_summary_en: "During Tết (Jan/Feb), family-run eateries and markets close for several days while open restaurants often add 20-50% holiday surcharges and domestic transport sells out early.",
    red_flags_en: [
      "Arriving during Tết week without pre-booked intercity trains or flights",
      "Relying on street stalls staying open during the first 3 days of the Lunar New Year"
    ]
  },
  {
    id: "SLEEPER-BUS-SIZE-BOOKING",
    platform: "Reddit r/solotravel & r/VietNam",
    topic: "Khoang xe giường nằm chật cho khách cao trên 1m80 & Đặt nhầm xe đón dọc đường",
    category: "TRANSPORT",
    location: "Tuyến đường dài (Hà Nội – Sa Pa, Hà Nội – Ninh Bình, TP.HCM – Đà Lạt, Nha Trang)",
    severity: "MEDIUM",
    tourist_profile: "Khách phương Tây vóc dáng cao lớn đi xe khách liên tỉnh",
    incident_summary: "Xe giường nằm tiêu chuẩn thiết kế theo vóc dáng châu Á (~1m70) khiến khách cao trên 1m80 không thể duỗi thẳng chân suốt đêm; đồng thời một số điểm bán vé lẻ đưa khách ra đón xe dù dọc đường quốc lộ thay vì bến chính thức.",
    red_flags: [
      "Vé xe giá rẻ không ghi rõ tên hãng xe, biển số hoặc bến đón cố định",
      "Khách cao trên 1m80 đặt vé giường nằm thường cho chặng đêm 6–10 tiếng"
    ],
    actionable_solution_vi: "Chọn hạng 'Cabin VIP' (xe phòng đôi/đơn) hoặc tàu hỏa cho hành trình dài, và đặt vé trực tiếp qua hãng uy tín (Phương Trang/Futa, Sao Việt, Inter Bus Lines) có điểm đón rõ ràng.",
    actionable_solution_en: "Travelers over 180 cm should choose VIP Cabin buses or trains for overnight trips, and book directly with established operators that use fixed terminals rather than roadside pickups.",
    emergency_contact: "Đường dây nóng Bộ GTVT / Giao thông: 069 234 2608",
    topic_vi: "Xe giường nằm chật cho người cao trên 1m80 & điểm đón xe không rõ ràng",
    topic_en: "Cramped standard sleeper buses for tall travelers and roadside pickup mix-ups",
    incident_summary_en: "Standard sleeper bus berths are short for travelers over 180 cm, and budget street tickets sometimes drop passengers at roadside junctions instead of official bus terminals.",
    red_flags_en: [
      "Discount bus tickets with no named carrier, seat number, or fixed station",
      "Overnight 8-hour routes booked on standard 3-row sleeper buses when tall"
    ]
  },
  {
    id: "HIDDEN-FISH-SAUCE-ALLERGY",
    platform: "Reddit r/VietNam & r/solotravel",
    topic: "Dị ứng ẩn từ nước mắm, mắm tôm, đậu phộng & ít quán Halal ngoài TP.HCM/Hà Nội",
    category: "HEALTH_HYGIENE",
    location: "Toàn quốc (đặc biệt tại các thành phố nhỏ, vùng núi và chợ truyền thống)",
    severity: "HIGH",
    tourist_profile: "Khách dị ứng hải sản/đậu phộng nặng, người ăn thuần chay hoặc ăn Halal",
    incident_summary: "Ngay cả các món nhìn tưởng chỉ có rau, canh hoặc bún thịt heo tại Việt Nam vẫn thường nêm nước mắm, mắm tôm hoặc rắc đậu phộng rang; đồ ăn chuẩn Halal cũng hiếm hơn tại các tỉnh nhỏ ngoài TP.HCM và Hà Nội.",
    red_flags: [
      "Gọi món 'không thịt' ở quán bình dân nhưng nước dùng vẫn hầm từ xương hoặc pha nước mắm",
      "Thấy nồi nước chấm chung hoặc bề mặt chế biến dùng chung cho cả món hải sản và món thường"
    ],
    actionable_solution_vi: "Dùng Thẻ Dị Ứng xoay 180° trong Nón Lá cho người bán đọc tiếng Việt; tìm biển hiệu 'Cơm Chay' nếu ăn thuần chay và chuẩn bị sẵn thuốc kháng histamine/EpiPen nếu dị ứng nặng.",
    actionable_solution_en: "Show the 180-degree Vietnamese Allergy Card in Nón Lá before ordering; look for 'Cơm Chay' signs for strict plant-based meals and carry allergy medication for severe reactions.",
    emergency_contact: "Cấp cứu Y tế: 115 | Bệnh viện quốc tế (Vinmec, FV, Hồng Ngọc)",
    topic_vi: "Nước mắm, đậu phộng ẩn trong món ăn & ít lựa chọn Halal ở tỉnh lẻ",
    topic_en: "Hidden fish sauce, shrimp paste, peanuts, and limited Halal spots outside hubs",
    incident_summary_en: "Even plain vegetable or noodle dishes frequently contain fish sauce, shrimp paste, or crushed peanuts, and certified Halal kitchens are scarce outside Ho Chi Minh City and Hanoi.",
    red_flags_en: [
      "Assuming vegetable or soup dishes at regular street stalls are fish-sauce-free",
      "Shared woks and broths used for shellfish, pork, and regular dishes"
    ]
  },
  {
    id: "SAPATAMCOC-OVERTOURISM-PRESSURE",
    platform: "Reddit r/VietNam & r/Vietnam_Tourism",
    topic: "Áp lực chèo kéo trekking tại Sa Pa, thuyền đông nghẹt ở Tam Cốc & bãi biển Nha Trang",
    category: "OVERCHARGING",
    location: "Sa Pa (Lào Cai), Tam Cốc (Ninh Bình), Bãi biển Nha Trang",
    severity: "MEDIUM",
    tourist_profile: "Khách đi bộ khám phá bản làng, đi thuyền và nghỉ biển tự túc",
    incident_summary: "Nhiều du khách phản ánh bị người bán hàng rong đi theo suốt chặng trekking ở Sa Pa gây áp lực mua đồ thủ công, bến thuyền Tam Cốc quá tải tiếng loa nhạc vào cuối tuần, hoặc bị thu phí ghế ngồi sát biển tại Nha Trang.",
    red_flags: [
      "Người bán đi bộ theo đoàn trekking hàng cây số rồi đề nghị mua hàng lưu niệm lúc nghỉ chân",
      "Người tự phát thu tiền ghế dù hoặc phí vào lối đi xuống bãi biển công cộng"
    ],
    actionable_solution_vi: "Ở Sa Pa hãy đi trekking qua hướng dẫn viên uy tín hoặc chọn tuyến bản ít đông (Tả Van, Nậm Cang); ở Tam Cốc nên đi thuyền vào khung giờ sáng sớm (7h–8h30) để tránh cao điểm đoàn.",
    actionable_solution_en: "In Sa Pa, hire a licensed guide or stay in quieter valleys like Ta Van; at Tam Coc, board boats early (07:00-08:30) to avoid peak crowds, and confirm beach-chair fees before sitting.",
    emergency_contact: "Đường dây nóng Hỗ trợ Du lịch: 1800 599 920",
    topic_vi: "Chèo kéo dọc đường trekking Sa Pa & quá tải giờ cao điểm tại Tam Cốc, Nha Trang",
    topic_en: "Persistent trekking vendors in Sa Pa and peak-hour crowds at Tam Coc & beaches",
    incident_summary_en: "Travelers report persistent souvenir pressure along Sa Pa trekking paths, noisy peak-hour boat queues in Tam Coc, and disputed beach-chair access fees in busy resort zones.",
    red_flags_en: [
      "Vendors walking alongside hikers for long stretches before asking for purchases or tips",
      "Informal staff demanding fees to step onto public stretches of beach"
    ]
  }
];

const seen = new Set(doc.curated_issues.map((x) => x.id));
let added = 0;
for (const item of NEW_ISSUES) {
  if (!seen.has(item.id)) {
    doc.curated_issues.push(item);
    seen.add(item.id);
    added++;
  }
}
doc.total_curated_insights = doc.curated_issues.length;
doc.updated_at = new Date().toISOString().slice(0, 19);

const serialized = JSON.stringify(doc, null, 2) + "\n";
const banned = /fair price|công bằng|xác thực|lừa đảo|\bscam\b|saved \d|you saved/i;
const m = serialized.match(banned);
if (m) {
  throw new Error(`Banned word found in social_travel_insights.json: ${m[0]}`);
}
writeFileSync(path, serialized, "utf8");
console.log(`Added ${added} new travel insights -> total ${doc.curated_issues.length}`);
