/* ═══════════════════════════════════════════════════════════════
   stickers.js — bộ nhãn dán vẽ tay bằng SVG (viewBox 0 0 100 100)

   Dùng ở hai nơi: màn giới thiệu (welcome-nhatky.js, chèn thẳng vào trang) và
   bản đồ ảnh (anhmap.js, vẽ lên canvas rồi addImage cho MapLibre). Vẽ bằng
   SVG để sắc nét ở mọi cỡ, không tốn lượt gọi API và không bao giờ là ảnh vỡ.

   Phong cách chung: nét viền nâu ấm #6B4A2B dày 2.4, mảng màu phẳng có một
   vệt sáng, bảng màu giấy/gốm/lụa của Nón Lá. Viền trắng die-cut do nơi dùng
   dựng từ chính hình dạng (CSS drop-shadow hoặc canvas), không vẽ ở đây.

   Nhóm 1 — món & đồ uống (bản đồ quán): pizza, burger, sushi, icecream,
            cocktail, crab, croissant, salad
   Nhóm 2 — mốc tham quan theo loại: pagoda, church, bridge, gate, house,
            hall, museum, market, well, lake, beach, mountain, pier, island,
            nature, craft, heritage, civic, sight
   Nhóm 3 — trang trí giới thiệu: non-la, lantern, plane, camera, pho,
            ca-phe, hoa-sen, tem, washi, ha-long, spark
   ═══════════════════════════════════════════════════════════════ */

const L = 'stroke="#6B4A2B" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';

