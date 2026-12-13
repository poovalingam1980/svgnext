# Cloudflare Pages + D1 அமைப்பு வழிகாட்டி (`cg.ceosvg.in` — v4.43)

உங்கள் ஏற்கனவே உள்ள Cloudflare Paid கணக்கில் (`ceosvg.in` மண்டலத்தில்) **தனி domain வாங்காமல்** `cg.ceosvg.in` தளத்தையும், மாணவர் ⭐ Bookmark + விருப்ப உள்நுழைவுக்கான **Cloudflare D1** தரவுத்தளத்தையும் இணைக்கும் எளிய 5 படிகள்:

## படி 1: புதிய D1 தரவுத்தளம் உருவாக்குதல்
1. Cloudflare Dashboard → **Storage & Databases → D1 SQL Database → Create** செல்லவும்.
2. பெயர்: **`cg_ceosvg_db`** (இது `portal.ceosvg.in` தரவுத்தளத்திலிருந்து முற்றிலும் தனித்தது).
3. உருவாக்கிய பின் **Console** தாவலில் `schema.sql` கோப்பிலுள்ள SQL கட்டளைகளை அப்படியே ஒட்டி **Execute** அழுத்தவும் (`students`, `bookmarks`, `login_logs` ஆகிய 3 அட்டவணைகள் உருவாகும்).

## படி 2: Cloudflare Pages-இல் தளத்தைப் பதிவேற்றுதல்
1. Cloudflare Dashboard → **Workers & Pages → Create → Pages** செல்லவும்.
2. உங்கள் GitHub Repository-ஐ இணைக்கவும் (அல்லது Direct Upload மூலம் இந்த ZIP கோப்பைப் பதிவேற்றவும்).
3. இந்த ZIP-இல் உள்ள `functions/api/*.js` கோப்புகள் தானாகவே Cloudflare Pages Functions (`/api/auth`, `/api/bookmarks`, `/api/admin-export`) ஆக இயங்கும்.

## படி 3: D1 Binding இணைத்தல்
1. உங்கள் புதிய Pages Project → **Settings → Functions → D1 database bindings → Add binding** செல்லவும்.
2. **Variable name:** `DB` (சரியாக பெரிய எழுத்தில் `DB` எனக் கொடுக்கவும்).
3. **D1 database:** `cg_ceosvg_db` தேர்வு செய்து **Save** அழுத்தவும்.

## படி 4: பாதுகாப்பு Environment Variables அமைத்தல்
Pages Project → **Settings → Environment variables → Production** பகுதியில் 2 இரகசியக் குறியீடுகளைச் சேர்க்கவும்:
- `AUTH_SECRET` : ஏதேனும் 32+ எழுத்துகள் கொண்ட ரகசியக் குறியீடு (Session Token கையொப்பத்திற்கு).
- `ADMIN_KEY` : நிர்வாகி CSV அறிக்கை பதிவிறக்குவதற்கான ரகசியக் கடவுச்சொல்.

*(குறிப்பு: Binding & Variables சேர்த்த பின் ஒருமுறை **Retry deployment / Redeploy** செய்யவும்.)*

## படி 5: `cg.ceosvg.in` Subdomain இணைத்தல் (இலவசம்)
1. Pages Project → **Custom domains → Set up a custom domain** செல்லவும்.
2. `cg.ceosvg.in` என உள்ளிட்டு **Continue → Activate domain** அழுத்தவும்.
3. Cloudflare தானாகவே `CNAME` DNS பதிவையும் இலவச SSL (`https://cg.ceosvg.in`) சான்றிதழையும் அமைத்துவிடும்.

## நிர்வாகி Excel/CSV அறிக்கை பதிவிறக்கம்
உங்கள் உலாவியில் கீழ்க்கண்ட இணைப்பைத் திறந்தால் தமிழ் எழுத்துகள் சிதையாமல் நேரடியாக Excel CSV கோப்பாகப் பதிவிறக்கமாகும்:
- மாணவர் பட்டியல்: `https://cg.ceosvg.in/api/admin-export?type=students&key=உங்கள்_ADMIN_KEY`
- சேமித்த படிப்புகள்: `https://cg.ceosvg.in/api/admin-export?type=bookmarks&key=உங்கள்_ADMIN_KEY`
- உள்நுழைவு வரலாறு: `https://cg.ceosvg.in/api/admin-export?type=logs&key=உங்கள்_ADMIN_KEY`
