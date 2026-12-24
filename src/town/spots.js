// The photographs. Each of them was found by a machine that walked all over the village at every hour of the day, and then
// chosen by eye. One: you see at once where that is. Two: you have to look. Three: a wall, a tree, and the light on it.
import { HOUR } from './paths.js';
import { unpack } from './spot.js';

const LISTS = [
  `vyHd29Y8wkV waB5zK5TYuK DwNky01EdVK rOot21J8bau wkUU6v_ngaq LaBL29Z7Nxw wuK4ybXof51 AIqGy2eocp2 oGz02bVDJJ4
   JsqXy2-nD58 tGRn5sq7kb9 DQIo21T8duG vSvU285TLPX FIpE22N7SnQ wEPP33VEEb- huymxReDDvo N-G21TpEpLB wOElym9ncEb
   Fysey30oD6J iULw20aohmV rOpUy1H8yEy M6P9y_CEkz8 tcET2sx7z9Y Cqqhy2zD-0N waMPybTUwUS sAubyl0ojCc muBL2a7oF1p
   zWxjybBEiu8 vSQ-4057gL- twrsy12oDhM HgBL2b_UdGe w0K4y9Yo0k3 jcCNy0UTWYV zsQRBjwTtrs ASqXy2w7PRW uiCx288nKd4
   JCubyu-U10k pCrc2187XJi A4Cgybbnv6C vyShBc9TxtP p8v6229Ea4B xUyuy837uLK wkIN2bWUswz Bko-y2l8mWO nquZy1SEBJX
   vSDj284n_wh vSOf281E9jh rusM21sUGTI AovLy337tS9 AoDQy3NTfrO wuLw284EBXj y2t0y9YTPgS sUBTy887CJS CgCNy3b8d0i
   uMtGyb_U250 HUrsy2-TyCF ywrky22U5ir wEECybXn-Pl qSv6211UCuV yQw0ybcoa-u vSB5zI37pH8 Cqq122I8mrr sAz8y8tU2oq
   A4yTybCU6_4 wuFVyrWnVB3 rYxby0xECJO ziBL2bS7Wru way5y8jUajz wuHd283oq56 xKBTybXTC5j`,
  `piBL2bC8e4A g4CoxQi7Typ omB_y8w7vLF MAIfy2wTtY1 m0Tk6METgcE EsrB2a-7vGg pCvU20-8CbP wuFVyq_ow7U Hqvv29STZvI
   jGEKy0387ya BOJHy10ooCl ycuAyb3UmrF JWDYy3Xo3MH twp6y1WU0UX jcOf20aoG5B w0IN2a1TXwK loB_yn-8wiF u8nPy21E9Rm
   maMPyvE7nAd BEz029KEg6z GuKK23q8pxI pCkPxRB8aOc v4F7ysa84Hc L0ot22Soq06 iKCx28VE7kP BEOvy2UnA9p usxR28BDVY1
   lSKl23BTDcE I-CNy1t7MuJ MqNBy3iUJKg dUz8xR3EbwV CUrsyaRnwm0 zCD2y0w8pME ngv621Pob6l LaE_y3x7Yd0 yQq9y1gE9Yt
   x6TJ6vQnvuN DGH4y1PDYFE j-JY20c862I o2wWyu3nfk9 uWN420GTAfl I-yLyaToe7P uMuby8ITzRK HAK4y2HoEbI jcMPy0bnxCl
   f8pUxRXnyUF y2Dj2ve8sM1 I2Lny1inFVG ywrB233EnBj tGPXzw-UA9b MKCoyb9npNo muCNy0JDDh9 xUv62aiEgHR HKOUy4hDxMI
   JCj7xSr8eOk IQEly0HDkfm veymya_8jNN k8y5y15o24V F4N422Mno7H oGM9y1eT_qV KSC82b98doa y-rky17nwk1 lSz02a_nvv3
   HqCFy9hTW1U LYM9y39UAts wOvDy8Tonaw JWsUy37DZVe AyIfytcEo73 hOEdy04oaT- xKwOyabEo-9 HgK4y1GEu-9 lIJ1y3r7Jvx
   zCBL29cUkfR E8qhyaMUCQa mkyuy99npxe HUwOyuKTQHg ziHly1qDX0H gSFg1Qdo140 DQyuyaVTjMt qIN-y1dnw8U MKFg23t7Zwo
   vIBL2d0Dz9V owm722685Qg o-Q-40UnQ8y BOIwyvanuCH tmxjy9KDYZZ cYpE1RgDWDu x6O6y69ok6H JMG2201EtYr xgymy9NDDq4
   kWC828VDwZ0 JCKK23bEy-9 vywOy9-7VIN I2Nky0l8sU8 IGvmyb0n-u6 lSF7y2do8GC u8vDy9LDvE2 D-Lny0b8h74 Buo422rEeIu
   m0Dj2tx7wuW B0usysintWd nqtGy1Qov3x HAFg20EoARb rEEu207EmjK BEuZy2OTBeQ t-KcysT7UpV sqvDya6Urd9 I2Io21LDlxe
   wEz02be7YCw loDrysED_CH z8pMy2c7Kpt nUxR20f8tm9 uCFNy9qUjdA A4xAy2MDcXW J8Jz226o67Y zCr-20UUgjp DGB_ybdTTq1
   rOz029cnZyM AIrB2aXU2GU FeH4y2fnh16 loyTy8UTPhh ywyuybm8q3C ngsUy1QDZfi Fewxy0-TswK raBL28iEe-- HgyD2aQDJGY
   uCye29PEoFA ram721MUe1x xKx32bto2JM lSH4y2rU9kO owxZy1UU3jM C6ymyaPU5Me tmDzysWo0Er t-rky1Wn-pH tmvU28VDBkU
   DGvDy35Ei-u x6CgyaYnR3s sKn1y1X8aph u8ye2bX7GFI q4BL295nYEQ vyvv2ato5o- sgrky1HTu20 vICW29SEh3R u8sDy9VE4ZZ`,
  `FeCW20DEbMY DwFVy32UEtJ nqv62137es1 MKnXy2V7vMA n6NJy127Q7q EWOvy2-7VrJ asyuxR7Ef7J RACW1Tc7Mdl ziJHy0V7hFV
   GuqP2307DlF jQOMy51Ec8Y P4ElxTfnG7h ewvmxRlUHy4 wuuk2aWEcH2 fWUmHke7uQW ywjExS4nJMI bywOxQwnzVG MqwWy2sEo84
   pMU66guTRsE CAmw22qn_EZ g4xIxRa8oFB PevmxSTUi8C psOUy0Yo3Hw KoMi22PDI95 ewxR1RbEFv9 PeDYxTwUjP2 cklSxRFnGyZ
   qoP123unVkY kMwh29snzPM Pyt0xTaTqnS mELMydp8gbk CKNt22Y7XHP fMGHxQm7FsM JCi4xSrUaHo N2DrxS_ncTw ngRn4sOTTtj
   LOsn230D-eW cOxbxRdnMZX ngGay3VDzaA q4lBy2joc85 mYNBy0_oBte B0Ncy2W7vp8 F4tpy21Ekim f8wxxTLDuap tmkHxRW8zQ5
   cELw1Qm7d0I HKiKxSqTSnK uMUDCsbTXRZ ockqxSenFl5 ksxby8HnOYO QEyD1STDIat D-wOy1HE24l eGLExQ77vwM q4uZy2W8AwJ
   a8s6xRxDyHB NcFNxTqEBSB ngPhywY8871 Hgpny2R7LAa ksr3y1bnOCz LuDzy3eDwXB gSDQxQJEvTd QOpnxSWDBWg y2rsy1gnH0w
   LOymyaWDgy3 o-wpy3gUCGA aMDaxQQnHJh QYwOxSKEdR9 mYqGy1boeT9 Ayltye9nQYE ewFoxQo87ye P4ye1SZDS4h ywll2e6nTEw
   JCOvy0182Xu DQkY1St8efb Oix31SJnzHu igJ1y0IE739 RgElxTgTBQk yQhYye5TXxy PoocxSV86Ix v46viC7Tvd3 NwymxSV8pJx
   Bai_1Sc8HPA fsty1SC7uPp JCwxyaCo3CG RUsvxTanxRM tmilxS0Uv3p D2o422kTC9k ymPGzKOorut dUmfxRY7GWa J8nPy2NoeBC
   GaxAyaEUbvt BEkqxSaoiYh zCnyy2b7m71 M6pUy2LTGHs GukHxSC8j8g Esmny2uoeFb F4jo1Sq8iT1 CgnPy2vDmqG EsqXyaOn-RV
   Lkni22S7OQM`,
].map((s) => s.trim().split(/\s+/));
/** Monday is easy, Sunday is not */
const WEEK = [0, 0, 1, 1, 1, 2, 2], mod = (a, n) => ((a % n) + n) % n;
/** the one everybody gets on this day: 1 is the first */
export function spotOf(day) {
  const n = day - 1, d = mod(n, 7), week = Math.floor(n / 7), k = WEEK[d], l = LISTS[k], before = WEEK.slice(0, d).filter((q) => q === k).length, each = WEEK.filter((q) => q === k).length;
  return l[mod(week * each + before, l.length)];
}
/** another one that you haven't seen, and the more of them you have found, the harder it may be */
export function loose(seen, n, dice = Math.random) { const from = LISTS[Math.floor(dice() * (n < 3 ? 1 : n < 7 ? 2 : 3))], fresh = from.filter((c) => !seen.includes(c)), l = fresh.length ? fresh : from; return l[Math.floor(dice() * l.length)]; }
/** five for one roll of film, each of them a walk away from the one before and at another hour. The same four letters, the same five */
export function five(id) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const dice = () => { h = h + 0x6d2b79f5 >>> 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const out = []; for (const k of [0, 0, 1, 1, 2]) {
    const a = out.length && unpack(out[out.length - 1]), l = LISTS[k].filter((c) => !out.includes(c)), near = a ? l.filter((c) => { const q = unpack(c), d = Math.hypot(q.x - a.x, q.z - a.z); return d > 18 && d < 72 && Math.abs(q.tau - a.tau) > HOUR; }) : l, from = near.length ? near : l; out.push(from[Math.floor(dice() * from.length)]);
  } return out;
}
/** a new one: letters nobody mixes up when reading them out */
export const rollId = (dice = Math.random) => Array.from({ length: 4 }, () => 'bcdfghjkmnpqrstvwxyz23456789'[Math.floor(dice() * 28)]).join('');
export const ALL = LISTS;