export const ART = {
  /* ── nhóm 3: trang trí ─────────────────────────────────────── */
  "non-la": `<path d="M50 9 95 71Q50 90 5 71Z" fill="#F2D98F" stroke="#A9803A" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M50 9 27 78M50 9v73M50 9 73 78M50 9 13 74M50 9 87 74" stroke="#C9A24F" stroke-width="1.3" fill="none"/>
    <path d="M22 46Q50 58 78 46M13 60Q50 74 87 60" stroke="#C9A24F" stroke-width="1.3" fill="none"/>
    <path d="M27 77Q35 96 50 86M73 77Q65 96 50 86" stroke="#164A86" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="11" r="3.2" fill="#B8862B"/>`,
  lantern: `<rect x="41" y="5" width="18" height="9" rx="2.5" fill="#C9A227"/>
    <ellipse cx="50" cy="44" rx="31" ry="30" fill="#D63A2A"/>
    <path d="M50 14c-12 8-12 52 0 60M50 14c12 8 12 52 0 60M33 20c-8 12-8 36 0 48M67 20c8 12 8 36 0 48" stroke="#A62418" stroke-width="1.6" fill="none"/>
    <ellipse cx="38" cy="32" rx="6" ry="11" fill="#fff" opacity=".28"/>
    <rect x="37" y="72" width="26" height="8" rx="2.5" fill="#C9A227"/>
    <path d="M44 80v13M50 80v15M56 80v13" stroke="#E0B93F" stroke-width="2.4" stroke-linecap="round"/>`,
  plane: `<path d="M5 45 95 8 62 92 46 61Z" fill="#fff" stroke="#6F8FB8" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M46 61 95 8" stroke="#6F8FB8" stroke-width="2.6"/>
    <path d="M46 61 41 84 62 92Z" fill="#DCE8F5" stroke="#6F8FB8" stroke-width="2.6" stroke-linejoin="round"/>`,
  camera: `<path d="M30 30 36 19H60L66 30Z" fill="#2F7DE1"/>
    <rect x="7" y="29" width="86" height="58" rx="12" fill="#164A86"/>
    <path d="M7 41a12 12 0 0 1 12-12h62a12 12 0 0 1 12 12v5H7Z" fill="#F6EBCF"/>
    <circle cx="50" cy="63" r="22" fill="#F6EBCF"/><circle cx="50" cy="63" r="16" fill="#0B2A4A"/>
    <circle cx="50" cy="63" r="8" fill="#4C8FBF"/><circle cx="45" cy="58" r="3.2" fill="#fff" opacity=".85"/>
    <circle cx="80" cy="38" r="3.6" fill="#E0B93F"/>`,
  pho: `<path d="M34 24c-4-6 4-8 0-14M50 22c-4-6 4-8 0-16M66 24c-4-6 4-8 0-14" stroke="#B9B2A4" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M7 50H93Q91 87 50 92Q9 87 7 50Z" fill="#fff" stroke="#3E6CA8" stroke-width="3"/>
    <path d="M13 64Q50 76 87 64" stroke="#3E6CA8" stroke-width="2.4" fill="none"/>
    <path d="M30 80Q50 86 70 80" stroke="#3E6CA8" stroke-width="2" fill="none"/>
    <ellipse cx="50" cy="50" rx="43" ry="10" fill="#E9C98A"/>
    <ellipse cx="38" cy="48" rx="13" ry="5" fill="#C9626A"/><ellipse cx="60" cy="50" rx="12" ry="4.5" fill="#D8777C"/>
    <ellipse cx="50" cy="46" rx="9" ry="3.6" fill="#5BA05A"/><ellipse cx="72" cy="48" rx="6" ry="3" fill="#7DBB5E"/>
    <path d="M62 22 86 50M68 20 92 47" stroke="#A9703A" stroke-width="3" stroke-linecap="round"/>`,
  "ca-phe": `<ellipse cx="50" cy="84" rx="42" ry="9" fill="#fff" stroke="#C9B58A" stroke-width="2.4"/>
    <path d="M22 34H78L72 80Q50 90 28 80Z" fill="#FFFDF5" stroke="#B8A57A" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M25 56H75L72 79Q50 88 28 79Z" fill="#7A4B22"/>
    <path d="M22 34H78L76 56H24Z" fill="#F4D774"/>
    <path d="M30 40q8 6 16 0t16 0t14 -2" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/>
    <path d="M78 42q16 0 14 14t-18 12" stroke="#B8A57A" stroke-width="3.6" fill="none"/>`,
  "hoa-sen": `<ellipse cx="50" cy="88" rx="34" ry="7" fill="#7FC4C0" opacity=".8"/>
    <path d="M10 80Q30 64 48 82Q30 92 10 80ZM90 80Q70 64 52 82Q70 92 90 80Z" fill="#4E9B63"/>
    <g fill="#F7A9B8" stroke="#D8607C" stroke-width="2"><ellipse cx="50" cy="44" rx="11" ry="30"/>
    <ellipse cx="50" cy="44" rx="11" ry="30" transform="rotate(-38 50 74)"/>
    <ellipse cx="50" cy="44" rx="11" ry="30" transform="rotate(38 50 74)"/></g>
    <ellipse cx="50" cy="50" rx="9" ry="24" fill="#FBC9D2" stroke="#D8607C" stroke-width="2"/>
    <circle cx="50" cy="72" r="4" fill="#E8B748"/>`,
  tem: `<rect x="6" y="6" width="88" height="88" rx="3" fill="#fff" stroke="#D9C9A2" stroke-width="2" stroke-dasharray="4 3"/>
    <rect x="15" y="15" width="70" height="70" fill="#FBE3B0"/>
    <circle cx="62" cy="38" r="13" fill="#E8573A"/>
    <path d="M15 85V66Q35 52 52 66Q68 54 85 66V85Z" fill="#4E9B63"/>
    <path d="M15 85V74Q40 66 60 76Q74 70 85 76V85Z" fill="#2F6B50"/>
    <circle cx="30" cy="34" r="6" fill="#D63A2A"/><path d="M30 40v6" stroke="#C9A227" stroke-width="2"/>
    <circle cx="44" cy="26" r="4.6" fill="#D63A2A"/>`,
  washi: `<path d="M4 28 96 20 92 42 98 52 90 76 4 80 10 62 2 48Z" fill="#BFD8B8" opacity=".95"/>
    <path d="M4 28 96 20 92 42 98 52 90 76 4 80 10 62 2 48Z" fill="none" stroke="#9BBB92" stroke-width="1.6"/>
    <g fill="#E0B93F"><circle cx="22" cy="48" r="4"/><circle cx="42" cy="46" r="4"/><circle cx="62" cy="44" r="4"/><circle cx="82" cy="42" r="4"/></g>`,
  "ha-long": `<path d="M4 76Q50 66 96 76V96H4Z" fill="#59B3A8"/>
    <path d="M4 76Q50 66 96 76" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>
    <path d="M6 70 22 36 36 54 46 40 62 70Z" fill="#6F8F7A"/><path d="M60 70 74 30 90 70Z" fill="#587A66"/>
    <path d="M24 74H66L60 84H30Z" fill="#7A4B22"/><path d="M45 74V42L64 70Z" fill="#B5532B" stroke="#7E3418" stroke-width="1.6"/>
    <path d="M45 74V50L30 70Z" fill="#D88A4A" stroke="#7E3418" stroke-width="1.6"/>`,
  spark: `<path d="M50 4Q54 46 96 50Q54 54 50 96Q46 54 4 50Q46 46 50 4Z" fill="#F4C84A" stroke="#C9A227" stroke-width="2" stroke-linejoin="round"/>`,

  /* ── nhóm 1: món & đồ uống ─────────────────────────────────── */
  pizza: `<path d="M50 94 9 26Q50 6 91 26Z" fill="#F6CB52" ${L}/>
    <path d="M9 26Q50 6 91 26l-3 6Q50 14 12 32Z" fill="#D98B3A" ${L}/>
    <circle cx="38" cy="40" r="7" fill="#C9422F" ${L}/><circle cx="62" cy="38" r="6.4" fill="#C9422F" ${L}/>
    <circle cx="50" cy="60" r="6.6" fill="#C9422F" ${L}/><circle cx="50" cy="78" r="3.6" fill="#C9422F"/>
    <path d="M30 52l3 2M68 54l3-2M44 46l2 3" stroke="#4E9B63" stroke-width="3" stroke-linecap="round"/>`,
  burger: `<path d="M12 46Q12 14 50 14T88 46Z" fill="#E3A247" ${L}/>
    <g fill="#FFF3D6"><ellipse cx="34" cy="28" rx="3" ry="1.6"/><ellipse cx="52" cy="22" rx="3" ry="1.6"/><ellipse cx="68" cy="30" rx="3" ry="1.6"/><ellipse cx="46" cy="36" rx="3" ry="1.6"/></g>
    <path d="M8 50q8-8 14 0t14 0t14 0t14 0t14 0t14 0v4H8Z" fill="#5BAA52" ${L}/>
    <path d="M12 56H88L50 70Z" fill="#F4C03A" ${L}/>
    <rect x="10" y="62" width="80" height="12" rx="6" fill="#7A4326" ${L}/>
    <path d="M12 78H88Q88 92 50 92T12 78Z" fill="#E3A247" ${L}/>`,
  sushi: `<rect x="14" y="52" width="72" height="30" rx="14" fill="#FFFDF5" ${L}/>
    <path d="M10 50Q50 22 90 50Q90 62 50 62T10 50Z" fill="#F2825A" ${L}/>
    <path d="M30 40q4 10 0 20M46 36q4 12 0 26M62 38q4 12 0 24" stroke="#FFD9C4" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="42" y="30" width="16" height="56" rx="3" fill="#2E4A3A" opacity=".92"/>`,
  icecream: `<path d="M30 52 50 94 70 52Z" fill="#E6B268" ${L}/>
    <path d="M38 62l12 18M50 56l8 22M62 62l-12 24M34 70h32" stroke="#B9803D" stroke-width="2" fill="none"/>
    <circle cx="36" cy="44" r="19" fill="#F9A8C4" ${L}/><circle cx="62" cy="42" r="19" fill="#9FE0C6" ${L}/>
    <circle cx="50" cy="26" r="15" fill="#FFF1B8" ${L}/>
    <circle cx="50" cy="9" r="6" fill="#D63A4A" ${L}/><path d="M50 4q4-4 8-3" stroke="#4E9B63" stroke-width="2.4" fill="none"/>`,
  cocktail: `<path d="M12 22H88L50 62Z" fill="#CFEFF5" ${L}/>
    <path d="M22 30H78L50 58Z" fill="#7ED0DC"/>
    <path d="M50 62v26M32 90H68" stroke="#6B4A2B" stroke-width="4.4" stroke-linecap="round"/>
    <circle cx="82" cy="24" r="12" fill="#A8D65A" ${L}/><path d="M82 14v20M72 24h20M75 17l14 14M89 17 75 31" stroke="#E8F5BE" stroke-width="1.6"/>
    <path d="M44 10 60 36" stroke="#9C6B3A" stroke-width="2.4"/><circle cx="43" cy="9" r="5.4" fill="#7FA84A" ${L}/>`,
  crab: `<ellipse cx="50" cy="58" rx="30" ry="22" fill="#E8503A" ${L}/>
    <path d="M24 70 10 82M30 78 20 92M70 78 80 92M76 70 90 82M22 56 8 58M78 56 92 58" stroke="#B93524" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M22 44Q8 38 12 22Q22 22 28 34Z" fill="#E8503A" ${L}/><path d="M78 44Q92 38 88 22Q78 22 72 34Z" fill="#E8503A" ${L}/>
    <path d="M40 38V28M60 38V28" stroke="#6B4A2B" stroke-width="3"/><circle cx="40" cy="26" r="5.4" fill="#fff" ${L}/><circle cx="60" cy="26" r="5.4" fill="#fff" ${L}/>
    <circle cx="40" cy="26" r="2" fill="#2A211B"/><circle cx="60" cy="26" r="2" fill="#2A211B"/>
    <path d="M42 62q8 6 16 0" stroke="#7A2418" stroke-width="2.4" fill="none"/>`,
  croissant: `<path d="M8 66Q14 28 50 24Q86 28 92 66Q74 52 50 54Q26 52 8 66Z" fill="#E3A247" ${L}/>
    <path d="M30 34q2 12-4 22M44 28q4 12 0 26M58 28q-4 12 0 26M72 34q-2 12 4 22" stroke="#B9783A" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M8 66Q4 78 14 80Q20 70 30 64ZM92 66Q96 78 86 80Q80 70 70 64Z" fill="#D58E38" ${L}/>
    <path d="M36 32Q50 26 64 32" stroke="#FFE4A8" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`,
  salad: `<path d="M10 52H90Q88 88 50 90Q12 88 10 52Z" fill="#fff" ${L}/>
    <path d="M14 52Q18 24 34 30Q38 14 54 22Q70 14 74 32Q90 30 86 52Z" fill="#6DBB5A" ${L}/>
    <path d="M30 44q6-8 12-2M58 40q6-8 14 0" stroke="#3E8A3E" stroke-width="2.2" fill="none"/>
    <circle cx="40" cy="48" r="7" fill="#E8503A" ${L}/><circle cx="64" cy="46" r="6" fill="#F4A03A" ${L}/>
    <path d="M24 66Q50 76 76 66" stroke="#D9CFA8" stroke-width="2.4" fill="none"/>`,

  /* ── nhóm 2: mốc tham quan theo loại ───────────────────────── */
  pagoda: `<path d="M50 6 66 22H34Z" fill="#B5532B" ${L}/>
    <rect x="38" y="22" width="24" height="12" fill="#F1D28A" ${L}/>
    <path d="M26 34Q50 26 74 34L82 46H18Z" fill="#B5532B" ${L}/>
    <rect x="32" y="46" width="36" height="14" fill="#F1D28A" ${L}/>
    <path d="M14 60Q50 50 86 60L94 74H6Z" fill="#B5532B" ${L}/>
    <rect x="22" y="74" width="56" height="16" fill="#F1D28A" ${L}/>
    <rect x="44" y="78" width="12" height="12" rx="6" fill="#7A3B22"/><path d="M50 2v6" stroke="#C9A227" stroke-width="3"/>`,
  church: `<path d="M50 4v18M42 11h16" stroke="#6B4A2B" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M32 30 50 22 68 30V56H32Z" fill="#F3E6C8" ${L}/><path d="M32 30 50 22 68 30" fill="#C77A4A" ${L}/>
    <rect x="12" y="54" width="76" height="36" fill="#EFD9AE" ${L}/>
    <path d="M42 90V74Q50 64 58 74V90Z" fill="#8C4A2A" ${L}/>
    <circle cx="50" cy="42" r="6" fill="#8FC4DE" ${L}/><rect x="20" y="64" width="10" height="14" rx="5" fill="#8FC4DE"/><rect x="70" y="64" width="10" height="14" rx="5" fill="#8FC4DE"/>`,
  bridge: `<path d="M2 50Q50 36 98 50L50 12Z" fill="#B5532B" stroke="#7E3418" stroke-width="2" stroke-linejoin="round"/>
    <path d="M18 48 50 22 82 48" stroke="#E0B93F" stroke-width="2" fill="none"/>
    <rect x="12" y="50" width="76" height="22" fill="#E8B748" stroke="#9A6E1E" stroke-width="2"/>
    <path d="M26 50v22M42 50v22M58 50v22M74 50v22" stroke="#9A6E1E" stroke-width="2.4"/>
    <path d="M6 92V74H94V92Z" fill="#8C6A3E" stroke="#5E4425" stroke-width="2"/>
    <path d="M14 92v-8Q26 70 38 84v8M44 92v-8Q56 70 68 84v8" fill="#8FD0D4" stroke="#5E4425" stroke-width="2"/>`,
  gate: `<path d="M8 30Q50 14 92 30L86 40H14Z" fill="#B5532B" ${L}/>
    <rect x="16" y="40" width="14" height="50" fill="#E9C98A" ${L}/><rect x="70" y="40" width="14" height="50" fill="#E9C98A" ${L}/>
    <rect x="30" y="40" width="40" height="12" fill="#C9A227" ${L}/>
    <path d="M30 90V66Q50 48 70 66V90Z" fill="#3B2A1E" ${L}/>
    <circle cx="50" cy="46" r="3" fill="#7A3B22"/>`,
  house: `<path d="M6 36 50 12 94 36Z" fill="#B5532B" ${L}/>
    <rect x="12" y="36" width="76" height="54" fill="#F1C95E" ${L}/>
    <rect x="22" y="48" width="18" height="20" fill="#7FB6A8" ${L}/><rect x="60" y="48" width="18" height="20" fill="#7FB6A8" ${L}/>
    <path d="M42 90V66h16v24Z" fill="#7A3B22" ${L}/>
    <rect x="8" y="42" width="84" height="5" fill="#8C6A3E"/>
    <circle cx="50" cy="56" r="5" fill="#D63A2A" ${L}/><path d="M50 61v6" stroke="#C9A227" stroke-width="2"/>`,
  hall: `<path d="M4 34Q50 8 96 34L90 42H10Z" fill="#B5532B" ${L}/>
    <path d="M50 14 62 24H38Z" fill="#E0B93F" ${L}/>
    <rect x="12" y="42" width="76" height="8" fill="#C9A227" ${L}/>
    <g fill="#8C3B22" ${L}><rect x="16" y="50" width="9" height="40"/><rect x="36" y="50" width="9" height="40"/><rect x="55" y="50" width="9" height="40"/><rect x="75" y="50" width="9" height="40"/></g>
    <rect x="8" y="88" width="84" height="6" fill="#B9A887" ${L}/>`,
  museum: `<path d="M50 8 94 32H6Z" fill="#F1E3C3" ${L}/>
    <circle cx="50" cy="24" r="5" fill="#C9A227" ${L}/>
    <g fill="#FFF8E6" ${L}><rect x="14" y="36" width="11" height="42"/><rect x="33" y="36" width="11" height="42"/><rect x="56" y="36" width="11" height="42"/><rect x="75" y="36" width="11" height="42"/></g>
    <rect x="8" y="78" width="84" height="7" fill="#E2D2A8" ${L}/><rect x="4" y="85" width="92" height="8" fill="#CDBB8A" ${L}/>`,
  market: `<path d="M8 36 18 14H82L92 36Z" fill="#fff" ${L}/>
    <path d="M18 14 14 36M34 14 30 36M50 14V36M66 14 70 36M82 14 86 36" stroke="#D63A2A" stroke-width="7" opacity=".9"/>
    <path d="M8 36Q16 46 24 36Q32 46 40 36Q48 46 56 36Q64 46 72 36Q80 46 88 36" fill="#D63A2A" ${L}/>
    <rect x="12" y="50" width="76" height="12" fill="#C99A5B" ${L}/>
    <circle cx="26" cy="46" r="6" fill="#F4A03A" ${L}/><circle cx="40" cy="47" r="5.4" fill="#E8503A" ${L}/><circle cx="62" cy="46" r="6" fill="#8CC34A" ${L}/><circle cx="76" cy="47" r="5.4" fill="#F4C84A" ${L}/>
    <path d="M18 62V90M82 62V90" stroke="#8C6A3E" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 66h40l-4 22H34Z" fill="#E2B36B" ${L}/>`,
  well: `<path d="M24 38 50 16 76 38Z" fill="#B5532B" ${L}/>
    <path d="M30 38v28M70 38v28" stroke="#6B4A2B" stroke-width="4.4" stroke-linecap="round"/>
    <ellipse cx="50" cy="66" rx="30" ry="10" fill="#B9B2A4" ${L}/>
    <path d="M20 66v14Q50 98 80 80V66" fill="#CFC8B6" ${L}/>
    <ellipse cx="50" cy="66" rx="22" ry="6" fill="#5E8FA8"/>
    <path d="M50 40v14" stroke="#6B4A2B" stroke-width="2.4"/><rect x="45" y="52" width="10" height="8" rx="2" fill="#C99A5B" ${L}/>`,
  lake: `<ellipse cx="50" cy="72" rx="44" ry="20" fill="#9ED3E0" ${L}/>
    <path d="M18 70q10-6 20 0M50 78q10-6 22 0" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M14 20Q10 44 16 62M22 14Q20 40 24 58M8 28Q6 46 12 60" stroke="#5BAA52" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <g fill="#F7A9B8" ${L}><ellipse cx="62" cy="62" rx="6" ry="11"/><ellipse cx="62" cy="62" rx="6" ry="11" transform="rotate(-50 62 74)"/><ellipse cx="62" cy="62" rx="6" ry="11" transform="rotate(50 62 74)"/></g>
    <path d="M44 78Q54 70 62 76Q54 84 44 78Z" fill="#4E9B63" ${L}/>`,
  beach: `<path d="M50 14V84" stroke="#6B4A2B" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M8 46Q8 10 50 10T92 46Z" fill="#fff" ${L}/>
    <path d="M8 46Q8 10 50 10T92 46Q78 38 64 46Q50 38 36 46Q22 38 8 46Z" fill="#E8503A" ${L}/>
    <path d="M50 10 36 46M50 10 64 46" stroke="#fff" stroke-width="3"/>
    <path d="M4 80q10-8 20 0t20 0t20 0t20 0t12 0V96H4Z" fill="#58B0D0" ${L}/>
    <circle cx="84" cy="22" r="8" fill="#F6CB52" ${L}/><path d="M30 84 60 78" stroke="#E3A247" stroke-width="5" stroke-linecap="round"/>`,
  mountain: `<circle cx="78" cy="22" r="9" fill="#F6CB52" ${L}/>
    <path d="M4 88 36 24 62 70 74 52 96 88Z" fill="#6E9C76" ${L}/>
    <path d="M36 24 26 44 36 40 44 50 50 40Z" fill="#fff" ${L}/>
    <path d="M4 88 36 56 56 88Z" fill="#4E7E5C" opacity=".7"/>
    <path d="M10 90H92" stroke="#6B4A2B" stroke-width="2.4" stroke-linecap="round"/>`,
  pier: `<path d="M10 62H90L78 82Q50 90 22 82Z" fill="#B5532B" ${L}/>
    <path d="M10 62H90" stroke="#E0B93F" stroke-width="3"/>
    <path d="M50 62V20" stroke="#6B4A2B" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M52 22 80 54H52Z" fill="#F3E6C8" ${L}/><path d="M48 30 28 54H48Z" fill="#E8C98A" ${L}/>
    <circle cx="26" cy="68" r="4" fill="#E0B93F"/>
    <path d="M4 90q10-6 20 0t20 0t20 0t20 0t16 0" stroke="#58B0D0" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  island: `<path d="M46 26Q44 54 40 80" stroke="#8C6A3E" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M46 24Q24 14 8 30Q30 24 46 30M46 24Q70 12 90 26Q66 24 48 32M46 24Q30 4 18 8Q36 10 46 22M46 24Q62 4 76 8Q60 12 48 22" fill="#4E9B63" ${L}/>
    <circle cx="48" cy="30" r="3.6" fill="#8C5A2B"/>
    <path d="M8 84Q50 66 92 84Q50 96 8 84Z" fill="#F2D98F" ${L}/>
    <path d="M4 92q10-6 20 0t20 0t20 0t20 0t16 0" stroke="#58B0D0" stroke-width="3.6" fill="none" stroke-linecap="round"/>`,
  nature: `<path d="M50 90V58" stroke="#8C6A3E" stroke-width="8" stroke-linecap="round"/>
    <circle cx="50" cy="34" r="26" fill="#5BAA52" ${L}/><circle cx="30" cy="48" r="16" fill="#6DBB5A" ${L}/><circle cx="70" cy="48" r="16" fill="#4E9B63" ${L}/>
    <circle cx="44" cy="26" r="6" fill="#A8D65A" opacity=".8"/>
    <path d="M10 92Q50 84 90 92" stroke="#6B4A2B" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  craft: `<path d="M30 20H70L80 40Q84 70 62 84H38Q16 70 20 40Z" fill="#E0A458" ${L}/>
    <path d="M34 20Q50 12 66 20" fill="#C57B3A" ${L}/>
    <path d="M24 46Q50 56 76 46M26 62Q50 72 74 62" stroke="#7A4326" stroke-width="2.6" fill="none"/>
    <path d="M42 30q4 6 0 12M58 30q-4 6 0 12" stroke="#FFE4A8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="32" y="84" width="36" height="8" rx="3" fill="#B9783A" ${L}/>`,
  heritage: `<path d="M34 90V46L50 14 66 46V90Z" fill="#C97A4F" ${L}/>
    <path d="M30 60H70M32 74H68" stroke="#8C4A2A" stroke-width="2.4"/>
    <path d="M38 46H62M42 32H58" stroke="#8C4A2A" stroke-width="2.4"/>
    <path d="M44 90V70Q50 62 56 70V90Z" fill="#3B2A1E"/>
    <path d="M8 90H92" stroke="#6B4A2B" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M14 90V72H28V90M72 90V72H86V90" fill="#B9694A" ${L}/>`,
  civic: `<rect x="14" y="40" width="72" height="50" fill="#F1E3C3" ${L}/>
    <path d="M8 40 50 18 92 40Z" fill="#C9A227" ${L}/>
    <path d="M50 18V4" stroke="#6B4A2B" stroke-width="3" stroke-linecap="round"/><path d="M50 4h22v12H50Z" fill="#D63A2A" ${L}/>
    <path d="M61 6l1.6 3.4 3.6.4-2.7 2.5.8 3.6L61 14l-3.3 1.9.8-3.6-2.7-2.5 3.6-.4Z" fill="#F6CB52"/>
    <g fill="#8FC4DE" ${L}><rect x="22" y="50" width="12" height="14"/><rect x="44" y="50" width="12" height="14"/><rect x="66" y="50" width="12" height="14"/></g>
    <rect x="42" y="72" width="16" height="18" fill="#7A3B22" ${L}/>`,
  sight: `<path d="M50 4l13 26 29 4-21 20 5 29-26-14-26 14 5-29L8 34l29-4Z" fill="#F6CB52" ${L}/>
    <path d="M50 20l7 14 15 2-11 11 3 15-14-8" fill="#FFE98A" opacity=".7"/>
    <circle cx="50" cy="52" r="10" fill="#fff" ${L}/><circle cx="50" cy="52" r="5" fill="#4C8FBF"/>`,
  friends: `<circle cx="34" cy="40" r="14" fill="#F2C7A0" ${L}/><circle cx="66" cy="40" r="14" fill="#E9B98C" ${L}/>
    <path d="M12 88c2-18 12-26 22-26s20 8 22 26Z" fill="#164A86" ${L}/>
    <path d="M44 88c2-18 12-26 22-26s20 8 22 26Z" fill="#2F7DE1" ${L}/>
    <path d="M34 10 54 24H14Z" fill="#F2D98F" stroke="#A9803A" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="29" cy="41" r="1.8" fill="#2A211B"/><circle cx="39" cy="41" r="1.8" fill="#2A211B"/>
    <circle cx="61" cy="41" r="1.8" fill="#2A211B"/><circle cx="71" cy="41" r="1.8" fill="#2A211B"/>`,
  reel: `<rect x="14" y="28" width="72" height="54" rx="14" fill="#0B2A4A" ${L}/>
    <path d="M14 42H86" stroke="#2F7DE1" stroke-width="2.6"/><path d="m28 28 8 14M48 28l8 14M68 28l8 14" stroke="#F6CB52" stroke-width="3" stroke-linecap="round"/>
    <polygon points="43,52 63,63 43,74" fill="#F6CB52" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="78" cy="18" r="5" fill="#F6CB52"/>`,
  hotel: `<rect x="16" y="30" width="68" height="58" rx="8" fill="#FBF7EC" ${L}/>
    <path d="M10 34 50 10 90 34Z" fill="#164A86" ${L}/>
    <g fill="#4C8FBF" ${L}><rect x="26" y="42" width="12" height="14" rx="2"/><rect x="62" y="42" width="12" height="14" rx="2"/></g>
    <path d="M42 88V62a8 8 0 0 1 16 0v26Z" fill="#C9A227" ${L}/>
    <circle cx="50" cy="22" r="4" fill="#F6CB52"/>`,
  "heart-pin": `<path d="M50 92C50 92 14 58 14 34a36 36 0 0 1 72 0c0 24-36 58-36 58Z" fill="#2F7DE1" ${L}/>
    <path d="M50 47s-14-9.5-14-19.5A8.5 8.5 0 0 1 50 22a8.5 8.5 0 0 1 14 5.5C64 37.5 50 47 50 47Z" fill="#FFFDF5"/>`,
};

/** SVG nhãn dán → chuỗi <svg> đầy đủ (dùng làm nguồn ảnh cho canvas). */
export const svgDoc = (id) => (ART[id]
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256">${ART[id]}</svg>` : "");
